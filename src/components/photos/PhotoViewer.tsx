import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Heart, Download } from "lucide-react";
import { Photo } from "@/context/AppContext";
import { useApp } from "@/context/AppContext";

interface PhotoViewerProps {
  photos: Photo[];
  initialIndex: number;
  onClose: () => void;
}

export function PhotoViewer({ photos, initialIndex, onClose }: PhotoViewerProps) {
  const [index, setIndex] = useState(initialIndex);
  const { toggleFavorite } = useApp();
  const photo = photos[index];

  const goNext = useCallback(() => setIndex(i => (i + 1) % photos.length), [photos.length]);
  const goPrev = useCallback(() => setIndex(i => (i - 1 + photos.length) % photos.length), [photos.length]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, goNext, goPrev]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "hsl(var(--surface-overlay))" }}>
      <button onClick={onClose} className="absolute top-4 right-4 z-10 w-10 h-10 rounded-xl bg-card/80 backdrop-blur flex items-center justify-center hover:bg-card transition-colors"><X className="w-5 h-5" /></button>
      {photos.length > 1 && (
        <>
          <button onClick={goPrev} className="absolute left-4 z-10 w-10 h-10 rounded-xl bg-card/80 backdrop-blur flex items-center justify-center hover:bg-card transition-colors"><ChevronLeft className="w-5 h-5" /></button>
          <button onClick={goNext} className="absolute right-4 z-10 w-10 h-10 rounded-xl bg-card/80 backdrop-blur flex items-center justify-center hover:bg-card transition-colors"><ChevronRight className="w-5 h-5" /></button>
        </>
      )}
      <AnimatePresence mode="wait">
        <motion.img key={photo.id} src={photo.url} alt={photo.name} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.2 }} className="max-w-[90vw] max-h-[85vh] object-contain rounded-lg" />
      </AnimatePresence>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-card/80 backdrop-blur rounded-xl px-4 py-2.5">
        <span className="text-sm font-medium mr-2">{photo.name}</span>
        <button onClick={() => toggleFavorite(photo.id)} className="p-1.5 rounded-lg hover:bg-secondary transition-colors">
          <Heart className={`w-4 h-4 ${photo.is_favorite ? "fill-primary text-primary" : ""}`} />
        </button>
        <a href={photo.url} download={photo.name} className="p-1.5 rounded-lg hover:bg-secondary transition-colors"><Download className="w-4 h-4" /></a>
        <span className="text-xs text-muted-foreground">{index + 1} / {photos.length}</span>
      </div>
    </motion.div>
  );
}
