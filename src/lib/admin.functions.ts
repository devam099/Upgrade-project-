import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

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
  supabase: Parameters<Parameters<typeof createServerFn>[0] extends never ? never : never> extends never
    ? any
    : never,
  claims: Record<string, unknown>,
): Promise<"owner" | "admin"> {
  const email = typeof claims["email"] === "string" ? claims["email"].trim().toLowerCase() : "";
  if (!email) throw new Error("Forbidden: Verified email required for admin access.");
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

function countBy(values: string[]) {
  const counts = new Map<string, number>();
  for (const raw of values) {
    const label = raw.trim() || "Not specified";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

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
    return { role: data.role as "owner" | "admin" };
  });

export const getMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("user_profiles")
      .select("age_group, country, gender")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) return { age_group: "", country: "", gender: "" };
    return {
      age_group: data?.age_group ?? "",
      country: data?.country ?? "",
      gender: data?.gender ?? "",
    };
  });

const profileInput = z.object({
  age_group: z.string().trim().max(40),
  country: z.string().trim().max(80),
  gender: z.string().trim().max(40),
});

export const saveMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => profileInput.parse(d))
  .handler(async ({ data, context }) => {
    const email =
      typeof context.claims["email"] === "string" ? context.claims["email"].trim() : "";
    const { error } = await context.supabase.from("user_profiles").upsert(
      {
        user_id: context.userId,
        email,
        age_group: data.age_group,
        country: data.country,
        gender: data.gender,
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
        byAgeGroup: countBy(profiles.map((p) => p.age_group)),
        byCountry: countBy(profiles.map((p) => p.country)),
        byGender: countBy(profiles.map((p) => p.gender)),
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
