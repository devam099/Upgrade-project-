import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

const id = z.string().uuid();
const httpUrl = z
  .string()
  .trim()
  .url()
  .refine((x) => /^https?:\/\//.test(x), "Must be an http(s) URL");
const imageOrPath = z
  .string()
  .trim()
  .min(1)
  .max(1000)
  .refine((x) => /^https?:\/\//.test(x) || x.startsWith("/"), "Must be an image URL or /path");

async function resolveAdminRole(
  supabase: SupabaseClient<Database>,
  claims: Record<string, unknown>,
): Promise<"owner" | "admin"> {
  const email = typeof claims["email"] === "string" ? claims["email"].trim().toLowerCase() : "";
  const verified = claims["email_verified"];
  if (!email || verified === false) {
    throw new Error("Forbidden: Verified email required for admin access.");
  }
  const { data, error } = await supabase
    .from("app_roles")
    .select("role")
    .ilike("email", email)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (data?.role !== "owner" && data?.role !== "admin") {
    throw new Error("Forbidden: Admin access required.");
  }
  return data.role;
}

function countBy(values: Array<string | null | undefined>) {
  const counts = new Map<string, number>();
  for (const raw of values) {
    const label = (raw ?? "").trim() || "Not specified";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .toSorted((a, b) => b.count - a.count);
}

function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === "localhost" ||
    h.endsWith(".localhost") ||
    h.endsWith(".local") ||
    h === "127.0.0.1" ||
    h === "::1" ||
    h === "0.0.0.0"
  ) {
    return true;
  }
  if (h.startsWith("10.") || h.startsWith("192.168.") || h.startsWith("169.254.")) return true;
  const m172 = h.match(/^172\.(\d+)\./);
  if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return true;
  return false;
}

function decodeHtml(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMeta(html: string, keys: string[]): string {
  const metas = html.match(/<meta\s+[^>]*>/gi) ?? [];
  for (const tag of metas) {
    const attrs: Record<string, string> = {};
    const re = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(tag)) !== null) {
      const k = m[1]?.toLowerCase();
      const v = m[2] ?? m[3] ?? m[4] ?? "";
      if (k) attrs[k] = v;
    }
    const prop = (attrs["property"] ?? attrs["name"] ?? "").toLowerCase();
    if (keys.includes(prop) && attrs["content"]) {
      return decodeHtml(attrs["content"]);
    }
  }
  return "";
}

function splitHeadline(title: string): { top: string; bottom: string } {
  const clean = title.trim();
  if (clean.length <= 32) return { top: clean, bottom: "" };
  const words = clean.split(/\s+/);
  const mid = Math.ceil(words.length / 2);
  return {
    top: words.slice(0, mid).join(" ").slice(0, 120),
    bottom: words.slice(mid).join(" ").slice(0, 120),
  };
}

export const fetchLinkPreview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ url: httpUrl }).parse(d))
  .handler(async ({ data, context }) => {
    await resolveAdminRole(context.supabase, context.claims);
    const parsed = new URL(data.url);
    if (isBlockedHost(parsed.hostname)) {
      throw new Error("Local or private URLs are not allowed.");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let res: Response;
    try {
      res = await fetch(parsed.toString(), {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; UpgradeBot/1.0)",
          Accept: "text/html,application/xhtml+xml",
        },
      });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) throw new Error(`Could not fetch link (HTTP ${res.status}).`);

    const html = (await res.text()).slice(0, 250_000);
    const finalUrl = res.url || parsed.toString();
    const host = new URL(finalUrl).hostname.replace(/^www\./, "");

    const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
    const rawTitle =
      extractMeta(html, ["og:title", "twitter:title"]) || decodeHtml(titleTag) || host;
    const rawDesc = extractMeta(html, ["og:description", "twitter:description", "description"]);
    const rawImg = extractMeta(html, ["og:image", "twitter:image", "twitter:image:src"]);
    const siteName = extractMeta(html, ["og:site_name"]) || host;
    const author = extractMeta(html, ["author", "article:author"]);

    let resolvedImg = "/export-assets/socrates.jpg";
    if (rawImg) {
      try {
        resolvedImg = new URL(rawImg, finalUrl).toString();
      } catch {
        // Keep fallback image
      }
    }

    const { top, bottom } = splitHeadline(rawTitle);
    const subtext = rawDesc.slice(0, 220);
    const linkLabel =
      siteName && !rawTitle.toLowerCase().includes(siteName.toLowerCase())
        ? `${rawTitle} · ${siteName}`.slice(0, 160)
        : rawTitle.slice(0, 160);

    return {
      kicker: siteName.toUpperCase().slice(0, 80) || "FEATURED READ",
      headline_top: top,
      headline_bottom: bottom,
      subtext,
      image_url: resolvedImg,
      artwork_title: siteName.slice(0, 120),
      artwork_artist: author.slice(0, 120),
      link_label: linkLabel,
      link_url: finalUrl,
    };
  });

