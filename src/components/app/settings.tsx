import { useState, useEffect } from "react";
import { Bell, Check, Image, LifeBuoy, Mail, Music, Palette, ShieldCheck } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useSession } from "./session";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { getPushKey, savePushSubscription, removePushSubscription } from "@/lib/push.functions";
import { getFocusMusicEnabled, setFocusMusicEnabled } from "@/lib/focus-audio";
import { applyThemePalette, getSavedPaletteId, THEME_PALETTES } from "@/lib/theme";
function keyBytes(k: string) {
  const b = atob(k.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (k.length % 4)) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
export function Settings() {
  const { user } = useSession();
  const [reminders, setReminders] = useState(false);
  const [rotation, setRotation] = useState(true);
  const [focusMusic, setFocusMusic] = useState(true);
  const [paletteId, setPaletteId] = useState("meadow-green");
  const pushKey = useServerFn(getPushKey);
  const savePush = useServerFn(savePushSubscription);
  const removePush = useServerFn(removePushSubscription);
  useEffect(() => {
    setReminders(localStorage.getItem("upgrade-reminders") === "true");
    setRotation(localStorage.getItem("upgrade-background-pause") !== "true");
    setFocusMusic(getFocusMusicEnabled());
    setPaletteId(getSavedPaletteId());
  }, []);
  async function enable(v: boolean) {
    if (v) {
      if (!("Notification" in window)) {
        toast.error("Notifications are not supported in this browser.");
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        toast.error("Allow notifications in your browser to enable reminders.");
        return;
      }
    }
    try {
      if (v) {
        if (!("serviceWorker" in navigator) || !("PushManager" in window))
          throw new Error("This browser cannot show reminders while Upgrade is closed.");
        const reg = await navigator.serviceWorker.register("/push-sw.js", { scope: "/push/" });
        if (!reg.active) {
          const worker = reg.installing ?? reg.waiting;
          if (!worker) throw new Error("The reminder service could not start.");
          await new Promise<void>((resolve, reject) => {
            worker.addEventListener("statechange", () => {
              if (worker.state === "activated") resolve();
              if (worker.state === "redundant")
                reject(new Error("The reminder service could not start."));
            });
            if (worker.state === "activated") resolve();
          });
        }
        const { publicKey } = await pushKey();
        const sub =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: keyBytes(publicKey),
          }));
        const j = sub.toJSON();
        await savePush({
          data: {
            endpoint: sub.endpoint,
            p256dh: j.keys?.["p256dh"] ?? "",
            auth: j.keys?.["auth"] ?? "",
          },
        });
      } else {
        const reg = await navigator.serviceWorker?.getRegistration("/push/");
        const sub = await reg?.pushManager.getSubscription();
        if (sub) {
          await removePush({ data: { endpoint: sub.endpoint } });
          await sub.unsubscribe();
        }
      }
    } catch (e) {
      const raw = e instanceof Error ? e.message : "";
      const isInternal =
        !raw ||
        raw.includes("SUPABASE") ||
        raw.includes("Lovable") ||
        raw.includes("environment variable") ||
        raw.includes("notification keys");
      toast.error(
        isInternal
          ? "We are working on this — soon it will be solved. Please try again later."
          : raw,
      );
      if (v) return;
    }
    localStorage.setItem("upgrade-reminders", String(v));
    setReminders(v);
    if (v) toast.success("Reminders on, even when Upgrade is closed.");
  }
  return (
    <main className="page">
      <p className="small-kicker mb-2">MAKE IT YOURS</p>
      <h1 className="text-[28px] font-semibold">
        Settings<span className="text-success">.</span>
      </h1>
      <div className="max-w-3xl mt-9">
        <section className="border-b border-border pb-7 mb-7">
          <h2 className="section-title mb-5">
            <Mail size={18} className="text-success" />
            Account
          </h2>
          <p className="text-xs text-muted-foreground mb-1">Email address</p>
          <p className="text-sm">{user?.email}</p>
        </section>
        <section className="border-b border-border pb-7 mb-7">
          <div className="flex justify-between items-center gap-6">
            <div>
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Bell size={17} className="text-success" />
                Task reminders
              </h2>
              <p className="text-xs text-muted-foreground mt-2">
                Every 6 hours for unfinished tasks, even when Upgrade is closed.
              </p>
            </div>
            <Switch
              aria-label="Task reminders"
              checked={reminders}
              onCheckedChange={(v) => void enable(v)}
            />
          </div>
        </section>
        <section className="border-b border-border pb-7 mb-7">
          <div className="flex justify-between items-center gap-6">
            <div>
              <h2 className="text-sm font-semibold flex gap-2 items-center">
                <Image size={17} className="text-success" />
                Rotating artwork
              </h2>
              <p className="text-xs text-muted-foreground mt-2">
                A new background every 30 seconds and on every visit.
              </p>
            </div>
            <Switch
              aria-label="Rotating artwork"
              checked={rotation}
              onCheckedChange={(v) => {
                setRotation(v);
                localStorage.setItem("upgrade-background-pause", String(!v));
              }}
            />
          </div>
        </section>
        <section className="border-b border-border pb-7 mb-7">
          <div className="flex justify-between items-center gap-6">
            <div>
              <h2 className="text-sm font-semibold flex gap-2 items-center">
                <Music size={17} className="text-success" />
                Focus music
              </h2>
              <p className="text-xs text-muted-foreground mt-2">
                Calm, ad-free instrumental &amp; ambient sounds with no lyrics.
              </p>
            </div>
            <Switch
              aria-label="Focus music"
              checked={focusMusic}
              onCheckedChange={(v) => {
                setFocusMusic(v);
                setFocusMusicEnabled(v);
              }}
            />
          </div>
        </section>
        <section className="border-b border-border pb-7 mb-7">
          <div className="mb-4">
            <h2 className="text-sm font-semibold flex gap-2 items-center">
              <Palette size={17} className="text-success" />
              Customize app
            </h2>
            <p className="text-xs text-muted-foreground mt-2">
              Choose a 2-color palette for your workspace.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {THEME_PALETTES.map((p) => {
              const active = paletteId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPaletteId(p.id);
                    applyThemePalette(p.id);
                    toast.success(`Theme changed to ${p.name}`);
                  }}
                  className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                    active
                      ? "border-success bg-accent/60 ring-1 ring-success"
                      : "border-border bg-card hover:bg-muted/50"
                  }`}
                >
                  <span className="flex shrink-0 rounded-full overflow-hidden border border-border size-7">
                    <span className="w-1/2 h-full" style={{ backgroundColor: p.swatchA }} />
                    <span className="w-1/2 h-full" style={{ backgroundColor: p.swatchB }} />
                  </span>
                  <span className="min-w-0 flex-1 text-xs font-medium truncate">{p.name}</span>
                  {active && <Check size={14} className="text-success shrink-0" />}
                </button>
              );
            })}
          </div>
        </section>
        <section>
          <h2 className="text-sm font-semibold flex gap-2 items-center">
            <LifeBuoy size={17} className="text-success" />
            Help &amp; Support
          </h2>
          <p className="text-xs text-muted-foreground mt-2 mb-4">
            Questions, feedback, or need assistance? Reach out to our support team anytime.
          </p>
          <a
            href="mailto:upgradehelpsupport@gmail.com"
            className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2 text-xs font-medium hover:bg-accent/60 transition-colors"
          >
            <Mail size={14} className="text-success" />
            upgradehelpsupport@gmail.com
          </a>
        </section>
        <p className="text-xs text-muted-foreground flex gap-2 mt-9 items-center">
          <ShieldCheck size={15} />
          Your tasks, journal and streak are private.
        </p>
      </div>
    </main>
  );
}
