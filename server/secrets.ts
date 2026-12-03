import "dotenv/config";
import { defineSecret } from "@brickkit/effect";

export const DATABASE_URL = defineSecret("DATABASE_URL");
export const AUTH_SECRET = defineSecret("AUTH_SECRET");
export const S3_ENDPOINT = defineSecret("S3_ENDPOINT");
export const S3_REGION = defineSecret("S3_REGION");
export const S3_BUCKET_NAME = defineSecret("S3_BUCKET_NAME");
export const S3_ACCESS_KEY_ID = defineSecret("S3_ACCESS_KEY_ID");
export const S3_SECRET_ACCESS_KEY = defineSecret("S3_SECRET_ACCESS_KEY");
export const S3_PUBLIC_URL = defineSecret("S3_PUBLIC_URL");
export const ADMIN_EMAIL = defineSecret("ADMIN_EMAIL");
