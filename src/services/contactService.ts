import { api } from "../lib/api";

export interface ContactData {
  id?: string;
  name: string;
  email: string;
  project?: string;
  message: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type ContactRecord = ContactData & { id: string };

export async function submitContactForm(data: {
  name: string;
  email: string;
  project?: string;
  message: string;
}): Promise<{ success: boolean; id: string }> {
  const name = (data.name || "").trim();
  const email = (data.email || "").trim();
  const message = (data.message || "").trim();
  const project = (data.project || "Residential").trim();

  if (!name || !email || !message) {
    throw new Error("Missing required fields: name, email, and message are required");
  }

  const id = `inq-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

  const created = await api.cms.contacts.create({
    id,
    name,
    email,
    project,
    message,
    status: "Pending",
  });

  return { success: true, id: created.id };
}

export async function fetchContacts(): Promise<ContactRecord[]> {
  try {
    const res = await api.cms.contacts.list({
      orderBy: [{ field: "createdAt", direction: "desc" }],
    });

    return (res?.items || []).map((c) => ({
      ...c,
      status: c.status || "Pending",
      project: c.project || "Architectural Inquiry",
    }));
  } catch (err: any) {
    console.error("[ContactService] Error fetching contacts:", err);
    throw new Error(err.message || "Failed to load inquiries");
  }
}

export async function updateContactStatus(id: string, status: string): Promise<{ success: boolean }> {
  try {
    await api.cms.contacts.update({
      id,
      data: { status },
    });
    return { success: true };
  } catch (err: any) {
    console.error("[ContactService] Failed to update inquiry status:", err);
    throw new Error(err.message || "Failed to update inquiry status");
  }
}

export async function deleteContact(id: string): Promise<{ success: boolean }> {
  try {
    return await api.cms.contacts.delete({ id });
  } catch (err: any) {
    console.error("[ContactService] Failed to delete contact inquiry:", err);
    throw new Error(err.message || "Failed to delete inquiry");
  }
}
