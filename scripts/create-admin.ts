import { getPromiseDb } from "../server/db";
import { user, account } from "../server/auth-schema";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";

async function main() {
  const email = (process.env.ADMIN_EMAIL || "").replace(/^["']|["']$/g, "").toLowerCase().trim();
  const password = (process.env.ADMIN_PASSWORD || "").replace(/^["']|["']$/g, "");
  const name = (process.env.ADMIN_NAME || "Parag Jadhav").replace(/^["']|["']$/g, "").trim();

  if (!email || !email.includes("@")) {
    console.error(`[Admin Provisioning] Error: Missing or invalid ADMIN_EMAIL in environment: "${email}". Please configure ADMIN_EMAIL with a valid email address.`);
    process.exit(1);
  }

  if (!password || password.length < 8) {
    console.error(`[Admin Provisioning] Error: Missing or insufficiently strong ADMIN_PASSWORD in environment. Please configure ADMIN_PASSWORD.`);
    process.exit(1);
  }

  console.log(`[Admin Provisioning] Initializing trusted admin account: ${email}`);

  try {
    const db = getPromiseDb();

    // Check if account already exists
    const [existing] = await db.select().from(user).where(eq(user.email, email));
    if (existing) {
      console.log(`[Admin Provisioning] Admin account ${email} already exists (User ID: ${existing.id}).`);
      // Ensure existing user has role: "admin"
      if (existing.role !== "admin") {
        await db.update(user).set({ role: "admin", updatedAt: new Date() }).where(eq(user.id, existing.id));
        console.log(`[Admin Provisioning] Updated role for ${email} to 'admin'.`);
      }
      process.exit(0);
    }

    const userId = `admin_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
    const accountId = `acct_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
    const hashedPassword = await hashPassword(password);
    const now = new Date();

    // Insert user record with trusted role: "admin"
    await db.insert(user).values({
      id: userId,
      name,
      email,
      emailVerified: true,
      role: "admin",
      createdAt: now,
      updatedAt: now,
    });

    // Insert credential account record
    await db.insert(account).values({
      id: accountId,
      userId: userId,
      providerId: "credential",
      accountId: userId,
      password: hashedPassword,
      createdAt: now,
      updatedAt: now,
    });

    console.log(`[Admin Provisioning] Admin account created successfully! User ID: ${userId}`);
    process.exit(0);
  } catch (err: any) {
    console.error(`[Admin Provisioning] Error creating admin:`, err?.message || err);
    process.exit(1);
  }
}

main();
