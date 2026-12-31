import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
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
import { toDateStr } from "@/lib/upgrade";
import { useSession } from "./session";

const HEARD_OPTIONS = ["Instagram", "YouTube", "X", "Reddit", "TikTok", "Other"] as const;

export function OnboardingModal({ suppress }: { suppress: boolean }) {
  const { user } = useSession();
  const fetchProfile = useServerFn(getMyProfile);
  const saveProfile = useServerFn(saveMyProfile);
  const queryClient = useQueryClient();

  const { data: profile } = useQuery({
    queryKey: ["my-profile", user?.id ?? null],
    queryFn: () => fetchProfile(),
    enabled: Boolean(user),
    staleTime: 60_000,
    retry: false,
  });

  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState("");
  const [country, setCountry] = useState("");
  const [language, setLanguage] = useState<AppLanguage>("en");
  const [birthDate, setBirthDate] = useState("");
  const [heardFrom, setHeardFrom] = useState("");

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name || "");
    setGender(profile.gender || "");
    setCountry(profile.country || "");
    const normalized = normalizeLanguage(profile.language);
    setLanguage(normalized);
    setAppLanguage(normalized);
    setBirthDate(profile.birth_date || "");
    setHeardFrom(profile.heard_from || "");
  }, [profile]);

  const mutate = useMutation({
    mutationFn: (payload: {
      full_name: string;
      birth_date: string;
      country: string;
      gender: string;
      language: AppLanguage;
      heard_from: string;
      onboarding_completed?: boolean;
    }) => saveProfile({ data: payload }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["my-profile"] });
    },
    onError: (e) => toast.error(e.message),
  });

  const [today] = useState(() => toDateStr(new Date()));

  const needsOnboarding =
    Boolean(profile) &&
    (!profile?.onboarding_completed ||
      !profile.full_name.trim() ||
      !profile.gender.trim() ||
      !profile.birth_date.trim() ||
      !profile.country.trim() ||
      !profile.heard_from.trim());

  const show = Boolean(user && !suppress && needsOnboarding);
  if (!show) return null;

  return (
    <Dialog open>
      <DialogContent
        className="max-h-[90vh] overflow-y-auto [&>button:last-child]:hidden"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Complete your profile</DialogTitle>
          <DialogDescription>
            Please fill in these details to continue into your Upgrade workspace.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setAppLanguage(language);
            mutate.mutate(
              {
                full_name: fullName,
                gender,
                country,
                language,
                birth_date: birthDate,
                heard_from: heardFrom,
                onboarding_completed: true,
              },
              { onSuccess: () => toast.success("Welcome to Upgrade!") },
            );
          }}
        >
          <div>
            <label className="form-label" htmlFor="onboard-name">
              Your name
            </label>
            <input
              id="onboard-name"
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
              <label className="form-label" htmlFor="onboard-gender">
                Gender
              </label>
              <select
                id="onboard-gender"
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
              <label className="form-label" htmlFor="onboard-dob">
                Date of birth
              </label>
              <input
                id="onboard-dob"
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
              <label className="form-label" htmlFor="onboard-country">
                Country
              </label>
              <input
                id="onboard-country"
                className="form-field"
                placeholder="e.g. India, USA"
                maxLength={80}
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label" htmlFor="onboard-lang">
                App language
              </label>
              <select
                id="onboard-lang"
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
            <label className="form-label" htmlFor="onboard-heard">
              Where did you hear about Upgrade?
            </label>
            <select
              id="onboard-heard"
              className="form-field"
              required
              value={heardFrom}
              onChange={(e) => setHeardFrom(e.target.value)}
            >
              <option value="" disabled>
                Select an option
              </option>
              {HEARD_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" className="w-full" disabled={mutate.isPending}>
            {mutate.isPending ? "Saving..." : "Continue to Upgrade"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
