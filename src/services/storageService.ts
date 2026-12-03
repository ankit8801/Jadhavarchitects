/**
 * Uploads an image (Blob or File) to the Brick Cloudflare R2 upload action.
 * @param {Blob | File} file - The processed image file.
 * @param {string} path - Target path hint (e.g. 'projects/image.webp' or 'page_content/hero.webp').
 * @returns {Promise<string>} - The public image URL.
 */
export async function uploadFile(file: Blob | File, path: string = "projects/image.webp"): Promise<string> {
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
  if (!data.url) {
    throw new Error("Server returned success without image URL");
  }

  return data.url;
}

/**
 * Uploads a native 3D GLB model file to the dedicated Cloudflare R2 models endpoint.
 * @param {Blob | File} file - The .glb binary model file.
 * @returns {Promise<{ url: string; key: string; size: number }>} - Upload result with public model URL.
 */
export async function upload3DModel(file: Blob | File): Promise<{ url: string; key: string; size: number }> {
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
  return {
    url: data.url,
    key: data.key,
    size: data.size,
  };
}
