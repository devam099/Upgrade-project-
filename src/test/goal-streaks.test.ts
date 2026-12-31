import { describe, expect, it } from "vitest";
import { goalCompletionDates, goalStreakStats } from "@/lib/goal-streaks";

describe("multiple goal streaks", () => {
  it("keeps pushups and reading completions separate", () => {
    const checkins = [{ goal_streak_id: "pushups", date: "2026-12-09" }, { goal_streak_id: "reading", date: "2026-12-10" }];
    expect(goalCompletionDates({ id: "pushups", habit_id: null }, checkins, [])).toEqual(["2026-12-09"]);
    expect(goalCompletionDates({ id: "reading", habit_id: null }, checkins, [])).toEqual(["2026-12-10"]);
  });
  it("counts completed days only and gives today time to finish", () => {
    expect(goalStreakStats(["2026-12-08", "2026-12-09"], "2026-12-10")).toEqual({ current: 2, best: 2, total: 2 });
    expect(goalStreakStats(["2026-12-08", "2026-12-09"], "2026-12-11")).toEqual({ current: 0, best: 2, total: 2 });
  });
  it("does not double-count one day or count future days", () => {
    expect(goalStreakStats(["2026-12-10", "2026-12-10", "2026-12-11"], "2026-12-10")).toEqual({ current: 1, best: 1, total: 1 });
  });
  it("linked streaks follow only their completed habit tasks", () => {
    const tasks = [{ habit_id: "read", date: "2026-12-09", done: true }, { habit_id: "read", date: "2026-12-10", done: false }, { habit_id: "push", date: "2026-12-10", done: true }];
    expect(goalCompletionDates({ id: "reading", habit_id: "read" }, [{ goal_streak_id: "reading", date: "2026-12-10" }], tasks)).toEqual(["2026-12-09"]);
    expect(goalCompletionDates({ id: "reading", habit_id: "read" }, [], tasks.map((task) => ({ ...task, done: false })))).toEqual([]);
  });
  it("skips unscheduled habit days without breaking the streak", () => {
    const habit = { weekdays: [1, 3, 5], start_date: "2026-12-01", end_date: null };
    expect(goalStreakStats(["2026-12-07", "2026-12-09"], "2026-12-10", habit)).toEqual({ current: 2, best: 2, total: 2 });
    expect(goalStreakStats(["2026-12-07", "2026-12-09"], "2026-12-12", habit)).toEqual({ current: 0, best: 2, total: 2 });
  });
});