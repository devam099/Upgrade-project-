import { daysBetween, habitScheduledOn, type HabitLike } from "./upgrade";

/** Count consecutive completed scheduled days; today can remain unfinished until tomorrow. */
export function goalStreakStats(dates: string[], today: string, habit?: HabitLike) {
  const completed = new Set(dates.filter((date) => date <= today && (!habit || habitScheduledOn(habit, date))));
  const first = [...completed].toSorted()[0];
  if (!first) return { current: 0, best: 0, total: 0 };
  let run = 0;
  let best = 0;
  for (const date of daysBetween(first, today)) {
    if (habit && !habitScheduledOn(habit, date)) continue;
    if (completed.has(date)) {
      run++;
      best = Math.max(best, run);
    } else if (date !== today) {
      run = 0;
    }
  }
  return { current: run, best, total: completed.size };
}

export function goalCompletionDates(
  streak: { id: string; habit_id: string | null },
  checkins: { goal_streak_id: string; date: string }[],
  tasks: { habit_id: string | null; date: string; done: boolean }[],
) {
  return streak.habit_id
    ? tasks.filter((task) => task.habit_id === streak.habit_id && task.done).map((task) => task.date)
    : checkins.filter((checkin) => checkin.goal_streak_id === streak.id).map((checkin) => checkin.date);
}