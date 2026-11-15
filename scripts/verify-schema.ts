import postgres from "postgres";

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error("Missing DATABASE_URL");
  process.exit(1);
}

const sql = postgres(dbUrl, { prepare: false });

async function verify() {
  try {
    const tables = await sql`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `;
    console.log("Verified tables in Neon development database (neondb):");
    tables.forEach((t) => console.log(`  ✓ ${t.table_name}`));

    const required = [
      "account",
      "contacts",
      "projects",
      "session",
      "settings",
      "user",
      "verification",
    ];
    const existing = new Set(tables.map((t) => t.table_name));
    const missing = required.filter((r) => !existing.has(r));

    if (missing.length > 0) {
      console.error("Missing required tables:", missing);
      process.exit(1);
    }

    console.log("\nAll 7 required tables are present in the database!");
  } catch (err: any) {
    console.error("Verification failed:", err.message);
    process.exit(1);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

verify();
