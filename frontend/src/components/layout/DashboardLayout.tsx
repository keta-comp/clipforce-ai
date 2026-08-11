import { useState, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  FolderOpen,
  Clapperboard,
  LayoutTemplate,
  Settings,
  Search,
  Bell,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../ui";
import { api } from "../../lib/api";
import { NAV_ITEMS } from "../../lib/constants";
import { cn } from "../../lib/utils";
import { useQuery } from "@tanstack/react-query";

const ICONS: Record<string, ReactNode> = {
  Dashboard: <LayoutDashboard className="h-5 w-5" />,
  "New Project": <PlusCircle className="h-5 w-5" />,
  "My Projects": <FolderOpen className="h-5 w-5" />,
  Shorts: <Clapperboard className="h-5 w-5" />,
  Templates: <LayoutTemplate className="h-5 w-5" />,
  Settings: <Settings className="h-5 w-5" />,
};

function UsageIndicator() {
  const { data } = useQuery({
    queryKey: ["usage"],
    queryFn: api.usage,
    refetchInterval: 60_000,
  });
  if (!data) return null;
  const pct = Math.min(
    100,
    Math.round((data.usage.videos_processed / data.limits.projectsPerMonth) * 100),
  );
  return (
    <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted border border-border">
      <div className="h-1.5 w-24 rounded-full bg-border overflow-hidden">
        <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-muted-foreground whitespace-nowrap">
        {data.usage.videos_processed}/{data.limits.projectsPerMonth} this month
      </span>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { profile, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    toast("Logged out.", "info");
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden md:flex flex-col border-r border-border bg-card/40 transition-all duration-300",
          collapsed ? "w-[72px]" : "w-64",
        )}
      >
        <div className="h-16 flex items-center gap-2 px-4 border-b border-border">
          <Link to="/dashboard" className="flex items-center gap-2 font-bold">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M10 8l6 4-6 4V8z" /></svg>
            </span>
            {!collapsed && <span>ClipForge <span className="text-primary">AI</span></span>}
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors",
                  isActive ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )
              }
            >
              {ICONS[item.label]}
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="m-3 text-xs text-muted-foreground hover:text-foreground flex items-center gap-2 px-3"
        >
          {collapsed ? <Menu className="h-4 w-4" /> : <X className="h-4 w-4" />}
          {!collapsed && "Collapse"}
        </button>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top nav */}
        <header className="h-16 border-b border-border bg-card/40 flex items-center gap-3 px-4 sticky top-0 z-30">
          <button
            className="md:hidden text-muted-foreground"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex-1 max-w-md relative">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              placeholder="Search projects, clips..."
              className="w-full rounded-md bg-muted border border-border pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div className="flex items-center gap-3 ml-auto">
            <UsageIndicator />
            <button className="relative text-muted-foreground hover:text-foreground">
              <Bell className="h-5 w-5" />
              <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-primary" />
            </button>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-accent grid place-items-center text-xs font-bold text-white">
                {profile?.name?.slice(0, 2).toUpperCase() ?? "U"}
              </div>
              <span className="hidden sm:block text-sm">{profile?.name}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/60" onClick={() => setMobileOpen(false)}>
          <aside
            className="absolute left-0 top-0 h-full w-64 bg-card border-r border-border p-3 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="font-bold">ClipForge AI</span>
              <button onClick={() => setMobileOpen(false)}><X className="h-5 w-5" /></button>
            </div>
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm",
                      isActive ? "bg-primary/15 text-primary" : "text-muted-foreground",
                    )
                  }
                >
                  {ICONS[item.label]}
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <button onClick={onLogout} className="mt-auto flex items-center gap-2 text-sm text-muted-foreground">
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </aside>
        </div>
      )}

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur flex justify-around py-2">
        {NAV_ITEMS.slice(0, 5).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn("flex flex-col items-center gap-0.5 text-[10px]", isActive ? "text-primary" : "text-muted-foreground")
            }
          >
            {ICONS[item.label]}
            {item.label.split(" ")[0]}
          </NavLink>
        ))}
        <button onClick={onLogout} className="flex flex-col items-center gap-0.5 text-[10px] text-muted-foreground">
          <LogOut className="h-5 w-5" /> Log out
        </button>
      </nav>
    </div>
  );
}
