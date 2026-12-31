import { buildPushPayload, type PushSubscription } from "@block65/webcrypto-web-push";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  endOfDayReminderDue,
  reminderDue,
  taskReminderContent,
  twelveHourCheckinDue,
} from "./reminder-rules";

type Keys = { publicKey: string; privateKey: string };
const b64 = (u: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(u)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

async function readVapidKeys() {
  const r = await supabaseAdmin
    .from("app_secrets")
    .select("name,value")
    .in("name", ["vapid_public", "vapid_private"]);
  if (r.error) throw new Error(r.error.message);
  const pub = r.data.find((x) => x.name === "vapid_public")?.value;
  const priv = r.data.find((x) => x.name === "vapid_private")?.value;
  return pub && priv ? { publicKey: pub, privateKey: priv } : null;
}

/** Reads the app's VAPID key pair, creating it once on first use. */
export async function getVapidKeys(): Promise<Keys> {
  const existing = await readVapidKeys();
  if (existing) return existing;
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
    "sign",
    "verify",
  ]);
  const publicKey = b64(await crypto.subtle.exportKey("raw", pair.publicKey));
  const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  if (!jwk.d) throw new Error("Could not create notification keys.");
  const ins = await supabaseAdmin.from("app_secrets").upsert(
    [
      { name: "vapid_public", value: publicKey },
      { name: "vapid_private", value: jwk.d },
    ],
    { onConflict: "name", ignoreDuplicates: true },
  );
  if (ins.error) throw new Error(ins.error.message);
  const saved = await readVapidKeys();
  if (!saved) throw new Error("Could not save notification keys.");
  return saved;
}

export async function cronTokenMatches(token: string): Promise<boolean> {
  const r = await supabaseAdmin
    .from("app_secrets")
    .select("value")
    .eq("name", "cron_token")
    .maybeSingle();
  if (r.error || !r.data || !token) return false;
  const a = new TextEncoder().encode(r.data.value),
    b = new TextEncoder().encode(token);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

/** Sends a push for every unfinished task that is due a six-hourly reminder. */
export async function sendDueReminders(): Promise<{ sent: number }> {
  const keys = await getVapidKeys();
  const vapid = { subject: "mailto:reminders@upgrade-app.example", ...keys };
  const subs = await supabaseAdmin.from("push_subscriptions").select("*").limit(5000);
  if (subs.error) throw new Error(subs.error.message);
  const users = [...new Set(subs.data.map((s) => s.user_id))];
  if (!users.length) return { sent: 0 };
  const today = new Date().toISOString().slice(0, 10);
  const now = Date.now();
  const tasks = await supabaseAdmin
    .from("tasks")
    .select("id,user_id,title,done,carried,date,created_at,last_reminded_at,app_url")
    .in("user_id", users)
    .eq("done", false)
    .lte("date", today)
    .limit(5000);
  if (tasks.error) throw new Error(tasks.error.message);
  let sent = 0;
  async function pushToUser(userId: string, payload: { title: string; body: string; url: string }) {
    const body = JSON.stringify(payload);
    let delivered = 0;
    for (const s of subs.data!.filter((x) => x.user_id === userId)) {
      const sub: PushSubscription = {
        endpoint: s.endpoint,
        expirationTime: null,
        keys: { p256dh: s.p256dh, auth: s.auth },
      };
      try {
        const res = await fetch(
          s.endpoint,
          await buildPushPayload({ data: body, options: { ttl: 3600 } }, sub, vapid),
        );
        if (res.status === 404 || res.status === 410)
          await supabaseAdmin.from("push_subscriptions").delete().eq("id", s.id);
        else if (res.ok) delivered++;
        else console.error("push failed", res.status);
      } catch (e) {
        console.error("push error", e);
      }
    }
    return delivered;
  }

  for (const t of tasks.data) {
    if (!reminderDue(t, today, now, t.last_reminded_at ? Date.parse(t.last_reminded_at) : null))
      continue;
    const content = taskReminderContent(t, today);
    sent += await pushToUser(t.user_id, {
      title: content.title,
      body: content.body,
      url: t.app_url ?? "/dashboard",
    });
    await supabaseAdmin
      .from("tasks")
      .update({ last_reminded_at: new Date(now).toISOString() })
      .eq("id", t.id);
  }

  const nowDate = new Date(now);
  for (const userId of users) {
    const userSubs = subs.data.filter((x) => x.user_id === userId);
    const latestUpdateMs = Math.max(...userSubs.map((x) => Date.parse(x.updated_at) || 0));
    const lastDay = latestUpdateMs ? new Date(latestUpdateMs).toISOString().slice(0, 10) : null;
    const eodDue = endOfDayReminderDue(nowDate, lastDay, today);
    const checkinDue = twelveHourCheckinDue(now, latestUpdateMs || null);
    if (!eodDue && !checkinDue) continue;

    const userPendingToday = tasks.data.filter((t) => t.user_id === userId && t.date === today).length;
    const payload = eodDue
      ? {
          title: "Upgrade · End-of-day check-in",
          body:
            userPendingToday > 0
              ? `End of day: you still have ${userPendingToday} task${userPendingToday === 1 ? "" : "s"} today. Log in and tick off what you finished!`
              : "End of day check-in: log in and tick off any tasks you completed today.",
          url: "/dashboard",
        }
      : {
          title: "Upgrade · 12-hour check-in",
          body: "Time for a quick check-in: add today's tasks or mark off what you've completed!",
          url: "/dashboard",
        };
    sent += await pushToUser(userId, payload);
    await supabaseAdmin
      .from("push_subscriptions")
      .update({ updated_at: nowDate.toISOString() })
      .eq("user_id", userId);
  }
  return { sent };
}
