import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const requestNotificationTest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        endpoint: z.string().url().startsWith("https://"),
        mode: z.enum(["immediate", "scheduled"]),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const sub = await context.supabase
      .from("push_subscriptions")
      .select("id")
      .eq("endpoint", data.endpoint)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (sub.error || !sub.data)
      throw new Error("Enable reminders on this browser before sending a test.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const inserted = await supabaseAdmin
      .from("notification_tests")
      .insert({ user_id: context.userId, subscription_id: sub.data.id, mode: data.mode })
      .select("id")
      .single();
    if (inserted.error)
      throw new Error(
        inserted.error.code === "23505"
          ? "A test is already waiting for this browser. Refresh its status before trying again."
          : "Could not create the notification test.",
      );
    if (data.mode === "immediate") {
      const { runNotificationTest } = await import("./notification-tests.server");
      await runNotificationTest(inserted.data.id);
    }
    return { id: inserted.data.id };
  });

export const getNotificationTests = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const result = await context.supabase
      .from("notification_tests")
      .select("id,mode,status,created_at,attempted_at,message")
      .order("created_at", { ascending: false })
      .limit(5);
    if (result.error) throw new Error("Could not load notification test results.");
    return result.data;
  });
