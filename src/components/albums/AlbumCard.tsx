import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Lock, Image, Trash2 } from "lucide-react";
import { Album } from "@/context/AppContext";
import { useApp } from "@/context/AppContext";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface AlbumCardProps {
  album: Album;
  index?: number;
}

export function AlbumCard({ album, index = 0 }: AlbumCardProps) {
  const { deleteAlbum, getAlbumPhotos } = useApp();
  const photoCount = getAlbumPhotos(album.id).length;
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05, duration: 0.3 }}>
        <Link to={`/album/${album.id}`} className="group block">
          <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-card mb-3">
            {album.cover_url ? (
              <img src={album.cover_url} alt={album.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
            ) : (
              <div className="w-full h-full bg-secondary flex items-center justify-center"><Image className="w-10 h-10 text-muted-foreground" /></div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="absolute top-2.5 left-2.5 flex gap-1.5">
              {album.is_password_protected && (
                <span className="flex items-center gap-1 bg-card/80 backdrop-blur text-xs font-medium px-2 py-1 rounded-lg"><Lock className="w-3 h-3" /></span>
              )}
            </div>
            <div className="absolute top-2.5 right-2.5 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={e => { e.preventDefault(); e.stopPropagation(); setShowConfirm(true); }} className="w-8 h-8 rounded-lg bg-card/80 backdrop-blur flex items-center justify-center hover:bg-destructive hover:text-destructive-foreground transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div className="absolute bottom-2.5 right-2.5">
              <span className="flex items-center gap-1 bg-card/80 backdrop-blur text-xs font-medium px-2 py-1 rounded-lg"><Image className="w-3 h-3" />{photoCount}</span>
            </div>
          </div>
          <h3 className="font-display font-semibold text-sm">{album.name}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{new Date(album.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
        </Link>
      </motion.div>
      <ConfirmDialog
        open={showConfirm}
        onOpenChange={setShowConfirm}
        title="Are you sure?"
        description={`Do you want to delete album "${album.name}"? It will be moved to the Recycle Bin.`}
        onConfirm={() => { deleteAlbum(album.id); setShowConfirm(false); }}
        confirmLabel="Yes, delete"
      />
    </>
  );
}