export const getMyRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const email =
      typeof context.claims["email"] === "string"
        ? context.claims["email"].trim().toLowerCase()
        : "";
    if (!email) return { role: null as "owner" | "admin" | null };
    const { data, error } = await context.supabase
      .from("app_roles")
      .select("role")
      .ilike("email", email)
      .maybeSingle();
    if (error || (data?.role !== "owner" && data?.role !== "admin")) {
      return { role: null as "owner" | "admin" | null };
    }
    return { role: data.role };
  });

function ageFromBirthDate(birthDate?: string | null): number | null {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const [y, m, d] = birthDate.split("-").map(Number);
  if (!y || !m || !d) return null;
  const now = new Date();
  let age = now.getFullYear() - y;
  const monthDiff = now.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < d)) age -= 1;
  return age >= 0 && age <= 120 ? age : null;
}

function bucketAgeGroup(birthDate?: string | null, fallbackGroup = ""): string {
  const age = ageFromBirthDate(birthDate);
  if (age === null) return fallbackGroup;
  if (age < 18) return "Under 18";
  if (age <= 24) return "18-24";
  if (age <= 34) return "25-34";
  if (age <= 44) return "35-44";
  return "45+";
}

export const getMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("user_profiles")
      .select(
        "full_name, age_group, birth_date, avatar_url, country, gender, language, heard_from, onboarding_completed",
      )
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) {
      return {
        full_name: "",
        age_group: "",
        birth_date: "",
        avatar_url: "",
        country: "",
        gender: "",
        language: "en",
        heard_from: "",
        onboarding_completed: true,
      };
    }
    return {
      full_name: data?.full_name ?? "",
      age_group: data?.age_group ?? "",
      birth_date: data?.birth_date ?? "",
      avatar_url: data?.avatar_url ?? "",
      country: data?.country ?? "",
      gender: data?.gender ?? "",
      language: data?.language ?? "en",
      heard_from: data?.heard_from ?? "",
      onboarding_completed: data?.onboarding_completed ?? false,
    };
  });

const profileInput = z.object({
  full_name: z.string().trim().max(100),
  birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")),
  avatar_url: z
    .string()
    .max(350_000)
    .refine(
      (x) =>
        x === "" ||
        x.startsWith("data:image/jpeg;base64,") ||
        x.startsWith("data:image/png;base64,") ||
        x.startsWith("data:image/webp;base64,") ||
        x.startsWith("https://"),
      "Invalid avatar format",
    )
    .optional(),
  country: z.string().trim().max(80),
  gender: z.string().trim().max(40),
  language: z.enum(["en", "zh", "hi", "es"]),
  heard_from: z.string().trim().max(40),
  onboarding_completed: z.boolean().optional(),
});

