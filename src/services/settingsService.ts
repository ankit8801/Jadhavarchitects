import { api } from "../lib/api";

const GLOBAL_SETTINGS_KEY = "global";

export async function getSettings(): Promise<Record<string, any>> {
  try {
    // 1. Try dedicated enriched endpoint first (includes signed URLs for B2 image keys)
    const res = await fetch("/api/portfolio/settings", {
      headers: { Accept: "application/json" },
      credentials: "include",
    });

    if (res.ok) {
      const data = await res.json();
      if (data && typeof data === "object") {
        return {
          ...data,
          // Map signed URL variants to primary field names if available
          aboutPortrait: data.aboutPortraitSignedUrl || data.aboutPortrait,
          aboutPhilosophy: data.aboutPhilosophySignedUrl || data.aboutPhilosophy,
          aboutResilience: data.aboutResilienceSignedUrl || data.aboutResilience,
          servicesModel: data.servicesModelSignedUrl || data.servicesModel,
          homeHero: data.homeHeroSignedUrl || data.homeHero,
          homeFeaturedImage: data.homeFeaturedImageSignedUrl || data.homeFeaturedImage,
          homeIntroImage: data.homeIntroImageSignedUrl || data.homeIntroImage,
        };
      }
    }
  } catch {
    // Fall back to CMS CRUD
  }

  try {
    const row = await api.cms.settings.get({ id: GLOBAL_SETTINGS_KEY });
    if (row && row.value && typeof row.value === "object") {
      return row.value as Record<string, any>;
    }
  } catch {
    // If not found in database, try list
    try {
      const listRes = await api.cms.settings.list({});
      const settingsMap: Record<string, any> = {};
      (listRes?.items || []).forEach((item) => {
        if (item.key === GLOBAL_SETTINGS_KEY && typeof item.value === "object") {
          Object.assign(settingsMap, item.value);
        } else {
          settingsMap[item.key] = item.value;
        }
      });
      return settingsMap;
    } catch {
      // Fallback
    }
  }

  // Sensible default settings matching live site
  return {
    aboutPortrait: "https://i.ibb.co/j94xwBvg/blob.jpg",
    servicesModel: "https://i.ibb.co/b5jgYXGD/blob.jpg",
    watermarkEnabled: true,
    watermarkText: "Jadhav Architects",
  };
}

export async function updateSetting(key: string, value: any): Promise<{ success: boolean }> {
  try {
    const current = await getSettings();
    const next = { ...current, [key]: value };

    // Try update first
    try {
      await api.cms.settings.update({
        id: GLOBAL_SETTINGS_KEY,
        data: { value: next },
      });
      return { success: true };
    } catch {
      // If global record does not exist yet, create it
      await api.cms.settings.create({
        key: GLOBAL_SETTINGS_KEY,
        value: next,
      });
      return { success: true };
    }
  } catch (err: any) {
    console.error("[SettingsService] Failed to update setting:", err);
    throw new Error(err.message || "Failed to update setting");
  }
}
