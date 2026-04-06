import { useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Plus, FolderPlus, Lock, Upload } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { AlbumCard } from "@/components/albums/AlbumCard";
import { Button } from "@/components/ui/button";
import { PhotoGrid } from "@/components/photos/PhotoGrid";

const AlbumsPage = () => {
  const { albums, photos, createAlbum, addPhotos, searchQuery } = useApp();
  const [creating, setCreating] = useState(false);
  const [albumName, setAlbumName] = useState("");
  const [albumPassword, setAlbumPassword] = useState("");
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([]);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadPreviews, setUploadPreviews] = useState<string[]>([]);

  const filtered = albums.filter(a => {
    if (!searchQuery) return true;
    return a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
  });

  const handleUploadFiles = useCallback((files: FileList | File[]) => {
    const arr = Array.from(files).filter(f => f.type.startsWith("image/"));
    setUploadFiles(prev => [...prev, ...arr]);
    arr.forEach(file => {
      const reader = new FileReader();
      reader.onload = e => setUploadPreviews(prev => [...prev, e.target?.result as string]);
      reader.readAsDataURL(file);
    });
  }, []);

  const handleCreate = async () => {
    if (!albumName.trim()) return;
    const album = await createAlbum(albumName, selectedPhotoIds, albumPassword || undefined);
    // Upload new files to this album
    if (album && uploadFiles.length > 0) {
      await addPhotos(uploadFiles, album.id);
    }
    setCreating(false);
    setAlbumName("");
    setAlbumPassword("");
    setSelectedPhotoIds([]);
    setUploadFiles([]);
    setUploadPreviews([]);
  };

  const togglePhotoSelect = (id: string) => {
    setSelectedPhotoIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  if (creating) {
    return (
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-display font-bold mb-6">Create New Album</h1>
        <div className="space-y-4 mb-6">
          <div>
            <label className="text-sm font-medium mb-1.5 block">Album Name</label>
            <input
              type="text"
              value={albumName}
              onChange={e => setAlbumName(e.target.value)}
              placeholder="My awesome album"
              className="w-full h-10 px-4 rounded-xl bg-secondary text-foreground border-0 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block flex items-center gap-2">
              <Lock className="w-3.5 h-3.5" /> Password (optional)
            </label>
            <input
              type="password"
              value={albumPassword}
              onChange={e => setAlbumPassword(e.target.value)}
              placeholder="Set album password"
              className="w-full h-10 px-4 rounded-xl bg-secondary text-foreground border-0 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        </div>

        {/* Upload new photos to album */}
        <div className="mb-6">
          <label className="text-sm font-medium mb-3 block flex items-center gap-2">
            <Upload className="w-3.5 h-3.5" /> Upload New Photos to Album
          </label>
          <div
            onClick={() => document.getElementById("album-file-input")?.click()}
            className="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all border-border hover:border-primary/50 hover:bg-accent/50"
          >
            <input id="album-file-input" type="file" accept="image/*" multiple className="hidden" onChange={e => e.target.files && handleUploadFiles(e.target.files)} />
            <Upload className="w-6 h-6 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Click to upload photos</p>
          </div>
          {uploadPreviews.length > 0 && (
            <div className="grid grid-cols-4 gap-2 mt-3">
              {uploadPreviews.map((src, i) => (
                <div key={i} className="relative aspect-square rounded-lg overflow-hidden">
                  <img src={src} alt="" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        <h3 className="text-sm font-medium mb-3">Or select existing photos ({selectedPhotoIds.length} selected)</h3>
        <PhotoGrid photos={photos} selectable selectedIds={selectedPhotoIds} onSelect={togglePhotoSelect} />
        <div className="flex gap-3 mt-6 sticky bottom-4">
          <Button variant="outline" className="rounded-xl" onClick={() => { setCreating(false); setUploadFiles([]); setUploadPreviews([]); }}>Cancel</Button>
          <Button className="rounded-xl gradient-warm border-0 text-primary-foreground hover:opacity-90" onClick={handleCreate} disabled={!albumName.trim()}>
            Create Album
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold">Albums</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{filtered.length} albums</p>
        </div>
        <Button className="gap-2 rounded-xl gradient-warm border-0 text-primary-foreground hover:opacity-90" onClick={() => setCreating(true)}>
          <Plus className="w-4 h-4" />
          New Album
        </Button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {filtered.map((album, i) => (
          <AlbumCard key={album.id} album={album} index={i} />
        ))}
      </div>
      {filtered.length === 0 && (
        <div className="text-center py-20 text-muted-foreground">
          <FolderPlus className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="font-medium">No albums yet</p>
          <p className="text-sm mt-1">Create your first album to organize memories</p>
        </div>
      )}
    </div>
  );
};

export default AlbumsPage;
