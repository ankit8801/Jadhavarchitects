import { authClient } from "../lib/api";

export async function loginAdmin(email: string, password: string): Promise<{ success: boolean; user: any }> {
  try {
    const res = await authClient.signIn.email({
      email,
      password,
    });

    if (res.error) {
      throw new Error(res.error.message || "Invalid email or password");
    }

    return {
      success: true,
      user: res.data?.user || { email, role: "admin" },
    };
  } catch (err: any) {
    console.error("[AuthService] Login error:", err);
    throw new Error(err.message || "Failed to authenticate administrator");
  }
}

export async function logoutAdmin(): Promise<{ success: boolean }> {
  try {
    await authClient.signOut();
    return { success: true };
  } catch (err: any) {
    console.error("[AuthService] Logout error:", err);
    throw new Error(err.message || "Failed to sign out");
  }
}

export async function getCurrentAdmin(): Promise<any | null> {
  try {
    const session = await authClient.getSession();
    return session?.data?.user || null;
  } catch {
    return null;
  }
}

/**
 * Compatibility subscriber that checks current session and invokes callback.
 */
export function subscribeToAuthChanges(callback: (user: any | null) => void): () => void {
  let isMounted = true;

  getCurrentAdmin().then((user) => {
    if (isMounted) callback(user);
  });

  return () => {
    isMounted = false;
  };
}
