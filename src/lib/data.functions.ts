import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { addDays } from "@/lib/upgrade";
const id = z.string().uuid();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const title = z.string().trim().min(1).max(300);
const amount = z.number().int().positive();
const appUrl = z
  .string()
  .url()
  .refine((x) => /^https?:\/\//.test(x))
  .nullable();
export const getBundle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ today: date }).parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const since = addDays(data.today, -180);
    const email =
      typeof context.claims["email"] === "string" ? context.claims["email"].trim() : "";
    try {
      await db.from("user_profiles").upsert(
        {
          user_id: context.userId,
          ...(email ? { email } : {}),
          last_seen_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
    } catch {
      // Ignore if user_profiles migration has not been applied yet.
    }
    const prepared = await db.rpc("prepare_day", { p_date: data.today });
    if (prepared.error) throw new Error(prepared.error.message);
    const tasks: import("@/integrations/supabase/types").Tables<"tasks">[] = [];
    for (let offset = 0; ; offset += 1000) {
      const r = await db
        .from("tasks")
        .select("*")
        .gte("date", since)
        .order("date", { ascending: false })
        .order("id")
        .range(offset, offset + 999);
      if (r.error) throw new Error(r.error.message);
      tasks.push(...r.data);
      if (r.data.length < 1000) break;
    }
    const [habits, targets, journal, streak, goalStreaks, checkins] = await Promise.all([
      db.from("habits").select("*").order("created_at").limit(1000),
      db.from("weekly_targets").select("*").order("created_at").limit(1000),
      db
        .from("journal_entries")
        .select("*")
        .gte("entry_date", since)
        .order("entry_date", { ascending: false })
        .limit(1000),
      db.from("streak_events").select("*").order("at").limit(1000),
      db.from("goal_streaks").select("*").order("created_at").limit(1000),
      db.from("streak_checkins").select("*").gte("date", since).order("date").limit(1000),
    ]);
    for (const r of [habits, targets, journal, streak, goalStreaks, checkins])
      if (r.error) throw new Error(r.error.message);
    const photoPaths = (journal.data ?? [])
      .flatMap((e) => e.photos)
      .filter((p) => p.startsWith(`${context.userId}/`));
    const signed = photoPaths.length
      ? await db.storage.from("journal-photos").createSignedUrls(photoPaths, 3600)
      : null;
    if (signed?.error) throw new Error(signed.error.message);
    return {
      tasks,
      habits: habits.data ?? [],
      targets: targets.data ?? [],
      journal: journal.data ?? [],
      streak: streak.data ?? [],
      goalStreaks: goalStreaks.data ?? [],
      checkins: checkins.data ?? [],
      photos: Object.fromEntries((signed?.data ?? []).map((p) => [p.path, p.signedUrl])),
      userId: context.userId,
    };
  });
