// Pure date/progress rules for Upgrade (no I/O), covered by src/test/upgrade.test.ts.

export function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDateStr(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function addDays(s: string, n: number): string {
  const d = parseDateStr(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

/** Week runs Monday..Sunday. Returns [start, end] inclusive. */
export function weekRange(s: string): [string, string] {
  const d = parseDateStr(s);
  const offset = (d.getDay() + 6) % 7;
  const start = addDays(s, -offset);
  return [start, addDays(start, 6)];
}

export function monthRange(s: string): [string, string] {
  const d = parseDateStr(s);
  const start = new Date(d.getFullYear(), d.getMonth(), 1);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return [toDateStr(start), toDateStr(end)];
}

export function daysBetween(a: string, b: string): string[] {
  const out: string[] = [];
  for (let cur = a; cur <= b; cur = addDays(cur, 1)) out.push(cur);
  return out;
}

export interface HabitLike {
  weekdays: number[];
  start_date: string;
  end_date: string | null;
}

/** weekdays use JS numbering: 0 = Sunday. */
export function habitScheduledOn(h: HabitLike, date: string): boolean {
  if (date < h.start_date) return false;
  if (h.end_date && date > h.end_date) return false;
  return h.weekdays.includes(parseDateStr(date).getDay());
}

export interface TaskLike {
  date: string;
  done: boolean;
  target_id: string | null;
  amount: number;
}

/** Sum of amounts of done tasks linked to the target inside the week of `date`. */
export function weeklyProgress(tasks: TaskLike[], targetId: string, date: string): number {
  const [s, e] = weekRange(date);
  return tasks
    .filter((t) => t.done && t.target_id === targetId && t.date >= s && t.date <= e)
    .reduce((sum, t) => sum + t.amount, 0);
}

export function completionRate(tasks: Pick<TaskLike, "done">[]): number {
  if (tasks.length === 0) return 0;
  return Math.round((tasks.filter((t) => t.done).length / tasks.length) * 100);
}

export interface StreakEvent {
  kind: "start" | "reset";
  at: string;
}

const DAY = 86_400_000;

/** Whole days since the latest start/reset, and the best run ever. */
export function streakStats(events: StreakEvent[], now: Date): { current: number; best: number } {
  const sorted = events.toSorted((a, b) => a.at.localeCompare(b.at));
  if (sorted.length === 0) return { current: 0, best: 0 };
  let best = 0;
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const cur = sorted[i];
    if (prev && cur)
      best = Math.max(best, Math.floor((Date.parse(cur.at) - Date.parse(prev.at)) / DAY));
  }
  const last = sorted[sorted.length - 1];
  const current = last ? Math.max(0, Math.floor((now.getTime() - Date.parse(last.at)) / DAY)) : 0;
  return { current, best: Math.max(best, current) };
}

/** Background index that changes every 30 minutes. */
export function backgroundIndex(nowMs: number, count: number): number {
  return Math.floor(nowMs / (30 * 60_000)) % count;
}
