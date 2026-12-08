import { AwsClient } from "aws4fetch";

interface StorageConfig {
  client: AwsClient;
  endpoint: string;
  bucket: string;
}

let cached: StorageConfig | null = null;

const unquote = (value: string | undefined) => (value || "").replace(/^["']|["']$/g, "").trim();

/**
 * Returns a singleton S3 client pointing to Backblaze B2. It signs with aws4fetch (plain fetch),
 * so it runs on Node and Bun alike, unlike Bun's own S3Client.
 */
export function getStorageClient(): StorageConfig {
  if (cached) return cached;

  const endpoint = unquote(process.env.S3_ENDPOINT).replace(/\/+$/, "");
  const region = unquote(process.env.S3_REGION);
  const accessKeyId = unquote(process.env.S3_ACCESS_KEY_ID);
  const secretAccessKey = unquote(process.env.S3_SECRET_ACCESS_KEY);
  const bucket = unquote(process.env.S3_BUCKET_NAME);

  if (!endpoint || !region || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error(
      "S3 storage credentials incomplete. Required: S3_ENDPOINT, S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_BUCKET_NAME"
    );
  }

  cached = {
    client: new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region }),
    endpoint,
    bucket,
  };
  return cached;
}

const objectUrl = (config: StorageConfig, key: string) => `${config.endpoint}/${config.bucket}/${key}`;

/** Writes one object to the private bucket. */
export async function putObject(key: string, bytes: ArrayBuffer, contentType: string): Promise<void> {
  const config = getStorageClient();
  const res = await config.client.fetch(objectUrl(config, key), {
    method: "PUT",
    body: bytes,
    headers: { "content-type": contentType },
  });
  if (!res.ok) throw new Error(`Object upload failed with HTTP ${res.status}`);
}

/**
 * Strict regex validation for permitted object keys:
 * - Must start with allowed top-level directory: projects/, page_content/, or models/
 * - Only safe URL-friendly characters: a-z, A-Z, 0-9, dash, underscore, dot
 * - Rejects any directory traversal (..) or leading/trailing slashes
 * - Supported extensions: webp, jpg, jpeg, png, glb
 */
const VALID_KEY_REGEX = /^(projects|page_content|models)\/[a-zA-Z0-9_.-]+\.(webp|jpg|jpeg|png|glb)$/;

export function isValidStorageKey(key: unknown): key is string {
  if (typeof key !== "string" || !key) return false;
  const trimmed = key.trim();
  if (trimmed.includes("..") || trimmed.startsWith("/") || trimmed.startsWith("\\")) {
    return false;
  }
  return VALID_KEY_REGEX.test(trimmed);
}

/**
 * Generates a temporary GET pre-signed URL for a stored B2 object key.
 *
 * Rules:
 * 1. If key is an external URL (http:// or https://), returns it unchanged.
 * 2. If key is null, undefined, or empty, returns null.
 * 3. If key matches an authorized private storage path, generates a Signature V4 URL with 3600s TTL.
 * 4. If key is invalid or unauthorized, returns null (never throws to avoid crashing page rendering).
 *
 * @param key Object key or existing URL string
 * @param expiresIn TTL in seconds (default 3600)
 */
export async function getSignedAssetUrl(key: unknown, expiresIn: number = 3600): Promise<string | null> {
  if (!key || typeof key !== "string") return null;
  const trimmed = key.trim();

  // 1. External / legacy URL passthrough (e.g. Google User Content, ImgBB, etc.)
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  // 2. Validate key against strict storage folder & path safety rules
  if (!isValidStorageKey(trimmed)) {
    return null;
  }

  try {
    const config = getStorageClient();
    const url = new URL(objectUrl(config, trimmed));
    url.searchParams.set("X-Amz-Expires", String(expiresIn));
    const signed = await config.client.sign(url.toString(), { method: "GET", aws: { signQuery: true } });
    return signed.url;
  } catch (err) {
    console.warn(`[StorageSigner] Failed to sign key "${trimmed}":`, err);
    return null;
  }
}

/**
 * Enriches a single project record by calculating pre-signed GET URLs
 * for mainImage, each item in images[], and modelUrl while preserving original keys.
 */
export async function enrichProjectWithSignedUrls<T extends Record<string, any>>(project: T): Promise<T> {
  if (!project) return project;

  const [mainImageUrl, modelSignedUrl] = await Promise.all([
    getSignedAssetUrl(project.mainImage),
    getSignedAssetUrl(project.modelUrl),
  ]);

  let enrichedImages = project.images;
  if (Array.isArray(project.images)) {
    enrichedImages = await Promise.all(
      project.images.map(async (img: any) => {
        if (typeof img === "string") {
          return {
            key: img,
            url: (await getSignedAssetUrl(img)) || img,
          };
        }
        if (img && typeof img === "object") {
          const rawUrl = img.key || img.url;
          return {
            ...img,
            key: img.key || img.url,
            url: (await getSignedAssetUrl(rawUrl)) || rawUrl,
          };
        }
        return img;
      }),
    );
  }

  return {
    ...project,
    // Preserve database keys unchanged
    mainImage: project.mainImage,
    modelUrl: project.modelUrl,
    // Provide ephemeral signed GET URLs for client consumption
    mainImageUrl: mainImageUrl || project.mainImage,
    modelSignedUrl: modelSignedUrl || project.modelUrl,
    images: enrichedImages,
  };
}

/**
 * Enriches a settings value map by signing image keys (e.g. aboutPortrait, servicesModel).
 */
export async function enrichSettingsWithSignedUrls<T extends Record<string, any>>(settingsObj: T): Promise<T> {
  if (!settingsObj || typeof settingsObj !== "object") return settingsObj;

  const result: Record<string, any> = { ...settingsObj };

  // Known settings image fields across Home, About, Services, and Practice content
  const imageKeys = [
    "aboutPortrait",
    "aboutPhilosophy",
    "aboutResilience",
    "servicesModel",
    "homeHero",
    "homeFeaturedImage",
    "homeIntroImage",
  ];
  await Promise.all(
    imageKeys.map(async (k) => {
      if (result[k] && typeof result[k] === "string") {
        result[`${k}SignedUrl`] = (await getSignedAssetUrl(result[k])) || result[k];
      }
    }),
  );

  return result as T;
}
