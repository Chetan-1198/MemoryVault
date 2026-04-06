import { supabase } from "@/lib/supabase";

export async function isAdmin(): Promise<boolean> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin")
    .maybeSingle();
  return !!data;
}

async function adminFetch(action: string, params?: Record<string, string>, body?: any) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const url = new URL(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin`);
  url.searchParams.set("action", action);
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  }

  const resp = await fetch(url.toString(), {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  if (!resp.ok) {
    const err = await resp.json();
    throw new Error(err.error || "Admin request failed");
  }
  return resp.json();
}

export const adminApi = {
  getStats: () => adminFetch("get_stats"),
  listUsers: (page = 1) => adminFetch("list_users", { page: String(page) }),
  listPhotos: (page = 1) => adminFetch("list_photos", { page: String(page) }),
  listAlbums: () => adminFetch("list_albums"),
  listActivity: (page = 1) => adminFetch("list_activity", { page: String(page) }),
  deleteUser: (user_id: string) => adminFetch("delete_user", undefined, { user_id }),
  banUser: (user_id: string, ban: boolean) => adminFetch("ban_user", undefined, { user_id, ban }),
  deletePhoto: (photo_id: string) => adminFetch("delete_photo", undefined, { photo_id }),
  deleteAlbum: (album_id: string) => adminFetch("delete_album", undefined, { album_id }),
};
