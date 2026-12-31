import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { getVapidKeys } from "./push.server";
import { deliverTestNotification } from "./notification-delivery.server";

export async function runNotificationTest(id: string) {
  const claimed = await supabaseAdmin
    .from("notification_tests")
    .update({ status: "sending", attempted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();
  if (claimed.error) throw new Error("Could not start the notification test.");
  if (!claimed.data) return;
  const test = claimed.data;
  let result: { status: "accepted" | "failed"; message: string };
  try {
    const sub = test.subscription_id
      ? await supabaseAdmin
          .from("push_subscriptions")
          .select("*")
          .eq("id", test.subscription_id)
          .eq("user_id", test.user_id)
          .maybeSingle()
      : null;
    if (!sub?.data || sub.error) {
      result = {
        status: "failed",
        message: "No saved subscription for this browser. Enable reminders and try again.",
      };
    } else {
      const delivery = await deliverTestNotification(
        {
          endpoint: sub.data.endpoint,
          expirationTime: null,
          keys: { p256dh: sub.data.p256dh, auth: sub.data.auth },
        },
        await getVapidKeys(),
        test.mode === "scheduled" ? "scheduled" : "immediate",
      );
      result = delivery;
      if (delivery.expired)
        await supabaseAdmin.from("push_subscriptions").delete().eq("id", sub.data.id);
    }
  } catch {
    result = {
      status: "failed",
      message: "The notification service could not complete the test. Try again later.",
    };
  }
  const saved = await supabaseAdmin.from("notification_tests").update(result).eq("id", test.id);
  if (saved.error) throw new Error("Could not save the notification test result.");
}

export async function runScheduledNotificationTests() {
  const tests = await supabaseAdmin
    .from("notification_tests")
    .select("id")
    .eq("mode", "scheduled")
    .eq("status", "pending")
    .order("created_at")
    .limit(20);
  if (tests.error) throw new Error("Could not read scheduled notification tests.");
  for (const test of tests.data) await runNotificationTest(test.id);
  return tests.data.length;
}
