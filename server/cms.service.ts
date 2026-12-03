import { crud, defineService } from "@brickkit/effect";
import { Effect } from "effect";
import { database } from "./db";
import * as schema from "./schema";
import { assertAdmin } from "./auth";

export const cmsService = defineService("cms", {
  database,
});

/** True when the request carries a verified administrator session. */
const isAdmin = (request: Request) =>
  Effect.tryPromise(() => assertAdmin(request)).pipe(
    Effect.match({ onFailure: () => false, onSuccess: () => true }),
  );

// 1. PROJECTS RESOURCE
export const projectsResource = crud(cmsService, {
  name: "projects",
  table: schema.projects,
  fields: {
    id: { read: true, create: true },
    title: { read: true, create: true, update: true, sort: true },
    subtitle: { read: true, create: true, update: true },
    philosophy: { read: true, create: true, update: true },
    category: { read: true, create: true, update: true, sort: true },
    location: { read: true, create: true, update: true },
    scale: { read: true, create: true, update: true },
    completion: { read: true, create: true, update: true },
    materials: { read: true, create: true, update: true },
    mainImage: { read: true, create: true, update: true },
    images: { read: true, create: true, update: true },
    splineUrl: { read: true, create: true, update: true },
    modelUrl: { read: true, create: true, update: true },
    modelPosterUrl: { read: true, create: true, update: true },
    offset: { read: true, create: true, update: true },
    createdAt: { read: true, sort: true },
    updatedAt: { read: true, sort: true },
  },
  access: {
    authorize: ({ operation, ctx }) =>
      // Publicly viewable portfolio; create, update and delete require a verified admin
      ["list", "get", "findOne", "count", "exists"].includes(operation)
        ? Effect.succeed(true)
        : isAdmin(ctx.request),
  },
});

// 2. SETTINGS RESOURCE
export const settingsResource = crud(cmsService, {
  name: "settings",
  table: schema.settings,
  fields: {
    key: { read: true, create: true },
    value: { read: true, create: true, update: true },
    updatedAt: { read: true, sort: true },
  },
  access: {
    authorize: ({ operation, ctx }) =>
      // Public site settings are readable; updating them requires a verified admin
      ["list", "get", "findOne"].includes(operation)
        ? Effect.succeed(true)
        : isAdmin(ctx.request),
  },
});

// 3. CONTACTS RESOURCE (INQUIRIES PIPELINE)
export const contactsResource = crud(cmsService, {
  name: "contacts",
  table: schema.contacts,
  fields: {
    id: { read: true, create: true },
    name: { read: true, create: true },
    email: { read: true, create: true },
    project: { read: true, create: true },
    message: { read: true, create: true },
    status: { read: true, create: true, update: true, sort: true },
    createdAt: { read: true, sort: true },
    updatedAt: { read: true, sort: true },
  },
  access: {
    authorize: ({ operation, ctx }) =>
      // Public inquiry submission; review, status updates and deletion require a verified admin
      operation === "create" ? Effect.succeed(true) : isAdmin(ctx.request),
  },
});
