import { createFileRoute } from "@tanstack/react-router";
import { Admin } from "@/components/app/admin";
import { pageHead } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => pageHead("Admin", "Owner & administrator control panel."),
  component: Admin,
});
