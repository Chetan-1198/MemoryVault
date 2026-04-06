import { useParams, Link } from "react-router-dom";
import { useState, useCallback } from "react";
import { ArrowLeft, Lock, QrCode, Play, Plus, Upload } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import { Slideshow } from "@/components/photos/Slideshow";
import { useApp } from "@/context/AppContext";
import { PhotoGrid } from "@/components/photos/PhotoGrid";
import { Button } from "@/components/ui/button";
import { QRCodeSVG } from "qrcode.react";

const AlbumDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { albums, photos, getAlbumPhotos, addPhotos, addPhotosToAlbum } = useApp();
  const [unlocked, setUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [showQR, setShowQR] = useState(false);
  const [showSlideshow, setShowSlideshow] = useState(false);
  const [showAddPhotos, setShowAddPhotos] = useState(false);
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const album = albums.find(a => a.id === id);

  const handleUploadToAlbum = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !album) return;
    setUploading(true);
    await addPhotos(Array.from(files).filter(f => f.type.startsWith("image/")), album.id);
    setUploading(false);
  }, [addPhotos, album]);

  if (!album) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Album not found</p>
        <Link to="/albums" className="text-primary text-sm mt-2 inline-block">← Back to albums</Link>
      </div>
    );
  }

  const albumPhotos = getAlbumPhotos(album.id);
  const needsPassword = album.is_password_protected && !unlocked;
  const availablePhotos = photos.filter(p => p.album_id !== album.id);

  const handleUnlock = () => {
    if (passwordInput === album.password_hash) {
      setUnlocked(true);
      setError("");
    } else {
      setError("Incorrect password");
    }
  };

  const togglePhotoSelect = (photoId: string) => {
    setSelectedPhotoIds(prev => prev.includes(photoId) ? prev.filter(x => x !== photoId) : [...prev, photoId]);
  };

  const handleAddExistingPhotos = async () => {
    if (selectedPhotoIds.length === 0) return;
    await addPhotosToAlbum(album.id, selectedPhotoIds);
    setSelectedPhotoIds([]);
    setShowAddPhotos(false);
  };

  const shareUrl = `${window.location.origin}/shared/${album.share_code}`;

  if (needsPassword) {
    return (
      <div className="max-w-sm mx-auto text-center py-20">
        <div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center mx-auto mb-4"><Lock className="w-7 h-7 text-accent-foreground" /></div>
        <h2 className="text-xl font-display font-bold mb-2">{album.name}</h2>
        <p className="text-sm text-muted-foreground mb-6">This album is password protected</p>
        <input type="password" value={passwordInput} onChange={e => { setPasswordInput(e.target.value); setError(""); }} placeholder="Enter password" className="w-full h-10 px-4 rounded-xl bg-secondary text-foreground border-0 text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/30 mb-3" onKeyDown={e => e.key === "Enter" && handleUnlock()} />
        {error && <p className="text-xs text-destructive mb-3">{error}</p>}
        <Button className="w-full rounded-xl gradient-warm border-0 text-primary-foreground" onClick={handleUnlock}>Unlock Album</Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <Link to="/albums"><Button variant="ghost" size="icon" className="rounded-xl"><ArrowLeft className="w-5 h-5" /></Button></Link>
        <div className="flex-1">
          <h1 className="text-2xl font-display font-bold">{album.name}</h1>
          <p className="text-sm text-muted-foreground">{albumPhotos.length} photos</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <label className="cursor-pointer">
            <input type="file" accept="image/*" multiple className="hidden" onChange={handleUploadToAlbum} disabled={uploading} />
            <div className="inline-flex items-center gap-2 h-9 px-4 rounded-xl border text-sm font-medium hover:bg-accent transition-colors cursor-pointer">
              <Upload className="w-4 h-4" />{uploading ? "Uploading..." : "Upload"}
            </div>
          </label>
          <Button variant="outline" className="gap-2 rounded-xl" onClick={() => setShowAddPhotos(!showAddPhotos)}>
            <Plus className="w-4 h-4" />{showAddPhotos ? "Cancel" : "Add Photos"}
          </Button>
          {albumPhotos.length > 0 && (
            <Button variant="outline" className="gap-2 rounded-xl" onClick={() => setShowSlideshow(true)}>
              <Play className="w-4 h-4" />Slideshow
            </Button>
          )}
          <Button variant="outline" className="gap-2 rounded-xl" onClick={() => setShowQR(!showQR)}>
            <QrCode className="w-4 h-4" />{showQR ? "Hide QR" : "Share"}
          </Button>
        </div>
      </div>

      {showQR && (
        <div className="bg-card rounded-2xl shadow-card p-6 mb-6 flex flex-col sm:flex-row items-center gap-6">
          <div className="bg-background p-4 rounded-xl"><QRCodeSVG value={shareUrl} size={160} level="H" /></div>
          <div className="text-center sm:text-left">
            <h3 className="font-display font-semibold mb-1">Share this album</h3>
            <p className="text-sm text-muted-foreground mb-3">Scan the QR code or share the link below</p>
            <div className="flex items-center gap-2">
              <input type="text" readOnly value={shareUrl} className="flex-1 h-9 px-3 rounded-lg bg-secondary text-foreground text-xs font-mono" />
              <Button size="sm" variant="outline" className="rounded-lg" onClick={() => navigator.clipboard.writeText(shareUrl)}>Copy</Button>
            </div>
          </div>
        </div>
      )}

      {showAddPhotos && (
        <div className="bg-card rounded-2xl shadow-card p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-sm">Select photos to add ({selectedPhotoIds.length} selected)</h3>
            <Button size="sm" className="rounded-xl gradient-warm border-0 text-primary-foreground hover:opacity-90" onClick={handleAddExistingPhotos} disabled={selectedPhotoIds.length === 0}>
              Add {selectedPhotoIds.length} Photos
            </Button>
          </div>
          {availablePhotos.length > 0 ? (
            <PhotoGrid photos={availablePhotos} selectable selectedIds={selectedPhotoIds} onSelect={togglePhotoSelect} />
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">No available photos to add. Upload new photos first.</p>
          )}
        </div>
      )}

      <PhotoGrid photos={albumPhotos} />

      <AnimatePresence>
        {showSlideshow && <Slideshow photos={albumPhotos} onClose={() => setShowSlideshow(false)} />}
      </AnimatePresence>
    </div>
  );
};

export default AlbumDetailPage;
