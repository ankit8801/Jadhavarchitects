import { brick } from "@brickkit/effect";
import { Effect } from "effect";
import { cmsService } from "./cms.service";
import { handleImageUpload, handleModelUpload, MAX_IMAGE_BYTES, MAX_MODEL_BYTES } from "./upload";

const MULTIPART_OVERHEAD_BYTES = 1024 * 1024;

export const app = brick({
  services: [cmsService],
  prefix: "/api",
  title: "Jadhav Architects CMS API",
  version: "1.0.0",
  docs: true,
  secrets: {
    validate: false, // Allows contract generation and offline inspection when local envs are not yet set
  },
  endpoints: [
    {
      method: "POST",
      path: "/api/upload/image",
      maxBodyBytes: MAX_IMAGE_BYTES + MULTIPART_OVERHEAD_BYTES,
      handler: ({ request }) => Effect.promise(() => handleImageUpload(request)),
    },
    {
      method: "POST",
      path: "/api/upload/model",
      maxBodyBytes: MAX_MODEL_BYTES + MULTIPART_OVERHEAD_BYTES,
      handler: ({ request }) => Effect.promise(() => handleModelUpload(request)),
    },
  ],
});

export default app;
