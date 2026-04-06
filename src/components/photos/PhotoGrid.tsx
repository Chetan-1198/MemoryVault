import { useState } from "react";
import { motion } from "framer-motion";
import { Heart, Trash2, Eye } from "lucide-react";
import { useApp, Photo } from "@/context/AppContext";
import { PhotoViewer } from "./PhotoViewer";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface PhotoGridProps {
  photos: Photo[];
  selectable?: boolean;
  selectedIds?: string[];
  onSelect?: (id: string) => void;
}

export function PhotoGrid({ photos, selectable, selectedIds = [], onSelect }: PhotoGridProps) {
  const { toggleFavorite, deletePhoto } = useApp();
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  if (photos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mb-4">
          <Eye className="w-7 h-7" />
        </div>
        <p className="font-medium">No photos yet</p>
        <p className="text-sm mt-1">Upload some memories to get started</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
        {photos.map((photo, index) => {
          const isSelected = selectedIds.includes(photo.id);
          return (
            <motion.div
              key={photo.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.02, duration: 0.3 }}
              className="group relative aspect-square rounded-xl overflow-hidden cursor-pointer shadow-card"
              onClick={() => selectable ? onSelect?.(photo.id) : setViewerIndex(index)}
            >
              <img src={photo.url} alt={photo.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
              {selectable && (
                <div className={`absolute top-2 left-2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${isSelected ? "bg-primary border-primary" : "border-primary-foreground/70 bg-foreground/20"}`}>
                  {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-primary-foreground" />}
                </div>
              )}
              {!selectable && (
                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={e => { e.stopPropagation(); toggleFavorite(photo.id); }} className="w-8 h-8 rounded-lg bg-card/80 backdrop-blur flex items-center justify-center hover:bg-card transition-colors">
                    <Heart className={`w-4 h-4 ${photo.is_favorite ? "fill-primary text-primary" : "text-foreground"}`} />
                  </button>
                  <button onClick={e => { e.stopPropagation(); setDeleteTarget({ id: photo.id, name: photo.name }); }} className="w-8 h-8 rounded-lg bg-card/80 backdrop-blur flex items-center justify-center hover:bg-destructive hover:text-destructive-foreground transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
              <div className="absolute bottom-0 left-0 right-0 p-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <p className="text-xs font-medium text-primary-foreground truncate">{photo.name}</p>
                {photo.tags && photo.tags.length > 0 && (
                  <div className="flex gap-1 mt-1">
                    {photo.tags.slice(0, 2).map(tag => (
                      <span key={tag} className="text-[10px] bg-primary-foreground/20 text-primary-foreground px-1.5 py-0.5 rounded-full">#{tag}</span>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
      {viewerIndex !== null && <PhotoViewer photos={photos} initialIndex={viewerIndex} onClose={() => setViewerIndex(null)} />}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Are you sure?"
        description={`Do you want to delete "${deleteTarget?.name}"? It will be moved to the Recycle Bin.`}
        onConfirm={() => { if (deleteTarget) { deletePhoto(deleteTarget.id); setDeleteTarget(null); } }}
        confirmLabel="Yes, delete"
      />
    </>
  );
}
