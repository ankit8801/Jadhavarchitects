import { pgTable, text, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";

export interface ProjectImage {
  url: string;
  title?: string;
  description?: string;
}

export const projects = pgTable("projects", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  philosophy: text("philosophy").notNull(),
  category: text("category").default("Residential"),
  location: text("location"),
  scale: text("scale"),
  completion: text("completion"),
  materials: text("materials"),
  mainImage: text("main_image"),
  images: jsonb("images").$type<ProjectImage[]>().default([]).notNull(),
  splineUrl: text("spline_url"),
  modelUrl: text("model_url"),
  modelPosterUrl: text("model_poster_url"),
  offset: boolean("offset").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const contacts = pgTable("contacts", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  project: text("project").default("Architectural Inquiry").notNull(),
  message: text("message").notNull(),
  status: text("status").default("Pending").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export * from "./auth-schema";
