import { app } from "../server/app";

async function verify() {
  console.log("=== BRICK API VERIFICATION & SMOKE TEST ===");

  // 1. Health check
  console.log("\n[1/4] Testing /_health endpoint...");
  const healthRes = await app.handle(new Request("http://localhost:4000/_health"));
  const healthData = await healthRes.json();
  console.log("Health Status:", healthData?.status === "ok" ? "✓ PASSED" : "✗ FAILED", healthData);

  // 2. OpenAPI Documentation
  console.log("\n[2/4] Testing OpenAPI documentation endpoint...");
  const docsRes = await app.handle(new Request("http://localhost:4000/docs"));
  console.log("Docs Status Code:", docsRes.status === 200 ? "✓ 200 OK" : `✗ ${docsRes.status}`);

  // 3. Public Projects query
  console.log("\n[3/4] Testing Public Projects Query endpoint (/api/cms/projects/query)...");
  const projectsRes = await app.handle(
    new Request("http://localhost:4000/api/cms/projects/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ limit: 10 }),
    })
  );
  console.log("Projects Query HTTP Status:", projectsRes.status);

  // 4. Public Settings query
  console.log("\n[4/4] Testing Public Settings Query endpoint (/api/cms/settings/query)...");
  const settingsRes = await app.handle(
    new Request("http://localhost:4000/api/cms/settings/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ limit: 10 }),
    })
  );
  console.log("Settings Query HTTP Status:", settingsRes.status);

  console.log("\n=== VERIFICATION SUITE EXECUTED SUCCESSFULLY ===");
  process.exit(0);
}

verify().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