const command = z.discriminatedUnion("op", [
  z.object({ op: z.literal("goalStreak.save"), id: id.optional(), create: z.boolean().optional(), title, habit_id: id.nullable() }),
  z.object({ op: z.literal("goalStreak.delete"), id }),
  z.object({ op: z.literal("goalStreak.check"), id, date, done: z.boolean() }),
  z.object({ op: z.literal("habit.check"), id, date, done: z.boolean() }),
  z.object({
    op: z.literal("task.add"),
    id: id.optional(),
    title,
    date,
    target_id: id.nullable(),
    amount,
    app_url: appUrl,
  }),
  z.object({ op: z.literal("task.toggle"), id, done: z.boolean() }),
  z.object({ op: z.literal("task.move"), id, date }),
  z.object({ op: z.literal("task.delete"), id }),
  z.object({
    op: z.literal("target.save"),
    id: id.optional(),
    create: z.boolean().optional(),
    title,
    goal: amount,
    unit: z.string().max(40),
  }),
  z.object({ op: z.literal("target.delete"), id }),
  z.object({
    op: z.literal("habit.save"),
    id: id.optional(),
    create: z.boolean().optional(),
    title,
    weekdays: z.array(z.number().int().min(0).max(6)).min(1),
    start_date: date,
    end_date: date.nullable(),
    target_id: id.nullable(),
    amount,
  }),
  z.object({ op: z.literal("habit.delete"), id }),
  z.object({
    op: z.literal("journal.save"),
    id: id.optional(),
    create: z.boolean().optional(),
    title: z.string().max(300),
    body: z.string().max(100000),
    entry_date: date,
    photos: z.array(z.string()).max(12),
  }),
  z.object({ op: z.literal("journal.delete"), id }),
  z.object({
    op: z.literal("streak.add"),
    kind: z.enum(["start", "reset"]),
    note: z.string().max(2000),
  }),
]);
export type Command = z.infer<typeof command>;
export const saveCommand = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => command.parse(d))
  .handler(async ({ data: d, context: c }) => {
    const db = c.supabase;
    let result;
    switch (d.op) {
      case "goalStreak.save": {
        const values = { title: d.title, habit_id: d.habit_id };
        result =
          d.id && !d.create
            ? await db.from("goal_streaks").update(values).eq("id", d.id)
            : await db
                .from("goal_streaks")
                .upsert(
                  { ...values, ...(d.id ? { id: d.id } : {}), user_id: c.userId },
                  { onConflict: "id", ignoreDuplicates: true },
                );
        break;
      }
      case "goalStreak.delete":
        result = await db.from("goal_streaks").delete().eq("id", d.id);
        break;
      case "goalStreak.check":
        result = d.done
          ? await db.from("streak_checkins").upsert({ user_id: c.userId, goal_streak_id: d.id, date: d.date }, { onConflict: "goal_streak_id,date", ignoreDuplicates: true })
          : await db.from("streak_checkins").delete().eq("goal_streak_id", d.id).eq("date", d.date);
        break;
      case "habit.check": {
        const habit = await db
          .from("habits")
          .select("id, title, target_id, amount")
          .eq("id", d.id)
          .single();
        if (habit.error) throw new Error(habit.error.message);
        const existing = await db
          .from("tasks")
          .select("id")
          .eq("habit_id", d.id)
          .eq("date", d.date)
          .maybeSingle();
        if (existing.error) throw new Error(existing.error.message);
        if (existing.data) {
          result = await db.from("tasks").update({ done: d.done }).eq("id", existing.data.id);
        } else if (d.done) {
          result = await db.from("tasks").insert({
            user_id: c.userId,
            title: habit.data.title,
            date: d.date,
            done: true,
            habit_id: habit.data.id,
            target_id: habit.data.target_id,
            amount: habit.data.amount,
          });
        } else {
          return { ok: true };
        }
        break;
      }
      case "task.add":
        result = await db
          .from("tasks")
          .upsert(
            {
              ...(d.id ? { id: d.id } : {}),
              user_id: c.userId,
              title: d.title,
              date: d.date,
              target_id: d.target_id,
              amount: d.amount,
              app_url: d.app_url,
            },
            { onConflict: "id", ignoreDuplicates: true },
          );
        break;
      case "task.toggle":
        result = await db.from("tasks").update({ done: d.done }).eq("id", d.id);
        break;
      case "task.move":
        result = await db
          .from("tasks")
          .update({ date: d.date, carried: true, habit_id: null })
          .eq("id", d.id);
        break;
      case "task.delete":
        result = await db.from("tasks").delete().eq("id", d.id);
        break;
      case "target.save": {
        const v = { title: d.title, goal: d.goal, unit: d.unit };
        result =
          d.id && !d.create
            ? await db.from("weekly_targets").update(v).eq("id", d.id)
            : await db
                .from("weekly_targets")
                .upsert(
                  { ...v, ...(d.id ? { id: d.id } : {}), user_id: c.userId },
                  { onConflict: "id", ignoreDuplicates: true },
                );
        break;
      }
      case "target.delete":
        result = await db.from("weekly_targets").delete().eq("id", d.id);
        break;
      case "habit.save": {
        if (d.end_date && d.end_date < d.start_date)
          throw new Error("End date must follow start date.");
        const v = {
          title: d.title,
          weekdays: d.weekdays,
          start_date: d.start_date,
          end_date: d.end_date,
          target_id: d.target_id,
          amount: d.amount,
        };
        result =
          d.id && !d.create
            ? await db.from("habits").update(v).eq("id", d.id)
            : await db
                .from("habits")
                .upsert(
                  { ...v, ...(d.id ? { id: d.id } : {}), user_id: c.userId },
                  { onConflict: "id", ignoreDuplicates: true },
                );
        break;
      }
      case "habit.delete":
        result = await db.from("habits").delete().eq("id", d.id);
        break;
      case "journal.save": {
        if (d.photos.some((p) => !p.startsWith(`${c.userId}/`)))
          throw new Error("Photo does not belong to you.");
        const v = { title: d.title, body: d.body, entry_date: d.entry_date, photos: d.photos };
        result =
          d.id && !d.create
            ? await db.from("journal_entries").update(v).eq("id", d.id)
            : await db
                .from("journal_entries")
                .upsert(
                  { ...v, ...(d.id ? { id: d.id } : {}), user_id: c.userId },
                  { onConflict: "id", ignoreDuplicates: true },
                );
        break;
      }
      case "journal.delete": {
        const row = await db.from("journal_entries").select("photos").eq("id", d.id).single();
        if (row.error) throw new Error(row.error.message);
        result = await db.from("journal_entries").delete().eq("id", d.id);
        if (!result.error && row.data.photos.length)
          await db.storage.from("journal-photos").remove(row.data.photos);
        break;
      }
      case "streak.add":
        result = await db
          .from("streak_events")
          .insert({ user_id: c.userId, kind: d.kind, note: d.note });
        break;
    }
    if (result.error) throw new Error(result.error.message);
    return { ok: true };
  });
