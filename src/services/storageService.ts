/**
 * Uploads an image (Blob or File) to the S3-compatible storage upload endpoint.
 * The server stores the object privately in Backblaze B2 and returns the object key.
 * A public URL is returned only when S3_PUBLIC_URL is configured server-side (CDN or proxy).
 *
 * @param {Blob | File} file - The processed image file (WebP, JPEG, or PNG; max 10 MB).
 * @param {string} path - Target path hint (e.g. 'projects/image.webp' or 'page_content/hero.webp').
 * @returns {Promise<{ key: string; url: string | null }>} - Object key and optional public URL.
 */
export async function uploadFile(
  file: Blob | File,
  path: string = "projects/image.webp"
): Promise<{ key: string; url: string | null }> {
  const folder = path.startsWith("page_content") ? "page_content" : "projects";

  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);

  const res = await fetch("/api/upload/image", {
    method: "POST",
    body: formData,
    credentials: "include",
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `Upload failed with HTTP ${res.status}`);
  }

  const data = await res.json();
  if (!data.key) {
    throw new Error("Server returned success without an object key");
  }

  return { key: data.key, url: data.url ?? null };
}

/**
 * Uploads a native 3D GLB model file to the S3-compatible storage models endpoint.
 * The server validates the GLB magic header, stores the object privately in Backblaze B2,
 * and returns the object key. A public URL is returned only when S3_PUBLIC_URL is configured.
 *
 * @param {Blob | File} file - The .glb binary model file (max 35 MB).
 * @returns {Promise<{ key: string; url: string | null; size: number }>} - Upload result.
 */
export async function upload3DModel(
  file: Blob | File
): Promise<{ key: string; url: string | null; size: number }> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/upload/model", {
    method: "POST",
    body: formData,
    credentials: "include",
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `3D model upload failed with HTTP ${res.status}`);
  }

  const data = await res.json();
  if (!data.key) {
    throw new Error("Server returned success without an object key");
  }

  return {
    key: data.key,
    url: data.url ?? null,
    size: data.size,
  };
}
