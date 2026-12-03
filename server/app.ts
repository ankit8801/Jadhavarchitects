import { brick } from "@brickkit/effect";
import { Effect } from "effect";
import { cmsService } from "./cms.service";
import { handleImageUpload, handleModelUpload } from "./upload";

// Room for the multipart framing around the largest file each endpoint accepts (10MB image, 35MB model).
const MAX_IMAGE_BODY_BYTES = 11 * 1024 * 1024;
const MAX_MODEL_BODY_BYTES = 36 * 1024 * 1024;

export const app = brick({
  services: [cmsService],
  prefix: "/api",
  title: "Jadhav Architects CMS API",
  version: "1.0.0",
  docs: true,
  cors: true, // same origin: Start serves the site and the API together
  secrets: {
    validate: false, // Allows contract generation and offline inspection when local envs are not yet set
  },
  endpoints: [
    // Authenticated image upload at /api/upload/image
    {
      method: "POST",
      path: "/api/upload/image",
      maxBodyBytes: MAX_IMAGE_BODY_BYTES,
      handler: ({ request }) => Effect.promise(() => handleImageUpload(request)),
    },
    // Authenticated 3D model upload at /api/upload/model
    {
      method: "POST",
      path: "/api/upload/model",
      maxBodyBytes: MAX_MODEL_BODY_BYTES,
      handler: ({ request }) => Effect.promise(() => handleModelUpload(request)),
    },
  ],
});

export default app;
