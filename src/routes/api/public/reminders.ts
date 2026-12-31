import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { z } from "zod";

export const Route = createFileRoute("/api/public/reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { cronTokenMatches, sendDueReminders } = await import("@/lib/push.server");
        if (!(await cronTokenMatches(request.headers.get("x-cron-token") ?? ""))) {
          const failure = await authenticateCronRequest(request);
          if (failure) return failure;
        }
        const body = z.object({}).safeParse(await request.json().catch(() => null));
        if (!body.success) return Response.json({ error: "Invalid request" }, { status: 400 });
        try {
          const { runScheduledNotificationTests } = await import("@/lib/notification-tests.server");
          const tested = await runScheduledNotificationTests();
          return Response.json({ ...(await sendDueReminders()), tested });
        } catch (e) {
          console.error(e);
          return Response.json({ error: "failed" }, { status: 500 });
        }
      },
    },
  },
});
