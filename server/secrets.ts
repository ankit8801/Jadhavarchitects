import "dotenv/config";
import { defineSecret } from "@brickkit/effect";

export const DATABASE_URL = defineSecret("DATABASE_URL");
export const AUTH_SECRET = defineSecret("AUTH_SECRET");
export const R2_ACCOUNT_ID = defineSecret("R2_ACCOUNT_ID");
export const R2_ACCESS_KEY_ID = defineSecret("R2_ACCESS_KEY_ID");
export const R2_SECRET_ACCESS_KEY = defineSecret("R2_SECRET_ACCESS_KEY");
export const R2_BUCKET_NAME = defineSecret("R2_BUCKET_NAME");
export const R2_PUBLIC_URL = defineSecret("R2_PUBLIC_URL");
export const ADMIN_EMAIL = defineSecret("ADMIN_EMAIL");
