import "./secrets";
import { defineDatabase } from "@brickkit/effect";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Sanitize surrounding quotes if injected via Docker --env-file or shell
let rawUrl = process.env.DATABASE_URL;
if (rawUrl) {
  rawUrl = rawUrl.replace(/^["']|["']$/g, "").trim();
  process.env.DATABASE_URL = rawUrl;
}

// An offline dummy placeholder is used solely for contract generation/static analysis (the connection opens lazily)
const dbUrl = rawUrl || "postgres://build-placeholder:build@127.0.0.1:5432/build_placeholder";

export const database = defineDatabase({
  name: "cms",
  tables: schema,
  postgres: dbUrl,
  prepare: false, // Disables prepared statements for transaction-mode connection poolers (Neon PgBouncer)
});

let promiseDb: ReturnType<typeof createPromiseDb> | undefined;

function createPromiseDb() {
  return drizzle({ client: postgres(dbUrl, { prepare: false }) });
}

/**
 * A Promise-style drizzle handle over postgres-js. Brick's own database is an Effect driver, but
 * better-auth's drizzle adapter and the seed scripts `await` their queries.
 */
export function getPromiseDb() {
  return (promiseDb ??= createPromiseDb());
}
