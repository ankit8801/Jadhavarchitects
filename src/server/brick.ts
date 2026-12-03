// Brick API mount for TanStack Start.
//
// The CMS API (server/app.ts, @brickkit/effect) runs in-process inside the Start server via the
// custom entry in `src/server.ts`; Better Auth is served at /api/auth/* from the same origin.
// Everything else falls through to Start.
import app from "virtual:brick-app";
import { getAuth } from "../../server/auth";

/** Forward one request to the Brick app (web-standard fetch in/out). */
export function handleBrickRequest(request: Request): Response | Promise<Response> {
  return app.fetch(request);
}

/** Forward one request to Better Auth. */
export function handleAuthRequest(request: Request): Response | Promise<Response> {
  return getAuth().handler(request);
}

const EXACT = new Set(["/api", "/_health", "/openapi.json", "/docs", "/swagger"]);
const PREFIXES = ["/api/", "/_health/", "/_brick/", "/swagger/", "/docs/"];

/** True when this pathname is served by Better Auth. */
export function isAuthPath(pathname: string): boolean {
  return pathname === "/api/auth" || pathname.startsWith("/api/auth/");
}

/** True when this pathname is served by the Brick backend. */
export function isBrickPath(pathname: string): boolean {
  return EXACT.has(pathname) || PREFIXES.some((p) => pathname.startsWith(p));
}
