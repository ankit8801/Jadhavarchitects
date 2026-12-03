export default {
  dialect: "postgresql",
  schema: "./server/schema.ts",
  out: "./drizzle/cms",
  dbCredentials: { url: process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL || "" },
};
