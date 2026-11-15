import { defineService, defineResource } from "@brickkit/core";
import { crud } from "@brickkit/crud";
import { database } from "./db";
import * as schema from "./schema";
import { assertAdmin } from "./auth";

export const cmsService = defineService("cms", {
  database,
});

// 1. PROJECTS RESOURCE
export const projectsResource = defineResource(cmsService, {
  name: "projects",
  table: schema.projects,
  id: schema.projects.id,
});

projectsResource.use(
  crud({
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
      authorize: async ({ operation, ctx }: any) => {
        // Publicly viewable portfolio
        if (["list", "get", "findOne", "count", "exists"].includes(operation)) {
          return true;
        }
        // Project create, update, delete requires verified admin
        try {
          await assertAdmin(ctx.request);
          return true;
        } catch {
          return false;
        }
      },
    },
  })
);

// 2. SETTINGS RESOURCE
export const settingsResource = defineResource(cmsService, {
  name: "settings",
  table: schema.settings,
  id: schema.settings.key,
});

settingsResource.use(
  crud({
    fields: {
      key: { read: true, create: true },
      value: { read: true, create: true, update: true },
      updatedAt: { read: true, sort: true },
    },
    access: {
      authorize: async ({ operation, ctx }: any) => {
        // Reading public site settings
        if (["list", "get", "findOne"].includes(operation)) {
          return true;
        }
        // Updating settings requires verified admin
        try {
          await assertAdmin(ctx.request);
          return true;
        } catch {
          return false;
        }
      },
    },
  })
);

// 3. CONTACTS RESOURCE (INQUIRIES PIPELINE)
export const contactsResource = defineResource(cmsService, {
  name: "contacts",
  table: schema.contacts,
  id: schema.contacts.id,
});

contactsResource.use(
  crud({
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
      authorize: async ({ operation, ctx }: any) => {
        // Public contact inquiry submission
        if (operation === "create") {
          return true;
        }
        // Inquiry review, pipeline status updates, and inquiry deletion require verified admin
        try {
          await assertAdmin(ctx.request);
          return true;
        } catch {
          return false;
        }
      },
    },
  })
);
