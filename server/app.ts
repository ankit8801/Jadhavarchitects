import { brick } from "@brickkit/effect";
import { Effect } from "effect";
import { cmsService } from "./cms.service";
import { handleImageUpload, handleModelUpload } from "./upload";
import { enrichProjectWithSignedUrls, enrichSettingsWithSignedUrls } from "./storage";
import { getPromiseDb } from "./db";
import { projects, settings } from "./schema";
import { desc, eq, sql } from "drizzle-orm";

// Timeout for database connectivity check (milliseconds)
const DB_CHECK_TIMEOUT_MS = 2000;

/** Performs a lightweight database connectivity check; true if the database answers within the timeout. */
async function checkDatabaseConnectivity(): Promise<boolean> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error("Database check timeout")), DB_CHECK_TIMEOUT_MS);
    });
    // Promise.race returns early but does not cancel the query; the pool reclaims the connection when it settles.
    await Promise.race([getPromiseDb().execute(sql`select 1`), timeout]);
    return true;
  } catch (err) {
    // Sanitized logging - no raw driver errors, connection strings, or secrets
    const message = err instanceof Error ? err.message : "Unknown error";
    console.warn(
      message.includes("timeout")
        ? "[Health] Database connectivity check timed out"
        : "[Health] Database connectivity check failed",
    );
    return false;
  } finally {
    clearTimeout(timeoutId);
  }
}

/** Verifies that required runtime configuration is present. Does not expose secret values. */
function checkRuntimeConfiguration(): { ok: boolean; missing: string[] } {
  const required = [
    "DATABASE_URL",
    "AUTH_SECRET",
    "S3_ENDPOINT",
    "S3_REGION",
    "S3_BUCKET_NAME",
    "S3_ACCESS_KEY_ID",
    "S3_SECRET_ACCESS_KEY",
    "BETTER_AUTH_URL",
  ];

  const missing = required.filter((key) => {
    const value = process.env[key];
    return !value || value.trim() === "" || value.includes("[") || value.includes("your-");
  });

  return { ok: missing.length === 0, missing };
}

// Never cache beyond the 1-hour presigned URL TTL
const PORTFOLIO_CACHE = "private, max-age=1800, stale-while-revalidate=300";

// Room for the multipart framing around the largest file each endpoint accepts (10MB image, 35MB model).
const MAX_IMAGE_BODY_BYTES = 11 * 1024 * 1024;
const MAX_MODEL_BODY_BYTES = 36 * 1024 * 1024;

export const app = brick({
  services: [cmsService],
  prefix: "/api",
  title: "Jadhav Architects CMS API",
  version: "1.0.0",
  docs: true,
  cors: true, // same origin: Start serves the site and the API together
  secrets: {
    validate: false, // Allows contract generation and offline inspection when local envs are not yet set
  },
  endpoints: [
    // Health probes (no auth). Brick itself answers /_health.
    {
      method: "GET",
      path: "/_health/live",
      // Liveness: process is responsive, no dependency checks
      handler: () =>
        Effect.succeed(
          Response.json({ status: "ok", check: "liveness" }, { headers: { "Cache-Control": "no-store" } }),
        ),
    },
    {
      method: "GET",
      path: "/_health/ready",
      // Readiness: verify critical dependencies and configuration
      handler: () =>
        Effect.promise(async () => {
          const [dbOk, config] = await Promise.all([
            checkDatabaseConnectivity(),
            Promise.resolve(checkRuntimeConfiguration()),
          ]);
          const ready = dbOk && config.ok;
          // Safe diagnostic info only: no secrets, no credentials, no env var names
          return Response.json(
            {
              status: ready ? "ok" : "degraded",
              check: "readiness",
              dependencies: {
                database: dbOk ? "connected" : "unavailable",
                configuration: config.ok ? "valid" : "invalid",
              },
            },
            { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" } },
          );
        }),
    },
    // Authenticated image upload at /api/upload/image
    {
      method: "POST",
      path: "/api/upload/image",
      maxBodyBytes: MAX_IMAGE_BODY_BYTES,
      handler: ({ request }) => Effect.promise(() => handleImageUpload(request)),
    },
    // Authenticated 3D model upload at /api/upload/model
    {
      method: "POST",
      path: "/api/upload/model",
      maxBodyBytes: MAX_MODEL_BODY_BYTES,
      handler: ({ request }) => Effect.promise(() => handleModelUpload(request)),
    },
    // Public portfolio reads: database records enriched with ephemeral pre-signed B2 GET URLs (TTL 3600s).
    // Stored database keys remain permanent in PostgreSQL.
    {
      method: "GET",
      path: "/api/portfolio/projects",
      handler: () =>
        Effect.promise(async () => {
          try {
            const rows = await getPromiseDb().select().from(projects).orderBy(desc(projects.createdAt));
            const items = await Promise.all(rows.map((r) => enrichProjectWithSignedUrls(r)));
            return Response.json({ items }, { headers: { "Cache-Control": PORTFOLIO_CACHE } });
          } catch (err: any) {
            return Response.json({ error: err.message || "Failed to fetch projects" }, { status: 500 });
          }
        }),
    },
    {
      method: "GET",
      path: "/api/portfolio/projects/:id",
      handler: ({ params }) =>
        Effect.promise(async () => {
          try {
            const [row] = await getPromiseDb().select().from(projects).where(eq(projects.id, params.id)).limit(1);
            if (!row) {
              return Response.json({ error: "Project not found" }, { status: 404 });
            }
            return Response.json(await enrichProjectWithSignedUrls(row), {
              headers: { "Cache-Control": PORTFOLIO_CACHE },
            });
          } catch (err: any) {
            return Response.json({ error: err.message || "Failed to fetch project" }, { status: 500 });
          }
        }),
    },
    {
      method: "GET",
      path: "/api/portfolio/settings",
      handler: () =>
        Effect.promise(async () => {
          try {
            const [row] = await getPromiseDb().select().from(settings).where(eq(settings.key, "global")).limit(1);
            return Response.json(await enrichSettingsWithSignedUrls(row?.value || {}), {
              headers: { "Cache-Control": PORTFOLIO_CACHE },
            });
          } catch (err: any) {
            return Response.json({ error: err.message || "Failed to fetch settings" }, { status: 500 });
          }
        }),
    },
  ],
});

export default app;
