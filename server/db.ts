import { defineDatabase } from "@brickkit/core";
import * as schema from "./schema";

const dbUrl = process.env.DATABASE_URL || "postgres://postgres:postgres@localhost:5432/architect_db";

export const database = defineDatabase({
  engine: "postgres",
  url: dbUrl,
  schema,
});
