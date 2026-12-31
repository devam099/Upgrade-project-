import { createFileRoute } from "@tanstack/react-router";
import { Profile } from "@/components/app/profile";
import { pageHead } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => pageHead("Profile", "Your personal details and app language."),
  component: Profile,
});
