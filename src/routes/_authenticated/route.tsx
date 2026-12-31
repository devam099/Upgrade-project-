import { createFileRoute, redirect, Outlet } from "@tanstack/react-router";
import { Reminders } from "@/components/app/reminders";
import { bundleOptions } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(bundleOptions()),
  component: () => (
    <>
      <Reminders />
      <Outlet />
    </>
  ),
});
