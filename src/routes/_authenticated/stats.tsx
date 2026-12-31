import { useClock } from "@/hooks/use-clock";
import { createFileRoute } from "@tanstack/react-router";
import { Stats } from "@/components/app/stats";
import { bundleOptions, pageHead } from "@/lib/store";
import { toDateStr } from "@/lib/upgrade";
export const Route = createFileRoute("/_authenticated/stats")({
  validateSearch: (s): { period?: string; date?: string } => ({
    ...(typeof s["period"] === "string" ? { period: s["period"] } : {}),
    ...(typeof s["date"] === "string" ? { date: s["date"] } : {}),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(bundleOptions()),
  head: () => pageHead("Stats", "Weekly and monthly progress in Upgrade."),
  component: Page,
});
function Page() {
  const now = useClock();
  const s = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <Stats
      period={s.period === "month" ? "month" : "week"}
      anchor={s.date && /^\d{4}-\d{2}-\d{2}$/.test(s.date) ? s.date : toDateStr(now)}
      onChange={(period, date) => navigate({ search: { period, date } })}
    />
  );
}
