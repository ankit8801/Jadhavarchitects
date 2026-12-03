import { createBrickClient } from "@brickkit/core/client";
import { createAuthClient } from "better-auth/client";
import { contract, type AppContract } from "./contract";

function getBaseUrl() {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return process.env.BETTER_AUTH_URL || "http://localhost:3000";
}

export const api = createBrickClient<AppContract>({
  baseUrl: getBaseUrl(),
  contract,
});

export const authClient = createAuthClient({
  baseURL: getBaseUrl(),
});
