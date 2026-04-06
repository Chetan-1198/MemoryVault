import { useApp } from "@/context/AppContext";
import { PhotoGrid } from "@/components/photos/PhotoGrid";
import { Image, Grid3X3, List } from "lucide-react";
import { Button } from "@/components/ui/button";

const PhotosPage = () => {
  const { photos, searchQuery, viewMode, setViewMode } = useApp();

  const filtered = photos.filter(p => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.tags.some(t => t.toLowerCase().includes(q));
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold">All Photos</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{filtered.length} photos</p>
        </div>
        <div className="flex items-center gap-1 bg-secondary rounded-xl p-1">
          <Button
            variant={viewMode === "grid" ? "default" : "ghost"}
            size="icon"
            className="rounded-lg h-8 w-8"
            onClick={() => setViewMode("grid")}
          >
            <Grid3X3 className="w-4 h-4" />
          </Button>
          <Button
            variant={viewMode === "list" ? "default" : "ghost"}
            size="icon"
            className="rounded-lg h-8 w-8"
            onClick={() => setViewMode("list")}
          >
            <List className="w-4 h-4" />
          </Button>
        </div>
      </div>
      <PhotoGrid photos={filtered} />
    </div>
  );
};

export default PhotosPage;
