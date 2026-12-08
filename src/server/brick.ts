import app from "virtual:brick-app";
import { getAuth } from "../../server/auth";

export function handleBrickRequest(request: Request): Response | Promise<Response> {
  return app.fetch(request);
}

export function handleAuthRequest(request: Request): Response | Promise<Response> {
  return getAuth().handler(request);
}

const EXACT = new Set(["/api", "/_health", "/openapi.json", "/docs", "/swagger"]);
const PREFIXES = ["/api/", "/_health/", "/_brick/", "/swagger/", "/docs/"];

export function isAuthPath(pathname: string): boolean {
  return pathname === "/api/auth" || pathname.startsWith("/api/auth/");
}

export function isBrickPath(pathname: string): boolean {
  return EXACT.has(pathname) || PREFIXES.some((p) => pathname.startsWith(p));
}
