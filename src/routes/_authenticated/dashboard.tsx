import { useClock } from "@/hooks/use-clock";
import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/app/dashboard";
import { bundleOptions, useBundle, pageHead } from "@/lib/store";
import { toDateStr } from "@/lib/upgrade";
export const Route = createFileRoute("/_authenticated/dashboard")({
  validateSearch: (s): { date?: string } =>
    typeof s["date"] === "string" ? { date: s["date"] } : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(bundleOptions()),
  head: () => pageHead("Dashboard", "Your daily tasks and weekly progress in Upgrade."),
  component: Page,
});
function Page() {
  const now = useClock();
  const data = useBundle();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const date =
    search.date && /^\d{4}-\d{2}-\d{2}$/.test(search.date) ? search.date : toDateStr(now);
  return <Dashboard data={data} date={date} onDate={(d) => navigate({ search: { date: d } })} />;
}
