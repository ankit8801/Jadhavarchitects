import { defineDatabase } from "@brickkit/core";
import * as schema from "./schema";

// Sanitize surrounding quotes if injected via Docker --env-file or shell
let rawUrl = process.env.DATABASE_URL;
if (rawUrl) {
  rawUrl = rawUrl.replace(/^["']|["']$/g, "").trim();
  process.env.DATABASE_URL = rawUrl;
}

// Use environment DATABASE_URL. An offline dummy placeholder is used solely for offline contract generation/static analysis
const dbUrl = rawUrl || "postgres://build-placeholder:build@127.0.0.1:5432/build_placeholder";

export const database = defineDatabase({
  engine: "postgres",
  url: dbUrl,
  tables: schema,
  schema,
  prepare: false, // Disables prepared statements for transaction-mode connection poolers (Neon PgBouncer)
});
