import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Users, Image, FolderOpen, HardDrive, Shield, Activity, Trash2, Ban, Eye, ChevronLeft, ChevronRight } from "lucide-react";
import { adminApi, isAdmin } from "@/lib/admin";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

interface Stats { totalUsers: number; totalPhotos: number; totalAlbums: number; totalStorage: number; }
interface AdminUser { id: string; email: string; display_name: string; avatar_url?: string; created_at: string; last_sign_in_at?: string; photo_count: number; album_count: number; banned: boolean; }
interface AdminPhoto { id: string; name: string; url: string; user_id: string; created_at: string; size_bytes: number; profiles?: { display_name: string }; }
interface AdminAlbum { id: string; name: string; cover_url?: string; user_id: string; is_password_protected: boolean; created_at: string; profiles?: { display_name: string }; }
interface ActivityLog { id: string; user_id: string; action: string; details: any; created_at: string; profiles?: { display_name: string }; }

type Tab = "overview" | "users" | "photos" | "albums" | "activity";

const AdminDashboard = () => {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [photos, setPhotos] = useState<AdminPhoto[]>([]);
  const [albums, setAlbums] = useState<AdminAlbum[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    isAdmin().then(ok => {
      setAuthorized(ok);
      if (!ok) return;
      loadData();
    });
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [s, u, p, a, l] = await Promise.all([
        adminApi.getStats(),
        adminApi.listUsers(),
        adminApi.listPhotos(),
        adminApi.listAlbums(),
        adminApi.listActivity(),
      ]);
      setStats(s);
      setUsers(u.users);
      setPhotos(p.photos);
      setAlbums(a.albums);
      setLogs(l.logs);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
    setLoading(false);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Delete this user and all their data?")) return;
    try {
      await adminApi.deleteUser(userId);
      setUsers(prev => prev.filter(u => u.id !== userId));
      toast({ title: "User deleted" });
      loadData();
    } catch (err: any) { toast({ title: "Error", description: err.message, variant: "destructive" }); }
  };

  const handleBanUser = async (userId: string, ban: boolean) => {
    try {
      await adminApi.banUser(userId, ban);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, banned: ban } : u));
      toast({ title: ban ? "User blocked" : "User unblocked" });
    } catch (err: any) { toast({ title: "Error", description: err.message, variant: "destructive" }); }
  };

  const handleDeletePhoto = async (photoId: string) => {
    if (!confirm("Delete this photo?")) return;
    try {
      await adminApi.deletePhoto(photoId);
      setPhotos(prev => prev.filter(p => p.id !== photoId));
      toast({ title: "Photo deleted" });
    } catch (err: any) { toast({ title: "Error", description: err.message, variant: "destructive" }); }
  };

  const handleDeleteAlbum = async (albumId: string) => {
    if (!confirm("Delete this album?")) return;
    try {
      await adminApi.deleteAlbum(albumId);
      setAlbums(prev => prev.filter(a => a.id !== albumId));
      toast({ title: "Album deleted" });
    } catch (err: any) { toast({ title: "Error", description: err.message, variant: "destructive" }); }
  };

  if (authorized === null) return <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  if (authorized === false) return (
    <div className="text-center py-20">
      <Shield className="w-16 h-16 mx-auto mb-4 text-destructive opacity-50" />
      <h2 className="text-xl font-display font-bold mb-2">Access Denied</h2>
      <p className="text-sm text-muted-foreground">You need admin privileges to access this page.</p>
      <Button variant="outline" className="mt-4 rounded-xl" onClick={() => navigate("/")}>Go Home</Button>
    </div>
  );

  const TABS: { key: Tab; label: string; icon: any }[] = [
    { key: "overview", label: "Overview", icon: Activity },
    { key: "users", label: "Users", icon: Users },
    { key: "photos", label: "Photos", icon: Image },
    { key: "albums", label: "Albums", icon: FolderOpen },
    { key: "activity", label: "Activity", icon: Activity },
  ];

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
          <Shield className="w-5 h-5 text-destructive" />
        </div>
        <div>
          <h1 className="text-2xl font-display font-bold">Admin Dashboard</h1>
          <p className="text-sm text-muted-foreground">Manage users, content, and monitor activity</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-secondary rounded-xl p-1 mb-6 overflow-x-auto">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${tab === t.key ? "bg-card shadow-card text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
            <t.icon className="w-4 h-4" />{t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <>
          {/* Overview */}
          {tab === "overview" && stats && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { icon: Users, label: "Total Users", value: stats.totalUsers, color: "text-primary" },
                  { icon: Image, label: "Total Photos", value: stats.totalPhotos, color: "text-accent-foreground" },
                  { icon: FolderOpen, label: "Total Albums", value: stats.totalAlbums, color: "text-primary" },
                  { icon: HardDrive, label: "Storage Used", value: formatSize(stats.totalStorage), color: "text-muted-foreground" },
                ].map((s, i) => (
                  <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-card rounded-2xl p-5 shadow-card">
                    <s.icon className={`w-5 h-5 ${s.color} mb-3`} />
                    <p className="text-2xl font-display font-bold">{s.value}</p>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                  </motion.div>
                ))}
              </div>
              <div className="bg-card rounded-2xl shadow-card p-5">
                <h3 className="font-display font-semibold text-sm mb-4">Recent Activity</h3>
                <div className="space-y-3">
                  {logs.slice(0, 10).map(log => (
                    <div key={log.id} className="flex items-center gap-3 text-sm">
                      <div className={`w-2 h-2 rounded-full ${log.action === 'photo_upload' ? 'bg-primary' : log.action === 'album_created' ? 'bg-accent-foreground' : 'bg-muted-foreground'}`} />
                      <span className="font-medium">{log.profiles?.display_name || "Unknown"}</span>
                      <span className="text-muted-foreground">{log.action.replace(/_/g, " ")}</span>
                      {log.details?.name && <span className="text-muted-foreground truncate max-w-[200px]">"{log.details.name}"</span>}
                      <span className="text-xs text-muted-foreground ml-auto">{formatDate(log.created_at)}</span>
                    </div>
                  ))}
                  {logs.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No activity yet</p>}
                </div>
              </div>
            </div>
          )}

          {/* Users */}
          {tab === "users" && (
            <div className="bg-card rounded-2xl shadow-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-secondary/50">
                      <th className="text-left p-4 font-medium">User</th>
                      <th className="text-left p-4 font-medium">Photos</th>
                      <th className="text-left p-4 font-medium">Albums</th>
                      <th className="text-left p-4 font-medium">Joined</th>
                      <th className="text-left p-4 font-medium">Status</th>
                      <th className="text-right p-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(user => (
                      <tr key={user.id} className="border-b last:border-0 hover:bg-secondary/30">
                        <td className="p-4">
                          <div>
                            <p className="font-medium">{user.display_name}</p>
                            <p className="text-xs text-muted-foreground">{user.email}</p>
                          </div>
                        </td>
                        <td className="p-4">{user.photo_count}</td>
                        <td className="p-4">{user.album_count}</td>
                        <td className="p-4 text-muted-foreground text-xs">{formatDate(user.created_at)}</td>
                        <td className="p-4">
                          <span className={`text-xs px-2 py-1 rounded-full ${user.banned ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}>
                            {user.banned ? "Blocked" : "Active"}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center justify-end gap-1">
                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0 rounded-lg" onClick={() => handleBanUser(user.id, !user.banned)} title={user.banned ? "Unblock" : "Block"}>
                              <Ban className={`w-4 h-4 ${user.banned ? "text-primary" : "text-muted-foreground"}`} />
                            </Button>
                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0 rounded-lg hover:bg-destructive/10 hover:text-destructive" onClick={() => handleDeleteUser(user.id)} title="Delete">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {users.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No users found</p>}
            </div>
          )}

          {/* Photos */}
          {tab === "photos" && (
            <div>
              <p className="text-sm text-muted-foreground mb-4">{photos.length} photos</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {photos.map((photo, i) => (
                  <motion.div key={photo.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.02 }} className="group relative aspect-square rounded-xl overflow-hidden shadow-card">
                    <img src={photo.url} alt={photo.name} className="w-full h-full object-cover" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute bottom-0 left-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <p className="text-xs text-primary-foreground font-medium truncate">{photo.name}</p>
                      <p className="text-[10px] text-primary-foreground/70">by {(photo as any).profiles?.display_name || "Unknown"}</p>
                    </div>
                    <button onClick={() => handleDeletePhoto(photo.id)} className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                ))}
              </div>
              {photos.length === 0 && <p className="text-sm text-muted-foreground text-center py-20">No photos uploaded yet</p>}
            </div>
          )}

          {/* Albums */}
          {tab === "albums" && (
            <div className="bg-card rounded-2xl shadow-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-secondary/50">
                      <th className="text-left p-4 font-medium">Album</th>
                      <th className="text-left p-4 font-medium">Owner</th>
                      <th className="text-left p-4 font-medium">Protected</th>
                      <th className="text-left p-4 font-medium">Created</th>
                      <th className="text-right p-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {albums.map(album => (
                      <tr key={album.id} className="border-b last:border-0 hover:bg-secondary/30">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            {album.cover_url ? (
                              <img src={album.cover_url} className="w-10 h-10 rounded-lg object-cover" />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center"><FolderOpen className="w-4 h-4 text-muted-foreground" /></div>
                            )}
                            <span className="font-medium">{album.name}</span>
                          </div>
                        </td>
                        <td className="p-4 text-muted-foreground">{(album as any).profiles?.display_name || "Unknown"}</td>
                        <td className="p-4">
                          <span className={`text-xs px-2 py-1 rounded-full ${album.is_password_protected ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground"}`}>
                            {album.is_password_protected ? "🔒 Yes" : "No"}
                          </span>
                        </td>
                        <td className="p-4 text-xs text-muted-foreground">{formatDate(album.created_at)}</td>
                        <td className="p-4 text-right">
                          <Button size="sm" variant="ghost" className="h-8 w-8 p-0 rounded-lg hover:bg-destructive/10 hover:text-destructive" onClick={() => handleDeleteAlbum(album.id)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {albums.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No albums created yet</p>}
            </div>
          )}

          {/* Activity */}
          {tab === "activity" && (
            <div className="bg-card rounded-2xl shadow-card p-5">
              <h3 className="font-display font-semibold text-sm mb-4">Activity Logs</h3>
              <div className="space-y-3">
                {logs.map(log => (
                  <div key={log.id} className="flex items-start gap-3 text-sm p-3 rounded-xl hover:bg-secondary/50 transition-colors">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      log.action === 'photo_upload' ? 'bg-primary/10 text-primary' :
                      log.action === 'album_created' ? 'bg-accent text-accent-foreground' :
                      'bg-secondary text-muted-foreground'
                    }`}>
                      {log.action === 'photo_upload' ? <Image className="w-4 h-4" /> :
                       log.action === 'album_created' ? <FolderOpen className="w-4 h-4" /> :
                       <Activity className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p><span className="font-medium">{log.profiles?.display_name || "Unknown"}</span>{" "}
                        <span className="text-muted-foreground">{log.action.replace(/_/g, " ")}</span>
                        {log.details?.name && <span className="text-muted-foreground"> — "{log.details.name}"</span>}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">{formatDate(log.created_at)}</p>
                    </div>
                  </div>
                ))}
                {logs.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No activity recorded yet</p>}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
