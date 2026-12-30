import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "@/components/app/settings";
import { pageHead } from "@/lib/store";
export const Route = createFileRoute("/_authenticated/settings")({
  head: () => pageHead("Settings", "Manage your Upgrade account and reminders."),
  component: Settings,
});
