import { api } from "../lib/api";
import { projects as fallbackProjects } from "../data/projects";

export interface ProjectData {
  id?: string;
  title: string;
  subtitle?: string | null;
  philosophy?: string;
  description?: string;
  category?: string | null;
  location?: string | null;
  scale?: string | null;
  completion?: string | null;
  materials?: string | null;
  mainImage?: string | null;
  image?: string | null;
  images?: any[];
  splineUrl?: string | null;
  modelUrl?: string | null;
  modelPosterUrl?: string | null;
  offset?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Rows from the API and the bundled fallback always carry an id.
export type ProjectRecord = ProjectData & { id: string };

export async function fetchProjects(): Promise<ProjectRecord[]> {
  try {
    const res = await api.cms.projects.list({
      orderBy: [{ field: "createdAt", direction: "desc" }],
    });

    const items = res?.items || [];
    if (items.length === 0) {
      // Return curated architectural portfolio as fallback when DB has no custom pieces
      return fallbackProjects as any;
    }

    return items.map((p) => ({
      ...p,
      images: Array.isArray(p.images) ? p.images : [],
      // Normalize legacy field variations
      description: p.philosophy,
      image: p.mainImage || (Array.isArray(p.images) && p.images[0] ? (typeof p.images[0] === 'string' ? p.images[0] : p.images[0].url) : null),
    }));
  } catch (err) {
    console.warn("[ProjectService] Failed to fetch remote projects, using fallback:", err);
    return fallbackProjects as any;
  }
}

export async function getProjectById(id: string): Promise<ProjectData | null> {
  try {
    const project = await api.cms.projects.get({ id });
    if (project) {
      return {
        ...project,
        images: Array.isArray(project.images) ? project.images : [],
        description: project.philosophy,
        image: project.mainImage || (Array.isArray(project.images) && project.images[0] ? (typeof project.images[0] === 'string' ? project.images[0] : project.images[0].url) : null),
      };
    }
  } catch {
    // If not found in remote database, check fallback portfolio
  }

  const fallback = fallbackProjects.find((p) => p.id === id);
  if (fallback) {
    return {
      ...fallback,
      philosophy: fallback.description,
      mainImage: fallback.image,
      images: [{ url: fallback.image, title: fallback.title, description: fallback.description }],
    };
  }

  return null;
}

export async function createProject(data: ProjectData): Promise<{ success: boolean; id: string }> {
  const title = (data.title || "").trim();
  const philosophy = (data.philosophy || data.description || "").trim();

  if (!title) throw new Error("Missing required field: title");
  if (!philosophy) throw new Error("Missing required field: philosophy");

  const id = data.id || slugify(title) || `proj-${Date.now()}`;
  const images = Array.isArray(data.images) ? data.images : [];

  const created = await api.cms.projects.create({
    id,
    title,
    subtitle: data.subtitle || null,
    philosophy,
    category: data.category || "Residential",
    location: data.location || null,
    scale: data.scale || null,
    completion: data.completion || null,
    materials: data.materials || null,
    mainImage: data.mainImage || (images[0] ? (typeof images[0] === "string" ? images[0] : images[0].url) : null),
    images,
    splineUrl: data.splineUrl || null,
    modelUrl: data.modelUrl || null,
    modelPosterUrl: data.modelPosterUrl || null,
    offset: Boolean(data.offset),
  });

  return { success: true, id: created.id };
}

export async function updateProject(id: string, data: Partial<ProjectData>): Promise<{ success: boolean; id: string }> {
  const updatePayload: any = {};

  if (data.title !== undefined) updatePayload.title = data.title;
  if (data.subtitle !== undefined) updatePayload.subtitle = data.subtitle;
  if (data.philosophy !== undefined || data.description !== undefined) {
    updatePayload.philosophy = data.philosophy || data.description;
  }
  if (data.category !== undefined) updatePayload.category = data.category;
  if (data.location !== undefined) updatePayload.location = data.location;
  if (data.scale !== undefined) updatePayload.scale = data.scale;
  if (data.completion !== undefined) updatePayload.completion = data.completion;
  if (data.materials !== undefined) updatePayload.materials = data.materials;
  if (data.mainImage !== undefined) updatePayload.mainImage = data.mainImage;
  if (data.images !== undefined) updatePayload.images = data.images;
  if (data.splineUrl !== undefined) updatePayload.splineUrl = data.splineUrl;
  if (data.modelUrl !== undefined) updatePayload.modelUrl = data.modelUrl;
  if (data.modelPosterUrl !== undefined) updatePayload.modelPosterUrl = data.modelPosterUrl;
  if (data.offset !== undefined) updatePayload.offset = data.offset;

  const updated = await api.cms.projects.update({
    id,
    data: updatePayload,
  });

  return { success: true, id: updated.id };
}

export async function deleteProject(id: string): Promise<{ success: boolean }> {
  return await api.cms.projects.delete({ id });
}

export async function recordImageFingerprint(_name: string, _url: string): Promise<void> {
  // Maintained for backward compatibility; unneeded with R2 content hashing
}
