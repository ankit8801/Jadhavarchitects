import postgres from "postgres";

const pooledUrl = process.env.DATABASE_URL;
const directUrl = process.env.DATABASE_URL_DIRECT;

if (!pooledUrl) {
  console.error("ERROR: DATABASE_URL is missing in environment.");
  process.exit(1);
}
if (!directUrl) {
  console.error("ERROR: DATABASE_URL_DIRECT is missing in environment.");
  process.exit(1);
}

// Check hostname format without revealing password or username
try {
  const pooledParsed = new URL(pooledUrl);
  const directParsed = new URL(directUrl);

  console.log("Pooled host has '-pooler':", pooledParsed.hostname.includes("-pooler"));
  console.log("Direct host has '-pooler':", directParsed.hostname.includes("-pooler"));
  console.log(
    "Pooled and Direct hosts target same cluster:",
    pooledParsed.hostname.replace("-pooler", "") === directParsed.hostname
  );
  console.log("Database name:", pooledParsed.pathname.replace(/^\//, ""));
} catch (e: any) {
  console.error("URL parsing error:", e.message);
  process.exit(1);
}

async function testConnection(label: string, url: string, prepare: boolean) {
  console.log(`\nConnecting to ${label}...`);
  const sql = postgres(url, { max: 1, connect_timeout: 15, prepare });
  try {
    const rows = await sql`SELECT current_database() as db, current_user as usr, version() as ver`;
    const info = rows[0];
    console.log(`✓ ${label} Connection successful!`);
    console.log(`  Database name: ${info.db}`);
    console.log(`  Current role : ${info.usr}`);
    console.log(`  PG Version   : ${info.ver.split(" on ")[0]}`);
  } catch (err: any) {
    console.error(`✗ ${label} failed:`, err.message);
    throw err;
  } finally {
    await sql.end({ timeout: 5 });
  }
}

async function main() {
  try {
    // 1. Test pooled connection (transaction mode, prepare: false)
    await testConnection("Neon Pooled Endpoint (DATABASE_URL)", pooledUrl!, false);

    // 2. Test direct connection (prepare: true is default for direct)
    await testConnection("Neon Direct Endpoint (DATABASE_URL_DIRECT)", directUrl!, true);

    console.log("\n==========================================");
    console.log("ALL NEON POSTGRESQL CONNECTIVITY TESTS PASSED!");
    console.log("==========================================");
  } catch (err: any) {
    console.error("\nDatabase connectivity check failed:", err?.message || err);
    process.exit(1);
  }
}

main();
