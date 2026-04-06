import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Play, Pause } from "lucide-react";
import { Photo } from "@/context/AppContext";

interface SlideshowProps {
  photos: Photo[];
  initialIndex?: number;
  onClose: () => void;
}

export function Slideshow({ photos, initialIndex = 0, onClose }: SlideshowProps) {
  const [index, setIndex] = useState(initialIndex);
  const [playing, setPlaying] = useState(true);
  const [direction, setDirection] = useState(1);
  const photo = photos[index];

  const goNext = useCallback(() => {
    setDirection(1);
    setIndex(i => (i + 1) % photos.length);
  }, [photos.length]);

  const goPrev = useCallback(() => {
    setDirection(-1);
    setIndex(i => (i - 1 + photos.length) % photos.length);
  }, [photos.length]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(goNext, 4000);
    return () => clearInterval(timer);
  }, [playing, goNext]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") { setPlaying(false); goNext(); }
      if (e.key === "ArrowLeft") { setPlaying(false); goPrev(); }
      if (e.key === " ") { e.preventDefault(); setPlaying(p => !p); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, goNext, goPrev]);

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? 300 : -300, opacity: 0, scale: 0.95 }),
    center: { x: 0, opacity: 1, scale: 1 },
    exit: (d: number) => ({ x: d > 0 ? -300 : 300, opacity: 0, scale: 0.95 }),
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black"
    >
      {/* Close */}
      <button onClick={onClose} className="absolute top-4 right-4 z-10 w-10 h-10 rounded-xl bg-white/10 backdrop-blur flex items-center justify-center hover:bg-white/20 transition-colors text-white">
        <X className="w-5 h-5" />
      </button>

      {/* Navigation */}
      {photos.length > 1 && (
        <>
          <button onClick={() => { setPlaying(false); goPrev(); }} className="absolute left-4 z-10 w-10 h-10 rounded-xl bg-white/10 backdrop-blur flex items-center justify-center hover:bg-white/20 transition-colors text-white">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button onClick={() => { setPlaying(false); goNext(); }} className="absolute right-4 z-10 w-10 h-10 rounded-xl bg-white/10 backdrop-blur flex items-center justify-center hover:bg-white/20 transition-colors text-white">
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Image */}
      <AnimatePresence mode="wait" custom={direction}>
        <motion.img
          key={photo.id}
          src={photo.url}
          alt={photo.name}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.5, ease: "easeInOut" }}
          className="max-w-[90vw] max-h-[85vh] object-contain rounded-lg"
        />
      </AnimatePresence>

      {/* Controls */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-white/10 backdrop-blur-xl rounded-2xl px-5 py-3 text-white">
        <button onClick={() => setPlaying(p => !p)} className="p-1.5 rounded-lg hover:bg-white/10 transition-colors">
          {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
        </button>
        <span className="text-sm font-medium">{photo.name}</span>
        <span className="text-xs text-white/60">{index + 1} / {photos.length}</span>

        {/* Progress dots */}
        <div className="flex gap-1 ml-2">
          {photos.length <= 20 && photos.map((_, i) => (
            <button
              key={i}
              onClick={() => { setIndex(i); setPlaying(false); }}
              className={`w-1.5 h-1.5 rounded-full transition-all ${i === index ? "bg-white w-4" : "bg-white/40"}`}
            />
          ))}
        </div>
      </div>

      {/* Progress bar */}
      {playing && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10">
          <motion.div
            key={index}
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 4, ease: "linear" }}
            className="h-full bg-white/50"
          />
        </div>
      )}
    </motion.div>
  );
}
