import { assertAdmin } from "./auth";
import { getStorageClient } from "./storage";

export async function handleImageUpload(request: Request): Promise<Response> {
  try {
    await assertAdmin(request);

    const formData = await request.formData();
    const file = formData.get("file");
    const folder = (formData.get("folder") || "projects").toString();

    if (!file || !(file instanceof Blob)) {
      return Response.json({ error: "Missing or invalid file in request" }, { status: 400 });
    }

    // Allowed destination folders
    if (folder !== "projects" && folder !== "page_content") {
      return Response.json(
        { error: "Invalid target folder. Must be 'projects' or 'page_content'" },
        { status: 400 }
      );
    }

    // 10MB limit for web images
    const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
    if (file.size > MAX_IMAGE_BYTES) {
      return Response.json(
        { error: "Image exceeds maximum allowed size of 10MB" },
        { status: 400 }
      );
    }

    const allowedTypes = ["image/webp", "image/jpeg", "image/png"];
    if (!allowedTypes.includes(file.type)) {
      return Response.json(
        { error: `Unsupported image format: ${file.type}. Allowed: WebP, JPEG, PNG` },
        { status: 400 }
      );
    }

    const ext = file.type === "image/webp" ? "webp" : file.type === "image/png" ? "png" : "jpg";
    const objectKey = `${folder}/${crypto.randomUUID()}.${ext}`;

    const s3 = getStorageClient();
    const bytes = await file.arrayBuffer();
    const s3file = s3.file(objectKey);
    await s3file.write(bytes, { type: file.type });

    // Bucket is PRIVATE. S3_PUBLIC_URL should point to a CDN, Backblaze Friendly URL,
    // or signed-URL proxy. If not configured, return only the object key for now.
    const publicBase = (process.env.S3_PUBLIC_URL || "").replace(/^["']|["']$/g, "").replace(/\/+$/, "");
    const url = publicBase ? `${publicBase}/${objectKey}` : null;

    return Response.json({
      success: true,
      key: objectKey,
      url,
      size: file.size,
      type: file.type,
      note: url ? undefined : "S3_PUBLIC_URL not configured. Object stored privately; configure a CDN or signed-URL delivery for public access.",
    });
  } catch (err: any) {
    const status =
      err.message?.includes("UNAUTHORIZED") ? 401 :
      err.message?.includes("FORBIDDEN") ? 403 : 500;
    return Response.json({ error: err.message || "Failed to process image upload" }, { status });
  }
}

export async function handleModelUpload(request: Request): Promise<Response> {
  try {
    await assertAdmin(request);

    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof Blob)) {
      return Response.json({ error: "Missing or invalid model file in request" }, { status: 400 });
    }

    // 35MB ceiling for optimized 3D web models
    const MAX_MODEL_BYTES = 35 * 1024 * 1024;
    if (file.size > MAX_MODEL_BYTES) {
      return Response.json(
        {
          error: `3D model (${(file.size / (1024 * 1024)).toFixed(1)}MB) exceeds 35MB maximum. Please optimize textures and geometry before uploading.`,
        },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    // Validate GLB magic header: first 4 bytes must be 0x46546C67 ("glTF" in little-endian ASCII)
    const headerView = new Uint32Array(bytes.slice(0, 4));
    const isGlb = headerView[0] === 0x46546c67;
    if (!isGlb) {
      return Response.json(
        { error: "Invalid binary file: Not a valid GLB (glTF 2.0 binary) 3D model" },
        { status: 400 }
      );
    }

    const objectKey = `models/${crypto.randomUUID()}.glb`;
    const s3 = getStorageClient();
    const s3file = s3.file(objectKey);
    await s3file.write(bytes, { type: "model/gltf-binary" });

    // Bucket is PRIVATE. S3_PUBLIC_URL should point to a CDN, Backblaze Friendly URL,
    // or signed-URL proxy. If not configured, return only the object key for now.
    const publicBase = (process.env.S3_PUBLIC_URL || "").replace(/^["']|["']$/g, "").replace(/\/+$/, "");
    const url = publicBase ? `${publicBase}/${objectKey}` : null;

    return Response.json({
      success: true,
      key: objectKey,
      url,
      size: file.size,
      format: "glb",
      note: url ? undefined : "S3_PUBLIC_URL not configured. Object stored privately; configure a CDN or signed-URL delivery for public access.",
    });
  } catch (err: any) {
    const status =
      err.message?.includes("UNAUTHORIZED") ? 401 :
      err.message?.includes("FORBIDDEN") ? 403 : 500;
    return Response.json({ error: err.message || "Failed to process 3D model upload" }, { status });
  }
}
