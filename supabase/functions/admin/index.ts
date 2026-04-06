import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, serviceKey);

    // Verify the caller is an admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header");

    const supabaseClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) throw new Error("Unauthorized");

    // Check admin role
    const { data: roleData } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .single();

    if (!roleData) throw new Error("Forbidden: Admin access required");

    const url = new URL(req.url);
    const action = url.searchParams.get("action");

    switch (action) {
      case "get_stats": {
        const [usersRes, photosRes, albumsRes, storageRes] = await Promise.all([
          supabaseAdmin.auth.admin.listUsers({ perPage: 1 }),
          supabaseAdmin.from("photos").select("id", { count: "exact", head: true }),
          supabaseAdmin.from("albums").select("id", { count: "exact", head: true }),
          supabaseAdmin.from("photos").select("size_bytes"),
        ]);

        const totalStorage = (storageRes.data || []).reduce((sum: number, p: any) => sum + (p.size_bytes || 0), 0);
        // Get total user count
        const allUsersRes = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
        const totalUsers = allUsersRes.data?.users?.length || 0;

        return new Response(JSON.stringify({
          totalUsers,
          totalPhotos: photosRes.count || 0,
          totalAlbums: albumsRes.count || 0,
          totalStorage,
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      case "list_users": {
        const page = parseInt(url.searchParams.get("page") || "1");
        const perPage = 20;
        const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
        if (error) throw error;

        // Get profiles and photo counts for each user
        const userIds = data.users.map(u => u.id);
        const [profilesRes, photoCounts, albumCounts] = await Promise.all([
          supabaseAdmin.from("profiles").select("*").in("user_id", userIds),
          supabaseAdmin.from("photos").select("user_id").in("user_id", userIds),
          supabaseAdmin.from("albums").select("user_id").in("user_id", userIds),
        ]);

        const users = data.users.map(u => {
          const profile = profilesRes.data?.find(p => p.user_id === u.id);
          const photoCount = photoCounts.data?.filter(p => p.user_id === u.id).length || 0;
          const albumCount = albumCounts.data?.filter(a => a.user_id === u.id).length || 0;
          return {
            id: u.id,
            email: u.email,
            display_name: profile?.display_name || u.email?.split("@")[0],
            avatar_url: profile?.avatar_url,
            bio: profile?.bio,
            created_at: u.created_at,
            last_sign_in_at: u.last_sign_in_at,
            photo_count: photoCount,
            album_count: albumCount,
            banned: u.banned_until ? true : false,
          };
        });

        return new Response(JSON.stringify({ users, total: data.users.length }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "list_photos": {
        const page = parseInt(url.searchParams.get("page") || "1");
        const perPage = 30;
        const offset = (page - 1) * perPage;
        const { data, count } = await supabaseAdmin
          .from("photos")
          .select("*, profiles!photos_user_id_fkey(display_name)", { count: "exact" })
          .order("created_at", { ascending: false })
          .range(offset, offset + perPage - 1);

        return new Response(JSON.stringify({ photos: data || [], total: count || 0 }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "list_albums": {
        const { data, count } = await supabaseAdmin
          .from("albums")
          .select("*, profiles!albums_user_id_fkey(display_name)", { count: "exact" })
          .order("created_at", { ascending: false });

        return new Response(JSON.stringify({ albums: data || [], total: count || 0 }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "list_activity": {
        const page = parseInt(url.searchParams.get("page") || "1");
        const perPage = 50;
        const offset = (page - 1) * perPage;
        const { data, count } = await supabaseAdmin
          .from("activity_logs")
          .select("*, profiles!activity_logs_user_id_fkey(display_name)", { count: "exact" })
          .order("created_at", { ascending: false })
          .range(offset, offset + perPage - 1);

        return new Response(JSON.stringify({ logs: data || [], total: count || 0 }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "delete_user": {
        const body = await req.json();
        const userId = body.user_id;
        if (!userId) throw new Error("user_id required");
        // Delete photos from storage first
        const { data: photos } = await supabaseAdmin.from("photos").select("storage_path").eq("user_id", userId);
        if (photos && photos.length > 0) {
          await supabaseAdmin.storage.from("photos").remove(photos.map(p => p.storage_path));
        }
        const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
        if (error) throw error;
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "ban_user": {
        const body = await req.json();
        const { user_id, ban } = body;
        if (!user_id) throw new Error("user_id required");
        const banUntil = ban ? "2099-12-31T23:59:59Z" : "epoch";
        const { error } = await supabaseAdmin.auth.admin.updateUserById(user_id, {
          ban_duration: ban ? "876000h" : "none",
        });
        if (error) throw error;
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "delete_photo": {
        const body = await req.json();
        const { photo_id } = body;
        if (!photo_id) throw new Error("photo_id required");
        const { data: photo } = await supabaseAdmin.from("photos").select("storage_path").eq("id", photo_id).single();
        if (photo) {
          await supabaseAdmin.storage.from("photos").remove([photo.storage_path]);
        }
        await supabaseAdmin.from("photos").delete().eq("id", photo_id);
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "delete_album": {
        const body = await req.json();
        const { album_id } = body;
        if (!album_id) throw new Error("album_id required");
        await supabaseAdmin.from("photos").update({ album_id: null }).eq("album_id", album_id);
        await supabaseAdmin.from("albums").delete().eq("id", album_id);
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }
  } catch (e) {
    const status = e.message?.includes("Forbidden") ? 403 : e.message?.includes("Unauthorized") ? 401 : 400;
    return new Response(JSON.stringify({ error: e.message }), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
