import { useState, useEffect } from "react";
import { Bell, Image, ShieldCheck, LockKeyhole, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useSession } from "./session";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { getPushKey, savePushSubscription, removePushSubscription } from "@/lib/push.functions";
import { getMyProfile, saveMyProfile } from "@/lib/admin.functions";
import { NotificationTestFlow } from "./notification-test-flow";
function keyBytes(k: string) {
  const b = atob(k.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (k.length % 4)) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
export function Settings() {
  const { user } = useSession();
  const [reminders, setReminders] = useState(false);
  const [rotation, setRotation] = useState(true);
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [ageGroup, setAgeGroup] = useState("");
  const [country, setCountry] = useState("");
  const [gender, setGender] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const pushKey = useServerFn(getPushKey);
  const savePush = useServerFn(savePushSubscription);
  const removePush = useServerFn(removePushSubscription);
  const fetchProfile = useServerFn(getMyProfile);
  const updateProfile = useServerFn(saveMyProfile);
  useEffect(() => {
    setReminders(localStorage.getItem("upgrade-reminders") === "true");
    setRotation(localStorage.getItem("upgrade-background-pause") !== "true");
    void fetchProfile()
      .then((p) => {
        setAgeGroup(p.age_group);
        setCountry(p.country);
        setGender(p.gender);
      })
      .catch(() => {});
  }, [fetchProfile]);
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
      toast.error(e instanceof Error ? e.message : "Could not change reminders.");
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
          <NotificationTestFlow reminders={reminders} />
        </section>
        <section className="border-b border-border pb-7 mb-7">
          <div className="flex justify-between items-center gap-6">
            <div>
              <h2 className="text-sm font-semibold flex gap-2 items-center">
                <Image size={17} className="text-success" />
                Rotating artwork
              </h2>
              <p className="text-xs text-muted-foreground mt-2">
                A new background every 30 minutes.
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
        <section>
          <h2 className="section-title mb-5">
            <LockKeyhole size={17} className="text-success" />
            Change password
          </h2>
          <form
            className="space-y-4 max-w-sm"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              const { error } = await supabase.auth.updateUser({
                password,
                current_password: current,
              });
              setBusy(false);
              if (error) toast.error(error.message);
              else {
                toast.success("Password updated.");
                setCurrent("");
                setPassword("");
              }
            }}
          >
            <div>
              <label htmlFor="current-password" className="form-label">
                Current password
              </label>
              <input
                id="current-password"
                type="password"
                autoComplete="current-password"
                className="form-field"
                required
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="change-password" className="form-label">
                New password
              </label>
              <input
                id="change-password"
                type="password"
                autoComplete="new-password"
                minLength={6}
                className="form-field"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button disabled={busy}>Update password</Button>
          </form>
        </section>
        <section className="py-6 border-b border-border">
          <h2 className="font-semibold">About you (optional)</h2>
          <p className="text-xs text-muted-foreground mt-1 mb-4">
            Helps us understand who uses Upgrade and improve recommendations.
          </p>
          <form
            className="space-y-4 max-w-sm"
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingProfile(true);
              try {
                await updateProfile({
                  data: { age_group: ageGroup, country, gender },
                });
                toast.success("Profile saved.");
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Could not save profile.");
              } finally {
                setSavingProfile(false);
              }
            }}
          >
            <div>
              <label htmlFor="profile-age" className="form-label">
                Age group
              </label>
              <select
                id="profile-age"
                className="form-field"
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value)}
              >
                <option value="">Prefer not to say</option>
                <option value="Under 18">Under 18</option>
                <option value="18-24">18-24</option>
                <option value="25-34">25-34</option>
                <option value="35-44">35-44</option>
                <option value="45+">45+</option>
              </select>
            </div>
            <div>
              <label htmlFor="profile-country" className="form-label">
                Country
              </label>
              <input
                id="profile-country"
                className="form-field"
                placeholder="e.g. India, United States"
                maxLength={80}
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="profile-gender" className="form-label">
                Gender
              </label>
              <select
                id="profile-gender"
                className="form-field"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
              >
                <option value="">Prefer not to say</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Non-binary">Non-binary</option>
              </select>
            </div>
            <Button disabled={savingProfile}>
              {savingProfile ? "Saving..." : "Save profile"}
            </Button>
          </form>
        </section>
        <p className="text-xs text-muted-foreground flex gap-2 mt-9 items-center">
          <ShieldCheck size={15} />
          Your tasks, journal and streak are private.
        </p>
      </div>
    </main>
  );
}
