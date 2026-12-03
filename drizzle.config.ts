// Only drizzle-kit reads this file (`bun run db:generate` / `db:migrate`); the app never runs it.
// Reads process.env directly so it stays dependency-free (see scripts/db-migrate.ts for the direct Neon URL).
export default {
  dialect: "postgresql",
  schema: "./server/schema.ts",
  out: "./drizzle/cms",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
};
