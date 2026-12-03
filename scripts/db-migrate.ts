import { spawn } from "node:child_process";

const action = process.argv[2] || "migrate";
const extraArgs = process.argv.slice(3);

const directUrl = process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL;

if (!directUrl) {
  console.error(
    "Error: Neither DATABASE_URL_DIRECT nor DATABASE_URL is set in environment."
  );
  process.exit(1);
}

// Ensure migration runs directly against PostgreSQL (bypassing connection pooler)
const childEnv = {
  ...process.env,
  DATABASE_URL: directUrl,
};

// `brick db` still loads @brickkit/core and drizzle-orm 0.45, so drizzle-kit 1.0 (drizzle.config.ts) runs the migrations.
const cmdArgs = ["x", "drizzle-kit", action, ...extraArgs];

console.log(`[db-migrate] Executing 'drizzle-kit ${action}' with direct Neon connection...`);

const child = spawn(process.execPath, cmdArgs, {
  stdio: "inherit",
  env: childEnv,
  shell: process.platform === "win32",
});

child.on("close", (code) => {
  if (code !== 0) {
    console.error(`[db-migrate] Command exited with code ${code}`);
    process.exit(code ?? 1);
  }
  console.log(`[db-migrate] Migration command '${action}' completed successfully.`);
  process.exit(0);
});

child.on("error", (err) => {
  console.error(`[db-migrate] Failed to spawn process:`, err.message);
  process.exit(1);
});
