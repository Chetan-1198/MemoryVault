import { motion } from "framer-motion";
import { Image, FolderOpen, Heart, HardDrive, Upload, Clock, QrCode } from "lucide-react";
import { useApp } from "@/context/AppContext";

const DashboardPage = () => {
  const { photos, albums } = useApp();
  const totalSize = photos.reduce((acc, p) => acc + p.size_bytes, 0);
  const favorites = photos.filter(p => p.is_favorite);
  const sharedAlbums = albums.filter(a => a.share_code);

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  const stats = [
    { icon: Image, label: "Total Photos", value: photos.length, color: "text-primary" },
    { icon: FolderOpen, label: "Albums", value: albums.length, color: "text-accent-foreground" },
    { icon: Heart, label: "Favorites", value: favorites.length, color: "text-destructive" },
    { icon: HardDrive, label: "Storage Used", value: formatSize(totalSize), color: "text-muted-foreground" },
    { icon: QrCode, label: "Shared Albums", value: sharedAlbums.length, color: "text-primary" },
    { icon: Upload, label: "This Month", value: photos.filter(p => {
      const now = new Date();
      const d = new Date(p.created_at);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length, color: "text-accent-foreground" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-display font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Your MemoryVault overview</p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {stats.map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-card rounded-2xl p-5 shadow-card">
            <stat.icon className={`w-5 h-5 ${stat.color} mb-3`} />
            <p className="text-2xl font-display font-bold">{stat.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
          </motion.div>
        ))}
      </div>
      <div className="bg-card rounded-2xl shadow-card p-5">
        <div className="flex items-center gap-2 mb-4"><Clock className="w-4 h-4 text-muted-foreground" /><h3 className="font-display font-semibold text-sm">Recent Uploads</h3></div>
        <div className="space-y-3">
          {photos.slice(0, 5).map(photo => (
            <div key={photo.id} className="flex items-center gap-3">
              <img src={photo.url} alt={photo.name} className="w-10 h-10 rounded-lg object-cover" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{photo.name}</p>
                <p className="text-xs text-muted-foreground">{new Date(photo.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
              </div>
              <span className="text-xs text-muted-foreground">{formatSize(photo.size_bytes)}</span>
            </div>
          ))}
          {photos.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No uploads yet</p>}
        </div>
      </div>
      <div className="bg-card rounded-2xl shadow-card p-5">
        <div className="flex items-center justify-between mb-3"><h3 className="font-display font-semibold text-sm">Storage</h3><span className="text-xs text-muted-foreground">{formatSize(totalSize)} / 5 GB</span></div>
        <div className="h-2.5 bg-secondary rounded-full overflow-hidden">
          <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min((totalSize / (5 * 1024 * 1024 * 1024)) * 100, 100)}%` }} transition={{ duration: 1, ease: "easeOut" }} className="h-full rounded-full gradient-warm" />
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
