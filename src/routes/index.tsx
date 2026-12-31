import { useClock } from "@/hooks/use-clock";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Dashboard } from "@/components/app/dashboard";
import { useSession } from "@/components/app/session";
import { pageHead, type Bundle } from "@/lib/store";
import { getMyRole } from "@/lib/admin.functions";
import { toDateStr } from "@/lib/upgrade";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead("Your daily space", "Upgrade — your private space for tasks, habits and reflection."),
  component: Home,
});

const empty: Bundle = {
  tasks: [],
  habits: [],
  targets: [],
  journal: [],
  streak: [],
  goalStreaks: [],
  checkins: [],
  photos: {},
  userId: "",
};

function Home() {
  const now = useClock();
  const { user } = useSession();
  const fetchRole = useServerFn(getMyRole);
  const { data: roleData, isLoading } = useQuery({
    queryKey: ["my-role", user?.id ?? null],
    queryFn: () => fetchRole(),
    enabled: Boolean(user),
    staleTime: 60_000,
    retry: false,
  });

  if (user) {
    if (isLoading) return null;
    const isAdmin = roleData?.role === "owner" || roleData?.role === "admin";
    const savedMode =
      typeof window !== "undefined" ? sessionStorage.getItem("upgrade-workspace-mode") : null;
    if (isAdmin && !savedMode) return <Navigate to="/auth" />;
    if (isAdmin && savedMode === "admin") return <Navigate to="/admin" />;
    return <Navigate to="/dashboard" />;
  }

  return <Dashboard data={empty} preview date={toDateStr(now)} />;
}
