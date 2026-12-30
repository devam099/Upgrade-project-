import { buildPushPayload, type PushSubscription } from "@block65/webcrypto-web-push";

export async function deliverTestNotification(
  subscription: PushSubscription,
  keys: { publicKey: string; privateKey: string },
  mode: "immediate" | "scheduled",
): Promise<{ status: "accepted" | "failed"; message: string; expired: boolean }> {
  try {
    const payload = JSON.stringify({
      title: "Upgrade notification test",
      body:
        mode === "scheduled"
          ? "Your scheduled notification test is here."
          : "Your test notification is here.",
      url: "/settings",
    });
    const response = await fetch(
      subscription.endpoint,
      await buildPushPayload({ data: payload, options: { ttl: 3600 } }, subscription, {
        subject: "https://lovable.dev",
        ...keys,
      }),
    );
    if (response.ok)
      return {
        status: "accepted",
        message: "Accepted by the push service. Check your device for the notification.",
        expired: false,
      };
    const expired = response.status === 404 || response.status === 410;
    return {
      status: "failed",
      message: expired
        ? "This browser subscription expired. Turn reminders off and on, then try again."
        : "The push service rejected the test. Try again later.",
      expired,
    };
  } catch {
    return {
      status: "failed",
      message: "The notification could not be sent. Check your connection and try again.",
      expired: false,
    };
  }
}