export const saveMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => profileInput.parse(d))
  .handler(async ({ data, context }) => {
    if (data.onboarding_completed) {
      if (
        !data.full_name.trim() ||
        !data.gender.trim() ||
        !data.birth_date.trim() ||
        !data.country.trim() ||
        !data.heard_from.trim()
      ) {
        throw new Error("Please complete all required profile fields.");
      }
    }
    const derivedAgeGroup = bucketAgeGroup(data.birth_date);
    const email =
      typeof context.claims["email"] === "string" ? context.claims["email"].trim() : "";
    const { error } = await context.supabase.from("user_profiles").upsert(
      {
        user_id: context.userId,
        email,
        full_name: data.full_name,
        birth_date: data.birth_date || null,
        age_group: derivedAgeGroup,
        ...(data.avatar_url !== undefined ? { avatar_url: data.avatar_url } : {}),
        country: data.country,
        gender: data.gender,
        language: data.language,
        heard_from: data.heard_from,
        ...(data.onboarding_completed !== undefined
          ? { onboarding_completed: data.onboarding_completed }
          : {}),
        last_seen_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getAdminDashboard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const myRole = await resolveAdminRole(context.supabase, context.claims);
    const [cardsRes, rolesRes, profilesRes] = await Promise.all([
      context.supabase.from("featured_cards").select("*").order("created_at", { ascending: false }),
      context.supabase.from("app_roles").select("*").order("created_at"),
      context.supabase
        .from("user_profiles")
        .select("*")
        .order("last_seen_at", { ascending: false })
        .limit(1000),
    ]);
    if (cardsRes.error) throw new Error(cardsRes.error.message);
    if (rolesRes.error) throw new Error(rolesRes.error.message);
    if (profilesRes.error) throw new Error(profilesRes.error.message);

    const profiles = profilesRes.data ?? [];
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const activeLast7Days = profiles.filter(
      (p) => Date.parse(p.last_seen_at) >= sevenDaysAgo,
    ).length;

    return {
      myRole,
      cards: cardsRes.data ?? [],
      admins: rolesRes.data ?? [],
      analytics: {
        totalUsers: profiles.length,
        activeLast7Days,
        byAgeGroup: countBy(profiles.map((p) => bucketAgeGroup(p.birth_date, p.age_group))),
        byCountry: countBy(profiles.map((p) => p.country)),
        byGender: countBy(profiles.map((p) => p.gender)),
        byLanguage: countBy(profiles.map((p) => p.language)),
        byHeardFrom: countBy(profiles.map((p) => p.heard_from)),
        recentUsers: profiles.slice(0, 50),
      },
    };
  });

const adminCommandSchema = z.discriminatedUnion("op", [
  z.object({
    op: z.literal("card.save"),
    id: id.optional(),
    kicker: z.string().trim().min(1).max(80),
    headline_top: z.string().trim().min(1).max(120),
    headline_bottom: z.string().trim().max(120),
    subtext: z.string().trim().max(300),
    image_url: imageOrPath,
    artwork_title: z.string().trim().max(120),
    artwork_artist: z.string().trim().max(120),
    artwork_source: httpUrl.nullable(),
    link_label: z.string().trim().min(1).max(160),
    link_url: httpUrl,
    is_sponsored: z.boolean(),
    is_active: z.boolean(),
  }),
  z.object({
    op: z.literal("card.toggle"),
    id,
    is_active: z.boolean(),
  }),
  z.object({
    op: z.literal("card.delete"),
    id,
  }),
  z.object({
    op: z.literal("role.add"),
    email: z.string().trim().email().max(200),
  }),
  z.object({
    op: z.literal("role.remove"),
    id,
  }),
]);

export type AdminCommand = z.infer<typeof adminCommandSchema>;

export const adminCommand = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => adminCommandSchema.parse(d))
  .handler(async ({ data: d, context }) => {
    const myRole = await resolveAdminRole(context.supabase, context.claims);
    const db = context.supabase;
    let result;
    switch (d.op) {
      case "card.save": {
        const values = {
          kicker: d.kicker,
          headline_top: d.headline_top,
          headline_bottom: d.headline_bottom,
          subtext: d.subtext,
          image_url: d.image_url,
          artwork_title: d.artwork_title,
          artwork_artist: d.artwork_artist,
          artwork_source: d.artwork_source,
          link_label: d.link_label,
          link_url: d.link_url,
          is_sponsored: d.is_sponsored,
          is_active: d.is_active,
        };
        result = d.id
          ? await db.from("featured_cards").update(values).eq("id", d.id)
          : await db.from("featured_cards").insert(values);
        break;
      }
      case "card.toggle":
        result = await db.from("featured_cards").update({ is_active: d.is_active }).eq("id", d.id);
        break;
      case "card.delete":
        result = await db.from("featured_cards").delete().eq("id", d.id);
        break;
      case "role.add": {
        if (myRole !== "owner") throw new Error("Only the main owner can add administrators.");
        result = await db
          .from("app_roles")
          .insert({ email: d.email.toLowerCase(), role: "admin" });
        break;
      }
      case "role.remove": {
        if (myRole !== "owner") throw new Error("Only the main owner can remove administrators.");
        const target = await db.from("app_roles").select("role").eq("id", d.id).single();
        if (target.error) throw new Error(target.error.message);
        if (target.data.role === "owner") {
          throw new Error("The main owner cannot be removed.");
        }
        result = await db.from("app_roles").delete().eq("id", d.id).eq("role", "admin");
        break;
      }
    }
    if (result.error) throw new Error(result.error.message);
    return { ok: true };
  });
