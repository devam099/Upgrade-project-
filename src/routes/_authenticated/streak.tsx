import { createFileRoute } from "@tanstack/react-router";
import { Streak } from "@/components/app/streak";
import { bundleOptions, pageHead } from "@/lib/store";
export const Route = createFileRoute("/_authenticated/streak")({
  loader: ({ context }) => context.queryClient.ensureQueryData(bundleOptions()),
  head: () => pageHead("Streak", "Your private commitment and personal streak."),
  component: Streak,
});
