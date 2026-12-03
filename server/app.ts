import { brick } from "@brickkit/core";
import { cmsService } from "./cms.service";
import { getAuth } from "./auth";
import { handleImageUpload, handleModelUpload } from "./upload";

export const app = brick({
  services: [cmsService],
  prefix: "/api",
  title: "Jadhav Architects CMS API",
  version: "1.0.0",
  docs: true,
  cors: {
    origin: true,
    credentials: true,
  },
  secrets: {
    validate: false, // Allows contract generation and offline inspection when local envs are not yet set
  },
});

// 1. Mount Better Auth endpoints at /api/auth/*
app.all("/api/auth/*", ({ request }: { request: Request }) => {
  const auth = getAuth();
  return auth.handler(request);
});

// 2. Mount Authenticated Image Upload endpoint at /api/upload/image
app.post("/api/upload/image", ({ request }: { request: Request }) => {
  return handleImageUpload(request);
});

// 3. Mount Authenticated 3D Model Upload endpoint at /api/upload/model
app.post("/api/upload/model", ({ request }: { request: Request }) => {
  return handleModelUpload(request);
});

export default app;
