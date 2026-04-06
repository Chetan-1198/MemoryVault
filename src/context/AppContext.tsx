import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";

export interface Photo {
  id: string;
  url: string;
  name: string;
  storage_path: string;
  album_id?: string | null;
  tags: string[];
  is_favorite: boolean;
  is_deleted: boolean;
  deleted_at?: string | null;
  created_at: string;
  size_bytes: number;
  user_id: string;
}

export interface Album {
  id: string;
  name: string;
  cover_url?: string | null;
  tags: string[];
  is_password_protected: boolean;
  password_hash?: string | null;
  share_code?: string | null;
  is_deleted: boolean;
  deleted_at?: string | null;
  created_at: string;
  user_id: string;
}

interface AppState {
  photos: Photo[];
  albums: Album[];
  searchQuery: string;
  viewMode: "grid" | "list";
  darkMode: boolean;
  loading: boolean;
  setSearchQuery: (q: string) => void;
  setViewMode: (m: "grid" | "list") => void;
  toggleDarkMode: () => void;
  addPhotos: (files: File[], albumId?: string) => Promise<void>;
  deletePhoto: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  createAlbum: (name: string, photoIds: string[], password?: string) => Promise<Album | null>;
  deleteAlbum: (id: string) => Promise<void>;
  refreshData: () => Promise<void>;
  getAlbumPhotos: (albumId: string) => Photo[];
  addPhotosToAlbum: (albumId: string, photoIds: string[]) => Promise<void>;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [darkMode, setDarkMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshData = useCallback(async () => {
    if (!user) { setPhotos([]); setAlbums([]); setLoading(false); return; }
    setLoading(true);
    const [photosRes, albumsRes] = await Promise.all([
      supabase.from("photos").select("*").eq("user_id", user.id).eq("is_deleted", false).order("created_at", { ascending: false }),
      supabase.from("albums").select("*").eq("user_id", user.id).eq("is_deleted", false).order("created_at", { ascending: false }),
    ]);
    if (photosRes.data) setPhotos(photosRes.data as Photo[]);
    if (albumsRes.data) setAlbums(albumsRes.data as Album[]);
    setLoading(false);
  }, [user]);

  useEffect(() => { refreshData(); }, [refreshData]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode(prev => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  }, []);

  const addPhotos = useCallback(async (files: File[], albumId?: string) => {
    if (!user) return;
    for (const file of files) {
      const ext = file.name.split(".").pop() || "jpg";
      const storagePath = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("photos").upload(storagePath, file);
      if (uploadError) {
        toast({ title: "Upload failed", description: uploadError.message, variant: "destructive" });
        continue;
      }
      const { data: { publicUrl } } = supabase.storage.from("photos").getPublicUrl(storagePath);
      await supabase.from("photos").insert({
        user_id: user.id,
        name: file.name.replace(/\.[^.]+$/, ""),
        storage_path: storagePath,
        url: publicUrl,
        album_id: albumId || null,
        tags: [],
        is_favorite: false,
        size_bytes: file.size,
      });
    }
    await refreshData();
    toast({ title: "Upload complete", description: `${files.length} photo(s) uploaded` });
  }, [user, refreshData, toast]);

  const deletePhoto = useCallback(async (id: string) => {
    // Soft delete - move to trash
    await supabase.from("photos").update({ is_deleted: true, deleted_at: new Date().toISOString() }).eq("id", id);
    setPhotos(prev => prev.filter(p => p.id !== id));
    toast({ title: "Photo moved to trash", description: "You can restore it from the Recycle Bin" });
  }, [toast]);

  const toggleFavorite = useCallback(async (id: string) => {
    const photo = photos.find(p => p.id === id);
    if (photo) {
      const newVal = !photo.is_favorite;
      await supabase.from("photos").update({ is_favorite: newVal }).eq("id", id);
      setPhotos(prev => prev.map(p => p.id === id ? { ...p, is_favorite: newVal } : p));
    }
  }, [photos]);

  const createAlbum = useCallback(async (name: string, photoIds: string[], password?: string): Promise<Album | null> => {
    if (!user) return null;
    const shareCode = `${name.toLowerCase().replace(/\s+/g, "-")}-${Date.now().toString(36)}`;
    const coverPhoto = photos.find(p => photoIds.includes(p.id));
    const { data, error } = await supabase.from("albums").insert({
      user_id: user.id,
      name,
      cover_url: coverPhoto?.url || null,
      tags: [],
      is_password_protected: !!password,
      password_hash: password || null,
      share_code: shareCode,
    }).select().single();
    if (error || !data) {
      toast({ title: "Error", description: error?.message || "Failed to create album", variant: "destructive" });
      return null;
    }
    if (photoIds.length > 0) {
      await supabase.from("photos").update({ album_id: data.id }).in("id", photoIds);
    }
    await refreshData();
    toast({ title: "Album created", description: `"${name}" with ${photoIds.length} photos` });
    return data as Album;
  }, [user, photos, refreshData, toast]);

  const deleteAlbum = useCallback(async (id: string) => {
    // Soft delete - move to trash
    await supabase.from("albums").update({ is_deleted: true, deleted_at: new Date().toISOString() }).eq("id", id);
    setAlbums(prev => prev.filter(a => a.id !== id));
    toast({ title: "Album moved to trash", description: "You can restore it from the Recycle Bin" });
  }, [toast]);

  const getAlbumPhotos = useCallback((albumId: string) => {
    return photos.filter(p => p.album_id === albumId);
  }, [photos]);

  const addPhotosToAlbum = useCallback(async (albumId: string, photoIds: string[]) => {
    if (photoIds.length === 0) return;
    await supabase.from("photos").update({ album_id: albumId }).in("id", photoIds);
    await refreshData();
    toast({ title: "Photos added", description: `${photoIds.length} photo(s) added to album` });
  }, [refreshData, toast]);

  return (
    <AppContext.Provider value={{
      photos, albums, searchQuery, viewMode, darkMode, loading,
      setSearchQuery, setViewMode, toggleDarkMode,
      addPhotos, deletePhoto, toggleFavorite, createAlbum, deleteAlbum,
      refreshData, getAlbumPhotos, addPhotosToAlbum,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
