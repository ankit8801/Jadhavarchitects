import { app } from "./app";
import { join, resolve } from "node:path";

if (process.env.DATABASE_URL) {
  process.env.DATABASE_URL = process.env.DATABASE_URL.replace(/^["']|["']$/g, "").trim();
}

if (!process.env.DATABASE_URL) {
  console.error("FATAL: DATABASE_URL is not set.");
  process.exit(1);
}

const port = Number(process.env.PORT || 4000);
const distDir = resolve(process.cwd(), "dist");

console.log(`[Brick-TS] Starting Jadhav Architects Unified Container Server on port ${port}...`);

export const server = Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url);
    const pathname = url.pathname;

    // 1. API routes, Health check, and OpenAPI documentation route directly to Brick
    if (
      pathname.startsWith("/api/") ||
      pathname.startsWith("/_health") ||
      pathname === "/docs"
    ) {
      return app.handle(req);
    }

    // 2. Static Assets Serving from dist/
    const relativePath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const filePath = resolve(distDir, relativePath);

    // Prevent directory traversal attacks
    if (!filePath.startsWith(distDir)) {
      return new Response("Forbidden", { status: 403 });
    }

    const staticFile = Bun.file(filePath);
    if (await staticFile.exists()) {
      return new Response(staticFile);
    }

    // 3. If request contains a file extension (e.g. .js, .css, .png) and was not found, return 404
    // (Never return index.html for missing assets or images)
    if (pathname.includes(".") && !pathname.endsWith(".html")) {
      return new Response("Asset Not Found", { status: 404 });
    }

    // 4. SPA Client-Side Routing Fallback (returns index.html for valid routes like /gallery, /about, /admin)
    const indexHtml = Bun.file(join(distDir, "index.html"));
    if (await indexHtml.exists()) {
      return new Response(indexHtml, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
        },
      });
    }

    return new Response("Not Found", { status: 404 });
  },
});

console.log(`[Brick-TS] Server running at http://localhost:${server.port}`);
console.log(`[Brick-TS] Health check: http://localhost:${server.port}/_health`);
console.log(`[Brick-TS] OpenAPI documentation: http://localhost:${server.port}/docs`);
console.log(`[Brick-TS] Serving frontend SPA from ${distDir}`);
