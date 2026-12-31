import { Suspense, useEffect, useState, type ReactNode } from "react";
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
  User,
  WifiOff,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getMyProfile, getMyRole } from "@/lib/admin.functions";
import { t, useLanguage } from "@/lib/i18n";
import { clearOfflineDb, readSyncQueue, subscribeSyncChange } from "@/lib/offline-db";
import { checkPendingAutoReport, markReportSeen, type ReportKind } from "@/lib/report-utils";
import { useFlushOfflineQueue } from "@/lib/store";
import { applyThemePalette, getSavedPaletteId } from "@/lib/theme";
import { toDateStr } from "@/lib/upgrade";
import { FocusAudioPlayer } from "./focus-audio-player";
import { InstallAppButton } from "./install-app-button";
import { OnboardingModal } from "./onboarding-modal";
import { ProgressReportModal } from "./progress-report-modal";
import { useSession } from "./session";

const navigation = [
  { key: "dashboard", to: "/dashboard", Icon: LayoutDashboard },
  { key: "habits", to: "/habits", Icon: Repeat2 },
  { key: "stats", to: "/stats", Icon: ChartNoAxesCombined },
  { key: "streak", to: "/streak", Icon: Flame },
  { key: "journal", to: "/journal", Icon: BookOpen },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { user } = useSession();
  const loc = useLocation();
  const q = useQueryClient();
  const navigate = useNavigate();
  const fetchRole = useServerFn(getMyRole);
  const fetchProfile = useServerFn(getMyProfile);
  const flushOfflineQueue = useFlushOfflineQueue();
  const lang = useLanguage();
  const copy = t(lang);
  const [online, setOnline] = useState(true);
  const [pendingSync, setPendingSync] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [autoReport, setAutoReport] = useState<{ kind: ReportKind; anchor: string } | null>(null);
  const isAdminView = loc.pathname === "/admin";

  useEffect(() => {
    if (!user || isAdminView || loc.pathname.includes("auth")) return;
    const pending = checkPendingAutoReport(toDateStr(new Date()));
    if (pending) setAutoReport(pending);
  }, [user, isAdminView, loc.pathname]);

  useEffect(() => {
    applyThemePalette(getSavedPaletteId());
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/offline-sw.js", { scope: "/" }).catch(() => {});
    }
    const refreshStatus = () => {
      setOnline(navigator.onLine);
      void readSyncQueue().then((items) => setPendingSync(items.length));
    };
    refreshStatus();
    const runFlush = async () => {
      if (!navigator.onLine) return;
      setSyncing(true);
      try {
        const synced = await flushOfflineQueue();
        if (synced > 0) {
          toast.success(`Synced ${synced} offline change${synced === 1 ? "" : "s"}.`);
        }
      } finally {
        setSyncing(false);
        refreshStatus();
      }
    };
    void runFlush();
    const unsub = subscribeSyncChange(() => {
      refreshStatus();
      if (navigator.onLine) void runFlush();
    });
    return unsub;
  }, [flushOfflineQueue]);

  const { data: roleData } = useQuery({
    queryKey: ["my-role", user?.id ?? null],
    queryFn: () => fetchRole(),
    enabled: Boolean(user),
    staleTime: 60_000,
    retry: false,
  });

  const { data: profileData } = useQuery({
    queryKey: ["my-profile", user?.id ?? null],
    queryFn: () => fetchProfile(),
    enabled: Boolean(user),
    staleTime: 60_000,
    retry: false,
  });

  const isAdminUser = roleData?.role === "owner" || roleData?.role === "admin";

  const activeNav = navigation.find((n) => loc.pathname === n.to);
  const label = isAdminView
    ? "Admin Panel"
    : activeNav
      ? copy[activeNav.key]
      : loc.pathname.includes("auth")
        ? copy.yourAccount
        : loc.pathname === "/profile"
          ? copy.profile
          : loc.pathname === "/settings"
            ? copy.settings
            : copy.dashboard;

  async function signOut() {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("upgrade-workspace-mode");
    }
    await clearOfflineDb();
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
              {copy.yourSpace}
            </div>
            <nav className="space-y-1">
              {navigation.map(({ to, key, Icon }) => (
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
                  <span>{copy[key]}</span>
                </Link>
              ))}
            </nav>
            <div className="mt-auto pt-6">
              <FocusAudioPlayer />
              <div className="border-t border-sidebar-foreground/10 pt-5 mb-6 space-y-1">
                <Link
                  to="/profile"
                  className="nav-item"
                  activeOptions={{ exact: true }}
                  activeProps={{ "data-status": "active" }}
                  onClick={() => setOpen(false)}
                >
                  <User size={18} />
                  {copy.profile}
                </Link>
                <Link
                  to="/settings"
                  className="nav-item"
                  activeOptions={{ exact: true }}
                  activeProps={{ "data-status": "active" }}
                  onClick={() => setOpen(false)}
                >
                  <Settings2 size={18} />
                  {copy.settings}
                </Link>
                <InstallAppButton variant="sidebar" />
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
                  {copy.tagline1}
                  <br />
                  {copy.tagline2}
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
              {isAdminView ? "Admin workspace" : copy.myWorkspace}
            </span>
            <ChevronRight size={13} className="text-muted-foreground" />
            <span className="font-medium">{label}</span>
          </div>
          <div className="flex items-center gap-3">
            {(!online || pendingSync > 0) && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">
                {!online ? (
                  <>
                    <WifiOff size={12} />
                    Offline{pendingSync > 0 ? ` · ${pendingSync} pending` : ""}
                  </>
                ) : (
                  <>
                    <RefreshCw size={12} className={syncing ? "animate-spin" : ""} />
                    {syncing ? "Syncing..." : `${pendingSync} pending`}
                  </>
                )}
              </span>
            )}
            {isAdminView ? (
              <Button variant="outline" size="sm" onClick={() => switchMode("user")}>
                Normal App <ArrowUpRight size={14} />
              </Button>
            ) : (
              <>
                <InstallAppButton variant="topbar" />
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
                <Link
                  to="/profile"
                  className="size-8 bg-accent text-success rounded-full grid place-items-center font-semibold text-xs overflow-hidden border border-border"
                  title={profileData?.full_name || user.email}
                >
                  {profileData?.avatar_url ? (
                    <img
                      src={profileData.avatar_url}
                      alt={profileData.full_name || "Profile"}
                      className="size-full object-cover"
                    />
                  ) : (
                    (profileData?.full_name || user.email)?.slice(0, 1).toUpperCase()
                  )}
                </Link>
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
        <OnboardingModal
          suppress={
            isAdminView ||
            loc.pathname.includes("auth") ||
            loc.pathname.includes("reset-password")
          }
        />
        {autoReport && (
          <Suspense fallback={null}>
            <ProgressReportModal
              open
              kind={autoReport.kind}
              anchor={autoReport.anchor}
              onClose={() => {
                const key =
                  autoReport.kind === "month"
                    ? autoReport.anchor.slice(0, 7)
                    : autoReport.anchor;
                markReportSeen(autoReport.kind, key);
                setAutoReport(null);
              }}
            />
          </Suspense>
        )}
      </div>
    </>
  );
}
