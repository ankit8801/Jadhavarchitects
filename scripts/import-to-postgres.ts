import { getPromiseDb } from "../server/db";
import * as schema from "../server/schema";
import { projects as fallbackProjects } from "../src/data/projects";

async function runImport() {
  console.log("=== JADHAV ARCHITECTS POSTGRESQL SEED / IMPORT SCRIPT ===");
  console.log("Target: Neon PostgreSQL Development Database (neondb)");
  const db = getPromiseDb();

  // 1. Seed / Import Settings
  console.log("\n[1/3] Seeding Global Settings...");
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
  console.log("\n[2/3] Importing Projects...");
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

  // 3. Seed Synthetic Inquiries for Development Testing (Preserving Inquiry Pipeline)
  console.log("\n[3/3] Seeding Synthetic Inquiries for Development Testing...");
  const syntheticInquiries = [
    {
      id: "inq_dev_test_001",
      name: "Studio Design Inquiry",
      email: "synthetic.client1@example.com",
      project: "Residential Sanctuary Design",
      message: "Exploring architectural concepts for a 500 sqm hillside residence with sustainable basalt and timber.",
      status: "Pending",
    },
    {
      id: "inq_dev_test_002",
      name: "Civic Pavilion Partner",
      email: "synthetic.client2@example.com",
      project: "Bespoke Cultural Pavilion",
      message: "Inquiry regarding architectural design and spatial planning collaboration for a municipal museum wing.",
      status: "In Progress",
    },
    {
      id: "inq_dev_test_003",
      name: "Gallery Director Demo",
      email: "synthetic.client3@example.com",
      project: "Exhibition Space Renovation",
      message: "Discussion regarding light wells and monolithic concrete casting for a private modern art gallery.",
      status: "Completed",
    },
  ];

  for (const inq of syntheticInquiries) {
    try {
      await db
        .insert(schema.contacts)
        .values(inq)
        .onConflictDoUpdate({
          target: schema.contacts.id,
          set: {
            status: inq.status,
            updatedAt: new Date(),
          },
        });
      console.log(`✓ Synthetic inquiry seeded: ${inq.id} (status: ${inq.status})`);
    } catch (err: any) {
      console.error(`Failed to seed synthetic inquiry ${inq.id}:`, err?.message || err);
    }
  }

  console.log("\n=== POSTGRESQL SEED / IMPORT COMPLETED SUCCESSFULLY ===");
  process.exit(0);
}

runImport().catch((err) => {
  console.error("Fatal import error:", err);
  process.exit(1);
});
