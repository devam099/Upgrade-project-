import { createFileRoute } from "@tanstack/react-router";
import { Journal } from "@/components/app/journal";
import { bundleOptions, pageHead } from "@/lib/store";
export const Route = createFileRoute("/_authenticated/journal")({
  loader: ({ context }) => context.queryClient.ensureQueryData(bundleOptions()),
  head: () => pageHead("Journal", "Your private stories, thoughts and photo memories."),
  component: Journal,
});
