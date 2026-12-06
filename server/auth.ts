import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import * as authSchema from "./auth-schema";
import { database } from "./db";

let authInstance: any = null;

export function getAuth(): any {
  if (!authInstance) {
    const db = database.getDb();
    authInstance = betterAuth({
      database: drizzleAdapter(db, {
        provider: "pg",
        schema: {
          user: authSchema.user,
          session: authSchema.session,
          account: authSchema.account,
          verification: authSchema.verification,
        },
      }),
      user: {
        additionalFields: {
          role: {
            type: "string",
            required: false,
            defaultValue: "user",
            input: false, // Disallow client-provided role assignment
          },
        },
      },
      emailAndPassword: {
        enabled: true,
        disableSignUp: true, // Disallow public anonymous registration
        requireEmailVerification: false,
      },
      secret: (process.env.AUTH_SECRET || "development-temporary-secret-change-in-production-12345678").replace(/^["']|["']$/g, "").trim(),
      baseURL: (process.env.BETTER_AUTH_URL || "http://localhost:4000").replace(/^["']|["']$/g, "").trim(),
      trustedOrigins: [
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:4000",
        ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(",") : [])
      ],
    });
  }
  return authInstance;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

/**
 * Server-side security guard:
 * Verifies that the request carries a valid session AND belongs to an authorized administrator.
 * Protects against unauthorized writes even if an unprivileged user was created.
 */
export async function assertAdmin(request: Request): Promise<AdminUser> {
  const auth = getAuth();
  if (!auth) {
    throw new Error("UNAUTHORIZED: Authentication engine not initialized");
  }

  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session || !session.user) {
    throw new Error("UNAUTHORIZED: Valid administrator session required");
  }

  const user = session.user as any;
  const adminEmailAllowlist = (process.env.ADMIN_EMAIL || "").replace(/^["']|["']$/g, "").toLowerCase().trim();

  // Strict security check: Must have verified admin role AND match server-side configured admin email allowlist
  const isRoleAdmin = user.role === "admin";
  const isEmailAdmin = adminEmailAllowlist ? user.email.toLowerCase().trim() === adminEmailAllowlist : true;

  if (!isRoleAdmin || !isEmailAdmin) {
    throw new Error("FORBIDDEN: User does not have administrative privileges");
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role || "admin",
  };
}
