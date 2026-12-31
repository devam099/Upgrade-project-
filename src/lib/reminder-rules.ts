const DAY_MS = 24 * 60 * 60 * 1000;
const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

/** Reminders repeat every six hours and exclude completed or future tasks. */
export function reminderDue(
  task: { done: boolean; date: string; created_at: string },
  today: string,
  now: number,
  lastSent: number | null,
): boolean {
  if (task.done || task.date > today) return false;
  const last = lastSent ?? Date.parse(task.created_at);
  return Number.isFinite(last) && now - last >= 6 * 60 * 60 * 1000;
}

/** Returns how many days an unfinished task has been pushed/delayed, or 0 if not pushed. */
export function pushedDays(
  task: { done: boolean; carried?: boolean; date: string; created_at: string },
  today: string,
): number {
  if (task.done) return 0;
  const createdDay = task.created_at.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(createdDay) || !/^\d{4}-\d{2}-\d{2}$/.test(today)) return 0;
  const createdMs = Date.parse(`${createdDay}T00:00:00Z`);
  const todayMs = Date.parse(`${today}T00:00:00Z`);
  if (!Number.isFinite(createdMs) || !Number.isFinite(todayMs)) return 0;
  const ageDays = Math.floor((todayMs - createdMs) / DAY_MS);
  if (ageDays <= 7) return 0;
  if (task.carried || task.date < today) return ageDays;
  return 0;
}

/** Builds a normal or sarcastic reminder message when a task is pushed more than 7 days. */
export function taskReminderContent(
  task: { title: string; done: boolean; carried?: boolean; date: string; created_at: string },
  today: string,
): { title: string; body: string; sarcastic: boolean } {
  const days = pushedDays(task, today);
  if (days > 7) {
    const quips = [
      `"${task.title}" has been pushed for ${days} days. At this point it's a museum piece—maybe today?`,
      `Day ${days} of pretending "${task.title}" will happen tomorrow. Surprise yourself and tick it off.`,
      `Still postponing "${task.title}" after ${days} days? Even a sloth would have finished by now.`,
    ];
    return {
      title: "Upgrade · Friendly Roast",
      body: quips[days % quips.length] ?? quips[0]!,
      sarcastic: true,
    };
  }
  return {
    title: "Upgrade",
    body: `Time for ${task.title}`,
    sarcastic: false,
  };
}

/** End-of-day reminder to log in and tick off completed tasks (after 20:00 local/UTC, once per day). */
export function endOfDayReminderDue(
  nowDate: Date,
  lastSentDay: string | null,
  today: string,
): boolean {
  if (nowDate.getHours() < 20) return false;
  return lastSentDay !== today;
}

/** 12-hour check-in reminder to add tasks or mark off completed tasks. */
export function twelveHourCheckinDue(now: number, lastSent: number | null): boolean {
  if (lastSent === null) return true;
  return Number.isFinite(lastSent) && now - lastSent >= TWELVE_HOURS_MS;
}
