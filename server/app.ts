import { brick } from "@brickkit/core";
import { cmsService } from "./cms.service";
import { getAuth } from "./auth";
import { handleImageUpload, handleModelUpload } from "./upload";
import { enrichProjectWithSignedUrls, enrichSettingsWithSignedUrls } from "./storage";
import { database } from "./db";
import { projects, settings } from "./schema";
import { desc, eq } from "drizzle-orm";

/**
 * Health check utilities
 */

// Timeout for database connectivity check (milliseconds)
const DB_CHECK_TIMEOUT_MS = 2000;

/**
 * Performs a lightweight database connectivity check.
 * Returns true if the database responds within timeout, false otherwise.
 */
async function checkDatabaseConnectivity(): Promise<boolean> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let queryPromise: Promise<any> | null = null;

  try {
    const db = database.getDb();
    queryPromise = db.execute("SELECT 1");

    // Race the query against a timeout
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new Error("Database check timeout"));
      }, DB_CHECK_TIMEOUT_MS);
    });

    await Promise.race([queryPromise, timeoutPromise]);
    return true;
  } catch (err) {
    // Sanitized logging - no raw driver errors, connection strings, or secrets
    const message = err instanceof Error ? err.message : "Unknown error";
    if (message.includes("timeout")) {
      console.warn("[Health] Database connectivity check timed out");
    } else {
      console.warn("[Health] Database connectivity check failed");
    }
    return false;
  } finally {
    // Clear timeout to prevent timer leaks
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    // Note: Underlying query is not cancelled; Drizzle/Bun Postgres driver does not expose
    // query cancellation. The connection pool will reclaim the connection when the query
    // eventually completes or fails. Promise.race only returns early; it does not cancel.
  }
}

/**
 * Verifies that required runtime configuration is present.
 * Does not expose secret values.
 */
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

export const app = brick({
  services: [cmsService],
  prefix: "/api",
  title: "Jadhav Architects CMS API",
  version: "1.0.0",
  docs: true,
  cors: {
    origin: true,
    credentials: true,
  },
  secrets: {
    validate: false, // Allows contract generation and offline inspection when local envs are not yet set
  },
});

// Health check endpoints (no auth required, no CORS restrictions for infrastructure probes)
app.get("/_health/live", () => {
  // Liveness: process is responsive, no dependency checks
  return Response.json(
    { status: "ok", check: "liveness" },
    { headers: { "Cache-Control": "no-store" } }
  );
});

app.get("/_health/ready", async () => {
  // Readiness: verify critical dependencies and configuration
  const [dbOk, config] = await Promise.all([
    checkDatabaseConnectivity(),
    Promise.resolve(checkRuntimeConfiguration()),
  ]);

  const ready = dbOk && config.ok;

  if (ready) {
    return Response.json(
      {
        status: "ok",
        check: "readiness",
        dependencies: {
          database: "connected",
          configuration: "valid",
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  // Return 503 with safe diagnostic info (no secrets, no credentials, no env var names)
  const details: Record<string, string> = {
    database: dbOk ? "connected" : "unavailable",
    configuration: config.ok ? "valid" : "invalid",
  };

  return Response.json(
    {
      status: "degraded",
      check: "readiness",
      dependencies: details,
    },
    { status: 503, headers: { "Cache-Control": "no-store" } }
  );
});

// Backward compatibility: /_health delegates to readiness
app.get("/_health", async () => {
  const [dbOk, config] = await Promise.all([
    checkDatabaseConnectivity(),
    Promise.resolve(checkRuntimeConfiguration()),
  ]);

  const ready = dbOk && config.ok;

  return Response.json(
    {
      status: ready ? "ok" : "degraded",
      check: "health",
      dependencies: {
        database: dbOk ? "connected" : "unavailable",
        configuration: config.ok ? "valid" : "invalid",
      },
    },
    { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
});

// 1. Mount Better Auth endpoints at /api/auth/*
app.all("/api/auth/*", ({ request }: { request: Request }) => {
  const auth = getAuth();
  return auth.handler(request);
});

// 2. Mount Authenticated Image Upload endpoint at /api/upload/image
app.post("/api/upload/image", ({ request }: { request: Request }) => {
  return handleImageUpload(request);
});

// 3. Mount Authenticated 3D Model Upload endpoint at /api/upload/model
app.post("/api/upload/model", ({ request }: { request: Request }) => {
  return handleModelUpload(request);
});

// 4. Enriched Public Portfolio Read Endpoints
// Returns database records enriched with ephemeral, pre-signed B2 GET URLs (TTL: 3600s)
// Stored database keys remain permanent in PostgreSQL.
app.get("/api/portfolio/projects", async () => {
  try {
    const db = database.getDb();
    const rows = await db.select().from(projects).orderBy(desc(projects.createdAt));
    const items = rows.map((r: any) => enrichProjectWithSignedUrls(r));
    return Response.json(
      { items },
      {
        headers: {
          // Never cache beyond the 1-hour presigned URL TTL
          "Cache-Control": "private, max-age=1800, stale-while-revalidate=300",
        },
      }
    );
  } catch (err: any) {
    return Response.json({ error: err.message || "Failed to fetch projects" }, { status: 500 });
  }
});

app.get("/api/portfolio/projects/:id", async ({ params }: { params: { id: string } }) => {
  try {
    const db = database.getDb();
    const [row] = await db.select().from(projects).where(eq(projects.id, params.id)).limit(1);
    if (!row) {
      return Response.json({ error: "Project not found" }, { status: 404 });
    }
    return Response.json(enrichProjectWithSignedUrls(row), {
      headers: {
        "Cache-Control": "private, max-age=1800, stale-while-revalidate=300",
      },
    });
  } catch (err: any) {
    return Response.json({ error: err.message || "Failed to fetch project" }, { status: 500 });
  }
});

// 5. Enriched Public Settings Endpoint
app.get("/api/portfolio/settings", async () => {
  try {
    const db = database.getDb();
    const [row] = await db.select().from(settings).where(eq(settings.key, "global")).limit(1);
    const value = row?.value || {};
    return Response.json(enrichSettingsWithSignedUrls(value), {
      headers: {
        "Cache-Control": "private, max-age=1800, stale-while-revalidate=300",
      },
    });
  } catch (err: any) {
    return Response.json({ error: err.message || "Failed to fetch settings" }, { status: 500 });
  }
});

export default app;
