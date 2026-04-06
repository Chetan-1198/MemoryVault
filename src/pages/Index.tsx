import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Upload, FolderPlus, Image, Heart, QrCode, ArrowRight, Sparkles } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { PhotoGrid } from "@/components/photos/PhotoGrid";
import { AlbumCard } from "@/components/albums/AlbumCard";
import { Button } from "@/components/ui/button";

const Index = () => {
  const { photos, albums, loading } = useApp();
  const recentPhotos = photos.slice(0, 8);
  const favoritePhotos = photos.filter(p => p.is_favorite).slice(0, 4);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="relative rounded-3xl overflow-hidden gradient-warm-subtle p-8 sm:p-12">
        <div className="relative z-10 max-w-lg">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-5 h-5 text-accent-foreground" />
            <span className="text-sm font-medium text-accent-foreground">Your Digital Memory Vault</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight mb-3">Preserve Every<br />Precious Moment</h1>
          <p className="text-muted-foreground text-sm sm:text-base mb-6 max-w-md">Upload, organize, and share your photos securely. Create password-protected albums and share them instantly with QR codes.</p>
          <div className="flex gap-3">
            <Link to="/upload"><Button className="gap-2 rounded-xl gradient-warm border-0 text-primary-foreground hover:opacity-90"><Upload className="w-4 h-4" />Upload Photos</Button></Link>
            <Link to="/albums"><Button variant="outline" className="gap-2 rounded-xl"><FolderPlus className="w-4 h-4" />New Album</Button></Link>
          </div>
        </div>
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-primary/10 blur-2xl" />
        <div className="absolute -right-5 bottom-0 w-32 h-32 rounded-full bg-primary/5 blur-xl" />
      </motion.section>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: Image, label: "Total Photos", value: photos.length },
          { icon: FolderPlus, label: "Albums", value: albums.length },
          { icon: Heart, label: "Favorites", value: photos.filter(p => p.is_favorite).length },
          { icon: QrCode, label: "Shared Albums", value: albums.filter(a => a.share_code).length },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.05 }} className="bg-card rounded-2xl p-4 shadow-card">
            <stat.icon className="w-5 h-5 text-primary mb-2" />
            <p className="text-2xl font-display font-bold">{stat.value}</p>
            <p className="text-xs text-muted-foreground">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      {recentPhotos.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-display font-semibold">Recent Photos</h2>
            <Link to="/photos" className="flex items-center gap-1 text-sm text-primary font-medium hover:underline">View all <ArrowRight className="w-3.5 h-3.5" /></Link>
          </div>
          <PhotoGrid photos={recentPhotos} />
        </section>
      )}

      {albums.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-display font-semibold">Your Albums</h2>
            <Link to="/albums" className="flex items-center gap-1 text-sm text-primary font-medium hover:underline">View all <ArrowRight className="w-3.5 h-3.5" /></Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {albums.slice(0, 4).map((album, i) => <AlbumCard key={album.id} album={album} index={i} />)}
          </div>
        </section>
      )}

      {favoritePhotos.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-display font-semibold">❤️ Favorites</h2>
            <Link to="/favorites" className="flex items-center gap-1 text-sm text-primary font-medium hover:underline">View all <ArrowRight className="w-3.5 h-3.5" /></Link>
          </div>
          <PhotoGrid photos={favoritePhotos} />
        </section>
      )}
    </div>
  );
};

export default Index;
