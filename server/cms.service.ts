import { crud, defineService, Forbidden } from "@brickkit/core";
import { Effect } from "effect";
import { database } from "./db";
import * as schema from "./schema";
import { assertAdmin } from "./auth";

export const cmsService = defineService("cms", {
  database,
});

const requireAdmin = (request: Request) =>
  Effect.tryPromise({
    try: () => assertAdmin(request),
    catch: () => new Forbidden({ message: "Administrator access required" }),
  }).pipe(Effect.asVoid);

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
    guard: ({ operation, ctx }) =>
      ["list", "get", "findOne", "count", "exists"].includes(operation)
        ? Effect.void
        : requireAdmin(ctx.request),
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
    guard: ({ operation, ctx }) =>
      ["list", "get", "findOne"].includes(operation)
        ? Effect.void
        : requireAdmin(ctx.request),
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
    guard: ({ operation, ctx }) => (operation === "create" ? Effect.void : requireAdmin(ctx.request)),
  },
});
