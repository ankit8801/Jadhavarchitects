import { defineDatabase } from "@brickkit/core";
import * as schema from "./schema";

const dbUrl = process.env.DATABASE_URL;

if (!dbUrl) {
  throw new Error(
    "Missing required environment variable: DATABASE_URL. Please set DATABASE_URL in your environment."
  );
}

export const database = defineDatabase({
  engine: "postgres",
  url: dbUrl,
  tables: schema,
  schema,
  prepare: false, // Disables prepared statements for transaction-mode connection poolers (Neon PgBouncer)
});
