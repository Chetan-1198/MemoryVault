import { useApp } from "@/context/AppContext";
import { PhotoGrid } from "@/components/photos/PhotoGrid";
import { Heart } from "lucide-react";

const FavoritesPage = () => {
  const { photos } = useApp();
  const favorites = photos.filter(p => p.is_favorite);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold">Favorites</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{favorites.length} photos</p>
      </div>
      {favorites.length > 0 ? (
        <PhotoGrid photos={favorites} />
      ) : (
        <div className="text-center py-20 text-muted-foreground">
          <Heart className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="font-medium">No favorites yet</p>
          <p className="text-sm mt-1">Heart photos to see them here</p>
        </div>
      )}
    </div>
  );
};

export default FavoritesPage;
