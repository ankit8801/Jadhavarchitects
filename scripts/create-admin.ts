import { getAuth } from "../server/auth";

async function main() {
  const email = process.env.ADMIN_EMAIL || "admin@jadhavarchitects.com";
  const password = process.env.ADMIN_PASSWORD || "ChangeMeSecurely2026!";
  const name = process.env.ADMIN_NAME || "Parag Jadhav";

  console.log(`[Admin Provisioning] Initializing admin account: ${email}`);

  try {
    const auth = getAuth();
    const result = await auth.api.signUpEmail({
      body: {
        email,
        password,
        name,
      },
    });

    console.log(`[Admin Provisioning] Admin account created successfully! User ID: ${result?.user?.id || "created"}`);
    process.exit(0);
  } catch (err: any) {
    if (err?.message?.includes("already exists") || err?.code === "USER_ALREADY_EXISTS") {
      console.log(`[Admin Provisioning] Admin account ${email} already exists.`);
      process.exit(0);
    }
    console.error(`[Admin Provisioning] Error creating admin:`, err?.message || err);
    process.exit(1);
  }
}

main();
