import { database } from "../server/db";
import * as schema from "../server/schema";
import { projects as fallbackProjects } from "../src/data/projects";

async function runImport() {
  console.log("=== JADHAV ARCHITECTS POSTGRESQL SEED / IMPORT SCRIPT ===");
  const db = database.getDb();

  // 1. Seed / Import Settings
  console.log("\n[1/2] Seeding Global Settings...");
  try {
    const globalSettings = {
      aboutPortrait: "https://i.ibb.co/j94xwBvg/blob.jpg",
      servicesModel: "https://i.ibb.co/b5jgYXGD/blob.jpg",
      watermarkEnabled: true,
      watermarkText: "Jadhav Architects",
    };

    await db
      .insert(schema.settings)
      .values({
        key: "global",
        value: globalSettings,
      })
      .onConflictDoUpdate({
        target: schema.settings.key,
        set: {
          value: globalSettings,
          updatedAt: new Date(),
        },
      });

    console.log("✓ Settings record 'global' inserted/updated.");
  } catch (err: any) {
    console.error("Failed to seed settings:", err?.message || err);
  }

  // 2. Seed / Import Curated Projects
  console.log("\n[2/2] Importing Projects...");
  for (const item of fallbackProjects) {
    try {
      const projectRow = {
        id: item.id,
        title: item.title,
        subtitle: item.subtitle,
        philosophy: item.description, // Normalizing legacy description into philosophy
        category: item.category || "Residential",
        location: item.location,
        scale: item.scale,
        completion: item.completion,
        materials: item.materials,
        mainImage: item.image,
        images: [
          {
            url: item.image,
            title: item.title,
            description: item.description,
          },
        ],
        offset: Boolean(item.offset),
      };

      await db
        .insert(schema.projects)
        .values(projectRow)
        .onConflictDoUpdate({
          target: schema.projects.id,
          set: {
            title: projectRow.title,
            subtitle: projectRow.subtitle,
            philosophy: projectRow.philosophy,
            category: projectRow.category,
            location: projectRow.location,
            scale: projectRow.scale,
            completion: projectRow.completion,
            materials: projectRow.materials,
            mainImage: projectRow.mainImage,
            images: projectRow.images,
            offset: projectRow.offset,
            updatedAt: new Date(),
          },
        });

      console.log(`✓ Project imported: ${item.id} (${item.title})`);
    } catch (err: any) {
      console.error(`Failed to import project ${item.id}:`, err?.message || err);
    }
  }

  console.log("\n=== IMPORT COMPLETED ===");
  process.exit(0);
}

runImport().catch((err) => {
  console.error("Fatal import error:", err);
  process.exit(1);
});
