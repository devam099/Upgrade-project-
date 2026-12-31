import { reminderDue } from "@/lib/reminder-rules";
import { describe, expect, it } from "vitest";
import { backgroundIndex, habitScheduledOn, streakStats, weekRange, weeklyProgress } from "@/lib/upgrade";

describe("upgrade rules", () => {
  it("unfinished tasks trigger reminders every 6 hours", () => {
    const now=Date.parse("2026-12-05T12:00:00Z");
    const task={done:false,date:"2026-12-05",created_at:"2026-12-05T06:00:00Z"};
    expect(reminderDue(task,"2026-12-05",now,null)).toBe(true);
    expect(reminderDue(task,"2026-12-05",now,now-5*60*60*1000)).toBe(false);
    expect(reminderDue({...task,done:true},"2026-12-05",now,null)).toBe(false);
    expect(reminderDue({...task,date:"2026-12-06"},"2026-12-05",now,null)).toBe(false);
  });
  it("2 eggs logged today shows 2 toward the weekly target", () => {
    const tasks = [
      { date: "2026-12-05", done: true, target_id: "eggs", amount: 2 },
      { date: "2026-12-05", done: false, target_id: "eggs", amount: 3 },
      { date: "2026-11-28", done: true, target_id: "eggs", amount: 4 },
    ];
    expect(weeklyProgress(tasks, "eggs", "2026-12-05")).toBe(2);
  });
  it("week runs Monday to Sunday", () => {
    expect(weekRange("2026-12-05")).toEqual(["2026-11-30", "2026-12-06"]);
  });
  it("habit appears only on its weekdays within its dates", () => {
    const h = { weekdays: [6], start_date: "2026-12-01", end_date: "2026-12-31" };
    expect(habitScheduledOn(h, "2026-12-05")).toBe(true);
    expect(habitScheduledOn(h, "2026-12-04")).toBe(false);
    expect(habitScheduledOn(h, "2027-01-02")).toBe(false);
  });
  it("streak counts days since the last reset", () => {
    const s = streakStats(
      [
        { kind: "start", at: "2026-11-01T00:00:00Z" },
        { kind: "reset", at: "2026-11-21T00:00:00Z" },
      ],
      new Date("2026-11-26T12:00:00Z"),
    );
    expect(s).toEqual({ current: 5, best: 20 });
  });
  it("background changes every 30 minutes", () => {
    expect(backgroundIndex(0, 4)).toBe(0);
    expect(backgroundIndex(30 * 60_000, 4)).toBe(1);
    expect(backgroundIndex(29 * 60_000, 4)).toBe(0);
  });
});
