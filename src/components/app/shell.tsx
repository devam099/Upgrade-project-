import { useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  LayoutDashboard,
  Repeat2,
  ChartNoAxesCombined,
  Flame,
  BookOpen,
  Settings2,
  ArrowUpRight,
  Menu,
  X,
  Bell,
  LogOut,
  ChevronRight,
  ShieldCheck,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getMyRole } from "@/lib/admin.functions";
import { useSession } from "./session";

const navigation = [
  { label: "Dashboard", to: "/dashboard", Icon: LayoutDashboard },
  { label: "Habits", to: "/habits", Icon: Repeat2 },
  { label: "Stats", to: "/stats", Icon: ChartNoAxesCombined },
  { label: "Streak", to: "/streak", Icon: Flame },
  { label: "Journal", to: "/journal", Icon: BookOpen },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { user } = useSession();
  const loc = useLocation();
  const q = useQueryClient();
  const navigate = useNavigate();
  const fetchRole = useServerFn(getMyRole);

  const { data: roleData } = useQuery({
    queryKey: ["my-role", user?.id ?? null],
    queryFn: () => fetchRole(),
    enabled: Boolean(user),
    staleTime: 60_000,
    retry: false,
  });

  const isAdminUser = roleData?.role === "owner" || roleData?.role === "admin";
  const isAdminView = loc.pathname === "/admin";

  const label = isAdminView
    ? "Admin Panel"
    : navigation.find((n) => loc.pathname === n.to)?.label ??
      (loc.pathname.includes("auth")
        ? "Your account"
        : loc.pathname === "/settings"
          ? "Settings"
          : "Dashboard");

  async function signOut() {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("upgrade-workspace-mode");
    }
    await q.cancelQueries();
    q.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  function switchMode(mode: "admin" | "user") {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("upgrade-workspace-mode", mode);
    }
    setOpen(false);
    void navigate({ to: mode === "admin" ? "/admin" : "/dashboard" });
  }

  return (
    <>
      <button
        type="button"
        aria-label="Close menu"
        className={`sidebar-scrim ${open ? "open" : ""}`}
        onClick={() => setOpen(false)}
      />
      <aside className={`app-sidebar ${open ? "open" : ""}`}>
        <Link to={isAdminView ? "/admin" : "/"} className="flex items-center gap-3 px-3 mb-12">
          <span className="size-9 grid place-items-center bg-primary text-primary-foreground rounded-md">
            <ArrowUpRight size={25} />
          </span>
          <span className="font-display text-23 font-bold text-xl">
            upgrade<span className="text-primary">.</span>
          </span>
        </Link>
        {isAdminView ? (
          <>
            <div className="text-[10px] uppercase text-sidebar-foreground/35 px-4 mb-4">
              ADMINISTRATION
            </div>
            <nav className="space-y-1">
              <Link
                to="/admin"
                className="nav-item"
                activeOptions={{ exact: true }}
                activeProps={{ "data-status": "active" }}
                onClick={() => setOpen(false)}
              >
                <Shield size={19} />
                <span>Admin Panel</span>
              </Link>
            </nav>
            <div className="mt-auto pt-10">
              <div className="border-t border-sidebar-foreground/10 pt-5 mb-6">
                <button
                  type="button"
                  className="nav-item w-full text-left"
                  onClick={() => switchMode("user")}
                >
                  <LayoutDashboard size={18} />
                  <span>Use Normal App</span>
                </button>
              </div>
              <div className="px-4">
                <Shield size={18} className="text-primary mb-2" />
                <p className="text-xs text-sidebar-foreground/60 leading-relaxed">
                  Admin mode active.
                  <br />
                  Owner &amp; admin controls only.
                </p>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="text-[10px] uppercase text-sidebar-foreground/35 px-4 mb-4">
              YOUR SPACE
            </div>
            <nav className="space-y-1">
              {navigation.map(({ to, label, Icon }) => (
                <Link
                  key={to}
                  to={to}
                  className="nav-item"
                  activeOptions={{ exact: true }}
                  activeProps={{ "data-status": "active" }}
                  onClick={() => setOpen(false)}
                  data-status={loc.pathname === "/" && to === "/dashboard" ? "active" : undefined}
                >
                  <Icon size={19} />
                  <span>{label}</span>
                </Link>
              ))}
            </nav>
            <div className="mt-auto pt-10">
              <div className="border-t border-sidebar-foreground/10 pt-5 mb-6 space-y-1">
                <Link to="/settings" className="nav-item" onClick={() => setOpen(false)}>
                  <Settings2 size={18} />
                  Settings
                </Link>
                {isAdminUser && (
                  <button
                    type="button"
                    className="nav-item w-full text-left"
                    onClick={() => switchMode("admin")}
                  >
                    <Shield size={18} />
                    <span>Admin Panel</span>
                  </button>
                )}
              </div>
              <div className="px-4">
                <ShieldCheck size={18} className="text-primary mb-2" />
                <p className="text-xs text-sidebar-foreground/60 leading-relaxed">
                  Your journey. Your pace.
                  <br />
                  Your private space.
                </p>
              </div>
            </div>
          </>
        )}
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="mobile-menu"
              aria-label="Open menu"
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </Button>
            <span className="text-sm text-muted-foreground">
              {isAdminView ? "Admin workspace" : "My workspace"}
            </span>
            <ChevronRight size={13} className="text-muted-foreground" />
            <span className="font-medium">{label}</span>
          </div>
          <div className="flex items-center gap-3">
            {isAdminView ? (
              <Button variant="outline" size="sm" onClick={() => switchMode("user")}>
                Normal App <ArrowUpRight size={14} />
              </Button>
            ) : (
              <>
                {isAdminUser && (
                  <Button variant="outline" size="sm" onClick={() => switchMode("admin")}>
                    <Shield size={14} />
                    Admin
                  </Button>
                )}
                <Button asChild variant="ghost" size="icon" title="Reminder settings">
                  <Link to="/settings">
                    <Bell size={18} />
                  </Link>
                </Button>
              </>
            )}
            {user ? (
              <>
                <span
                  className="size-8 bg-accent text-success rounded-full grid place-items-center font-semibold text-xs"
                  title={user.email}
                >
                  {user.email?.slice(0, 1).toUpperCase()}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={signOut}
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut size={17} />
                </Button>
              </>
            ) : (
              <Button asChild size="sm">
                <Link to="/auth">
                  Sign in <ArrowUpRight size={15} />
                </Link>
              </Button>
            )}
          </div>
        </header>
        {children}
      </div>
    </>
  );
}
