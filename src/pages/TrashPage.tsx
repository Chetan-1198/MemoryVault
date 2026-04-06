import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Trash2, RotateCcw, AlertTriangle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { useApp, Photo, Album } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/hooks/use-toast";

const TrashPage = () => {
  const { user } = useAuth();
  const { refreshData } = useApp();
  const { toast } = useToast();
  const [deletedPhotos, setDeletedPhotos] = useState<Photo[]>([]);
  const [deletedAlbums, setDeletedAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmAction, setConfirmAction] = useState<{ type: string; id: string; name: string } | null>(null);

  const loadTrash = async () => {
    if (!user) return;
    setLoading(true);
    const [pRes, aRes] = await Promise.all([
      supabase.from("photos").select("*").eq("user_id", user.id).eq("is_deleted", true).order("deleted_at", { ascending: false }),
      supabase.from("albums").select("*").eq("user_id", user.id).eq("is_deleted", true).order("deleted_at", { ascending: false }),
    ]);
    if (pRes.data) setDeletedPhotos(pRes.data as Photo[]);
    if (aRes.data) setDeletedAlbums(aRes.data as Album[]);
    setLoading(false);
  };

  useEffect(() => { loadTrash(); }, [user]);

  const restorePhoto = async (id: string) => {
    await supabase.from("photos").update({ is_deleted: false, deleted_at: null }).eq("id", id);
    setDeletedPhotos(prev => prev.filter(p => p.id !== id));
    await refreshData();
    toast({ title: "Photo restored" });
  };

  const restoreAlbum = async (id: string) => {
    await supabase.from("albums").update({ is_deleted: false, deleted_at: null }).eq("id", id);
    setDeletedAlbums(prev => prev.filter(a => a.id !== id));
    await refreshData();
    toast({ title: "Album restored" });
  };

  const permanentDeletePhoto = async (id: string) => {
    const photo = deletedPhotos.find(p => p.id === id);
    if (photo) {
      await supabase.storage.from("photos").remove([photo.storage_path]);
      await supabase.from("photos").delete().eq("id", id);
      setDeletedPhotos(prev => prev.filter(p => p.id !== id));
      toast({ title: "Photo permanently deleted" });
    }
  };

  const permanentDeleteAlbum = async (id: string) => {
    await supabase.from("photos").update({ album_id: null }).eq("album_id", id);
    await supabase.from("albums").delete().eq("id", id);
    setDeletedAlbums(prev => prev.filter(a => a.id !== id));
    toast({ title: "Album permanently deleted" });
  };

  const emptyTrash = async () => {
    for (const p of deletedPhotos) {
      await supabase.storage.from("photos").remove([p.storage_path]);
      await supabase.from("photos").delete().eq("id", p.id);
    }
    for (const a of deletedAlbums) {
      await supabase.from("photos").update({ album_id: null }).eq("album_id", a.id);
      await supabase.from("albums").delete().eq("id", a.id);
    }
    setDeletedPhotos([]);
    setDeletedAlbums([]);
    toast({ title: "Trash emptied" });
  };

  const handleConfirm = () => {
    if (!confirmAction) return;
    if (confirmAction.type === "delete_photo") permanentDeletePhoto(confirmAction.id);
    else if (confirmAction.type === "delete_album") permanentDeleteAlbum(confirmAction.id);
    else if (confirmAction.type === "empty_trash") emptyTrash();
    setConfirmAction(null);
  };

  const totalItems = deletedPhotos.length + deletedAlbums.length;

  if (loading) return <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold">Recycle Bin</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{totalItems} items</p>
        </div>
        {totalItems > 0 && (
          <Button variant="destructive" className="gap-2 rounded-xl" onClick={() => setConfirmAction({ type: "empty_trash", id: "", name: "" })}>
            <Trash2 className="w-4 h-4" />Empty Trash
          </Button>
        )}
      </div>

      {totalItems === 0 && (
        <div className="text-center py-20 text-muted-foreground">
          <Trash2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="font-medium">Trash is empty</p>
          <p className="text-sm mt-1">Deleted photos and albums will appear here</p>
        </div>
      )}

      {deletedPhotos.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-display font-semibold mb-4">Deleted Photos ({deletedPhotos.length})</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {deletedPhotos.map((photo, i) => (
              <motion.div key={photo.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.02 }} className="group relative aspect-square rounded-xl overflow-hidden shadow-card">
                <img src={photo.url} alt={photo.name} className="w-full h-full object-cover opacity-60" loading="lazy" />
                <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity bg-foreground/30">
                  <button onClick={() => restorePhoto(photo.id)} className="w-9 h-9 rounded-lg bg-card/90 backdrop-blur flex items-center justify-center hover:bg-primary hover:text-primary-foreground transition-colors" title="Restore">
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button onClick={() => setConfirmAction({ type: "delete_photo", id: photo.id, name: photo.name })} className="w-9 h-9 rounded-lg bg-card/90 backdrop-blur flex items-center justify-center hover:bg-destructive hover:text-destructive-foreground transition-colors" title="Delete permanently">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-foreground/50 to-transparent">
                  <p className="text-xs text-primary-foreground truncate">{photo.name}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {deletedAlbums.length > 0 && (
        <div>
          <h2 className="text-lg font-display font-semibold mb-4">Deleted Albums ({deletedAlbums.length})</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {deletedAlbums.map((album, i) => (
              <motion.div key={album.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="group">
                <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-card mb-3 opacity-60">
                  {album.cover_url ? (
                    <img src={album.cover_url} alt={album.name} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-full bg-secondary flex items-center justify-center"><Trash2 className="w-10 h-10 text-muted-foreground" /></div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity bg-foreground/30">
                    <button onClick={() => restoreAlbum(album.id)} className="w-9 h-9 rounded-lg bg-card/90 backdrop-blur flex items-center justify-center hover:bg-primary hover:text-primary-foreground transition-colors" title="Restore">
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button onClick={() => setConfirmAction({ type: "delete_album", id: album.id, name: album.name })} className="w-9 h-9 rounded-lg bg-card/90 backdrop-blur flex items-center justify-center hover:bg-destructive hover:text-destructive-foreground transition-colors" title="Delete permanently">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <h3 className="font-display font-semibold text-sm line-through text-muted-foreground">{album.name}</h3>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmAction}
        onOpenChange={(open) => !open && setConfirmAction(null)}
        title={confirmAction?.type === "empty_trash" ? "Empty Trash?" : "Are you sure?"}
        description={
          confirmAction?.type === "empty_trash"
            ? "This will permanently delete all items in the trash. This action cannot be undone."
            : `This will permanently delete "${confirmAction?.name}". This action cannot be undone.`
        }
        onConfirm={handleConfirm}
        confirmLabel="Yes, delete permanently"
      />
    </div>
  );
};

export default TrashPage;
