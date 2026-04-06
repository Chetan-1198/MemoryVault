import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Image, FolderOpen, Heart, Search, Moon, Sun, Upload, Menu, X, LayoutGrid, Home, QrCode, LogOut, Shield, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/photos", icon: Image, label: "Photos" },
  { to: "/albums", icon: FolderOpen, label: "Albums" },
  { to: "/favorites", icon: Heart, label: "Favorites" },
  { to: "/dashboard", icon: LayoutGrid, label: "Dashboard" },
  { to: "/trash", icon: Trash2, label: "Recycle Bin" },
  { to: "/admin", icon: Shield, label: "Admin" },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { darkMode, toggleDarkMode, searchQuery, setSearchQuery } = useApp();
  const { user, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-50 border-b bg-card/80 backdrop-blur-xl">
        <div className="container flex items-center justify-between h-16 gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl gradient-warm flex items-center justify-center">
              <QrCode className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-display text-xl font-bold tracking-tight hidden sm:block">MemoryVault</span>
          </Link>
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input type="text" placeholder="Search photos, albums, tags..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full h-10 pl-10 pr-4 rounded-xl bg-secondary text-foreground border-0 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/upload">
              <Button size="sm" className="gap-2 rounded-xl gradient-warm border-0 text-primary-foreground hover:opacity-90">
                <Upload className="w-4 h-4" /><span className="hidden sm:inline">Upload</span>
              </Button>
            </Link>
            <Button variant="ghost" size="icon" onClick={toggleDarkMode} className="rounded-xl">
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <Button variant="ghost" size="icon" onClick={signOut} className="rounded-xl" title="Sign out">
              <LogOut className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className="rounded-xl md:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        <nav className="hidden md:flex flex-col w-56 border-r bg-card/50 p-4 gap-1 shrink-0">
          {user && (
            <div className="px-3 py-2 mb-3 text-xs text-muted-foreground truncate">{user.email}</div>
          )}
          {NAV_ITEMS.map(item => {
            const active = location.pathname === item.to;
            return (
              <Link key={item.to} to={item.to}>
                <div className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>
                  <item.icon className="w-4 h-4" />{item.label}
                </div>
              </Link>
            );
          })}
        </nav>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div initial={{ opacity: 0, x: -200 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -200 }} className="fixed inset-0 z-40 md:hidden">
              <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
              <nav className="relative w-64 h-full bg-card border-r p-4 flex flex-col gap-1">
                <div className="flex items-center gap-2.5 mb-6 px-3">
                  <div className="w-9 h-9 rounded-xl gradient-warm flex items-center justify-center"><QrCode className="w-5 h-5 text-primary-foreground" /></div>
                  <span className="font-display text-xl font-bold">MemoryVault</span>
                </div>
                {NAV_ITEMS.map(item => {
                  const active = location.pathname === item.to;
                  return (
                    <Link key={item.to} to={item.to} onClick={() => setMobileMenuOpen(false)}>
                      <div className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>
                        <item.icon className="w-4 h-4" />{item.label}
                      </div>
                    </Link>
                  );
                })}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="flex-1 overflow-auto">
          <div className="container py-6 max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
