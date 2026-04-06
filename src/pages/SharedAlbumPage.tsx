import { useParams, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { Lock, QrCode, Image } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { PhotoGrid } from "@/components/photos/PhotoGrid";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

interface SharedPhoto {
  id: string;
  url: string;
  name: string;
  storage_path: string;
  album_id: string;
  tags: string[];
  is_favorite: boolean;
  is_deleted: boolean;
  created_at: string;
  size_bytes: number;
  user_id: string;
}

interface SharedAlbum {
  id: string;
  name: string;
  cover_url: string | null;
  is_password_protected: boolean;
  password_hash: string | null;
  share_code: string;
  created_at: string;
}

const SharedAlbumPage = () => {
  const { code } = useParams<{ code: string }>();
  const { user, loading: authLoading } = useAuth();
  const [album, setAlbum] = useState<SharedAlbum | null>(null);
  const [photos, setPhotos] = useState<SharedPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!code || authLoading || !user) return;
    const fetchAlbum = async () => {
      setLoading(true);
      const { data: albumData } = await supabase
        .from("albums")
        .select("*")
        .eq("share_code", code)
        .eq("is_deleted", false)
        .maybeSingle();

      if (!albumData) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setAlbum(albumData as SharedAlbum);

      if (!albumData.is_password_protected) {
        setUnlocked(true);
        const { data: photosData } = await supabase
          .from("photos")
          .select("*")
          .eq("album_id", albumData.id)
          .eq("is_deleted", false)
          .order("created_at", { ascending: false });
        setPhotos((photosData || []) as SharedPhoto[]);
      }
      setLoading(false);
    };
    fetchAlbum();
  }, [code, user, authLoading]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center p-8">
          <QrCode className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-display font-bold mb-2">Album Not Found</h1>
          <p className="text-sm text-muted-foreground">This shared link is invalid or the album has been deleted.</p>
        </motion.div>
      </div>
    );
  }

  const handleUnlock = async () => {
    if (!album) return;
    if (passwordInput === album.password_hash) {
      setUnlocked(true);
      setError("");
      const { data: photosData } = await supabase
        .from("photos")
        .select("*")
        .eq("album_id", album.id)
        .eq("is_deleted", false)
        .order("created_at", { ascending: false });
      setPhotos((photosData || []) as SharedPhoto[]);
    } else {
      setError("Incorrect password");
    }
  };

  if (album && album.is_password_protected && !unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm text-center">
          <div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center mx-auto mb-4">
            <Lock className="w-7 h-7 text-accent-foreground" />
          </div>
          <h2 className="text-xl font-display font-bold mb-2">{album.name}</h2>
          <p className="text-sm text-muted-foreground mb-6">This album is password protected</p>
          <input
            type="password"
            value={passwordInput}
            onChange={e => { setPasswordInput(e.target.value); setError(""); }}
            placeholder="Enter password"
            className="w-full h-10 px-4 rounded-xl bg-secondary border-0 text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/30 mb-3"
            onKeyDown={e => e.key === "Enter" && handleUnlock()}
          />
          {error && <p className="text-xs text-destructive mb-3">{error}</p>}
          <Button className="w-full rounded-xl gradient-warm border-0 text-primary-foreground" onClick={handleUnlock}>
            Unlock Album
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/80 backdrop-blur-xl">
        <div className="container flex items-center h-16 gap-3">
          <div className="w-9 h-9 rounded-xl gradient-warm flex items-center justify-center">
            <QrCode className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg">{album?.name}</h1>
            <p className="text-xs text-muted-foreground">{photos.length} photos · Shared album</p>
          </div>
        </div>
      </header>
      <main className="container py-6 max-w-7xl">
        {photos.length > 0 ? (
          <PhotoGrid photos={photos} />
        ) : (
          <div className="text-center py-20 text-muted-foreground">
            <Image className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="font-medium">No photos in this album</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default SharedAlbumPage;
