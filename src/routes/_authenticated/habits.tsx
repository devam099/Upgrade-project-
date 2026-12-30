import { createFileRoute } from "@tanstack/react-router";
import { Habits } from "@/components/app/habits";
import { bundleOptions, pageHead } from "@/lib/store";
export const Route = createFileRoute("/_authenticated/habits")({
  loader: ({ context }) => context.queryClient.ensureQueryData(bundleOptions()),
  head: () => pageHead("Habits", "Build your daily routines in Upgrade."),
  component: Habits,
});
