import { useEffect, useRef, useState } from "react";
import {
  Cake,
  Camera,
  CheckCheck,
  Flame,
  Globe,
  Languages,
  LockKeyhole,
  Mail,
  Megaphone,
  Pencil,
  Repeat2,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getMyProfile, saveMyProfile } from "@/lib/admin.functions";
import { APP_LANGUAGES, normalizeLanguage, setAppLanguage, type AppLanguage } from "@/lib/i18n";
import { useBundle } from "@/lib/store";
import { toDateStr } from "@/lib/upgrade";
import { useSession } from "./session";

function computeAge(birthDate?: string | null): number | null {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const [y, m, d] = birthDate.split("-").map(Number);
  if (!y || !m || !d) return null;
  const now = new Date();
  let age = now.getFullYear() - y;
  const diff = now.getMonth() + 1 - m;
  if (diff < 0 || (diff === 0 && now.getDate() < d)) age -= 1;
  return age >= 0 && age <= 120 ? age : null;
}

async function compressAvatar(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.addEventListener("load", () => resolve(el), { once: true });
      el.addEventListener("error", () => reject(new Error("Could not load image.")), { once: true });
      el.src = url;
    });
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not available.");
    const minDim = Math.min(img.width, img.height);
    const sx = (img.width - minDim) / 2;
    const sy = (img.height - minDim) / 2;
    ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function Profile() {
  const { user } = useSession();
  const bundle = useBundle();
  const fetchProfile = useServerFn(getMyProfile);
  const updateProfile = useServerFn(saveMyProfile);
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: profile } = useQuery({
    queryKey: ["my-profile", user?.id ?? null],
    queryFn: () => fetchProfile(),
    enabled: Boolean(user),
    staleTime: 60_000,
    retry: false,
  });

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [country, setCountry] = useState("");
  const [language, setLanguage] = useState<AppLanguage>("en");
  const [heardFrom, setHeardFrom] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name);
    setGender(profile.gender);
    setBirthDate(profile.birth_date);
    setCountry(profile.country);
    const norm = normalizeLanguage(profile.language);
    setLanguage(norm);
    setAppLanguage(norm);
    setHeardFrom(profile.heard_from);
    setAvatarUrl(profile.avatar_url);
  }, [profile]);

  const age = computeAge(birthDate);
  const languageLabel =
    APP_LANGUAGES.find((l) => l.code === language)?.label ?? "English";
  const initial = (fullName || user?.email || "U").slice(0, 1).toUpperCase();
  const completedTasks = bundle.tasks.filter((t) => t.done).length;
  const [today] = useState(() => toDateStr(new Date()));

  async function handleAvatarChange(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    setSaving(true);
    try {
      const compressed = await compressAvatar(file);
      setAvatarUrl(compressed);
      await updateProfile({
        data: {
          full_name: fullName,
          birth_date: birthDate,
          avatar_url: compressed,
          country,
          gender,
          language,
          heard_from: heardFrom,
        },
      });
      void queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      toast.success("Profile picture updated!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload picture.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="page max-w-4xl">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleAvatarChange(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <div className="border border-border bg-card rounded-2xl overflow-hidden shadow-xs">
        <div
          className="h-36 sm:h-44 relative"
          style={{
            background: "linear-gradient(110deg, var(--sidebar), var(--success), var(--primary))",
          }}
        >
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,white,transparent_60%)]" />
        </div>

        <div className="px-6 pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4 -mt-12 sm:-mt-14 mb-5 relative z-10">
            <div className="relative group">
              <div className="size-24 sm:size-28 rounded-full border-4 border-card bg-accent text-success grid place-items-center text-3xl font-bold overflow-hidden shadow-sm">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName || "Profile"}
                    className="size-full object-cover"
                  />
                ) : (
                  initial
                )}
              </div>
              <button
                type="button"
                title="Change profile picture"
                aria-label="Change profile picture"
                disabled={saving}
                onClick={() => fileRef.current?.click()}
                className="absolute bottom-1 right-1 size-8 rounded-full bg-background border border-border shadow-sm grid place-items-center hover:bg-accent transition-colors cursor-pointer"
              >
                <Camera size={14} />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                <Pencil size={14} />
                Edit profile
              </Button>
            </div>
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {fullName || "Your Name"}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">{user?.email}</p>
          </div>

          <div className="grid grid-cols-3 gap-3 my-6 py-4 border-y border-border">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-lg bg-accent text-success grid place-items-center shrink-0">
                <CheckCheck size={17} />
              </div>
              <div>
                <p className="text-lg font-semibold leading-none">{completedTasks}</p>
                <p className="text-xs text-muted-foreground mt-1">Tasks done</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-lg bg-accent text-success grid place-items-center shrink-0">
                <Repeat2 size={17} />
              </div>
              <div>
                <p className="text-lg font-semibold leading-none">{bundle.habits.length}</p>
                <p className="text-xs text-muted-foreground mt-1">Active habits</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-lg bg-accent text-success grid place-items-center shrink-0">
                <Flame size={17} />
              </div>
              <div>
                <p className="text-lg font-semibold leading-none">{bundle.goalStreaks.length}</p>
                <p className="text-xs text-muted-foreground mt-1">Goal streaks</p>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <InfoPill
              icon={Cake}
              label="Age"
              value={age !== null ? `${age} years old` : "Not set"}
            />
            <InfoPill icon={UserIcon} label="Gender" value={gender || "Not set"} />
            <InfoPill icon={Globe} label="Country" value={country || "Not set"} />
            <InfoPill icon={Languages} label="Language" value={languageLabel} />
            <InfoPill
              icon={Megaphone}
              label="Found Upgrade via"
              value={heardFrom || "Not set"}
            />
          </div>

          <div className="mt-6 pt-5 border-t border-border flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-lg bg-accent text-success grid place-items-center shrink-0">
                <LockKeyhole size={16} />
              </div>
              <div>
                <p className="text-sm font-medium">Password &amp; security</p>
                <p className="text-xs text-muted-foreground">
                  Send a verification link to {user?.email} to change your password.
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={sendingReset || !user?.email}
              onClick={async () => {
                if (!user?.email) return;
                setSendingReset(true);
                const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
                  redirectTo: `${window.location.origin}/reset-password`,
                });
                setSendingReset(false);
                if (error) {
                  toast.error(error.message);
                } else {
                  setResetSent(true);
                  toast.success("Password reset link sent to your email!");
                }
              }}
            >
              <Mail size={14} />
              {sendingReset
                ? "Sending..."
                : resetSent
                  ? "Resend reset link"
                  : "Change password"}
            </Button>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground flex gap-2 mt-6 items-center">
        <ShieldCheck size={15} />
        Your tasks, journal and streak are private.
      </p>

      {editing && (
        <Dialog open onOpenChange={(v) => !v && setEditing(false)}>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit profile</DialogTitle>
              <DialogDescription>
                Update your personal details and app language.
              </DialogDescription>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                setSaving(true);
                try {
                  setAppLanguage(language);
                  await updateProfile({
                    data: {
                      full_name: fullName,
                      birth_date: birthDate,
                      avatar_url: avatarUrl,
                      country,
                      gender,
                      language,
                      heard_from: heardFrom,
                      onboarding_completed: true,
                    },
                  });
                  void queryClient.invalidateQueries({ queryKey: ["my-profile"] });
                  toast.success("Profile updated!");
                  setEditing(false);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Could not save profile.");
                } finally {
                  setSaving(false);
                }
              }}
            >
              <div className="flex items-center gap-4 pb-2">
                <div className="size-16 rounded-full bg-accent text-success grid place-items-center text-xl font-bold overflow-hidden shrink-0">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Avatar" className="size-full object-cover" />
                  ) : (
                    initial
                  )}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                >
                  <Camera size={14} />
                  Upload photo
                </Button>
              </div>
              <div>
                <label htmlFor="edit-name" className="form-label">
                  Name
                </label>
                <input
                  id="edit-name"
                  className="form-field"
                  placeholder="e.g. John"
                  maxLength={100}
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-gender" className="form-label">
                    Gender
                  </label>
                  <select
                    id="edit-gender"
                    className="form-field"
                    required
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                  >
                    <option value="" disabled>
                      Select gender
                    </option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-dob" className="form-label">
                    Date of birth
                  </label>
                  <input
                    id="edit-dob"
                    type="date"
                    className="form-field"
                    min="1920-01-01"
                    max={today}
                    required
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-country" className="form-label">
                    Country
                  </label>
                  <input
                    id="edit-country"
                    className="form-field"
                    placeholder="e.g. India, USA"
                    maxLength={80}
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="edit-lang" className="form-label">
                    App language
                  </label>
                  <select
                    id="edit-lang"
                    className="form-field"
                    required
                    value={language}
                    onChange={(e) => {
                      const next = normalizeLanguage(e.target.value);
                      setLanguage(next);
                      setAppLanguage(next);
                    }}
                  >
                    {APP_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="edit-heard" className="form-label">
                  Where did you hear about Upgrade?
                </label>
                <select
                  id="edit-heard"
                  className="form-field"
                  required
                  value={heardFrom}
                  onChange={(e) => setHeardFrom(e.target.value)}
                >
                  <option value="" disabled>
                    Select an option
                  </option>
                  <option value="Instagram">Instagram</option>
                  <option value="YouTube">YouTube</option>
                  <option value="X">X</option>
                  <option value="Reddit">Reddit</option>
                  <option value="TikTok">TikTok</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <Button className="w-full" disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </main>
  );
}

function InfoPill({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof UserIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-2.5">
      <Icon size={16} className="text-muted-foreground shrink-0" />
      <div className="min-w-0">
        <p className="text-[11px] text-muted-foreground">{label}</p>
        <p className="text-sm font-medium truncate">{value}</p>
      </div>
    </div>
  );
}
