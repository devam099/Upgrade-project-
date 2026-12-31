import {
  endOfDayReminderDue,
  pushedDays,
  reminderDue,
  taskReminderContent,
  twelveHourCheckinDue,
} from "@/lib/reminder-rules";
import { describe, expect, it } from "vitest";
import { buildPeriodReport } from "@/lib/report-utils";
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
  it("sends a sarcastic reminder when a task is pushed more than 7 days", () => {
    const delayed = {
      title: "Clean desk",
      done: false,
      carried: true,
      date: "2026-12-15",
      created_at: "2026-12-05T08:00:00Z",
    };
    expect(pushedDays(delayed, "2026-12-15")).toBe(10);
    const msg = taskReminderContent(delayed, "2026-12-15");
    expect(msg.sarcastic).toBe(true);
    expect(msg.body).toContain("Clean desk");
    expect(msg.body).toContain("10");

    const normal = { ...delayed, carried: false, date: "2026-12-15", created_at: "2026-12-14T08:00:00Z" };
    expect(taskReminderContent(normal, "2026-12-15").sarcastic).toBe(false);
  });
  it("checks end-of-day and 12-hour check-in reminders", () => {
    expect(endOfDayReminderDue(new Date(2026, 11, 15, 19, 30), null, "2026-12-15")).toBe(false);
    expect(endOfDayReminderDue(new Date(2026, 11, 15, 20, 15), null, "2026-12-15")).toBe(true);
    expect(endOfDayReminderDue(new Date(2026, 11, 15, 21, 0), "2026-12-15", "2026-12-15")).toBe(false);

    const now = Date.parse("2026-12-15T20:00:00Z");
    expect(twelveHourCheckinDue(now, now - 11 * 60 * 60 * 1000)).toBe(false);
    expect(twelveHourCheckinDue(now, now - 12 * 60 * 60 * 1000)).toBe(true);
  });
  it("computes weekly progress report metrics including articles and habits", () => {
    const bundle = {
      tasks: [
        {
          id: "t1",
          user_id: "u1",
          title: "Task 1",
          date: "2026-12-08",
          done: true,
          carried: false,
          habit_id: "h1",
          target_id: null,
          amount: 1,
          app_url: null,
          last_reminded_at: null,
          created_at: "2026-12-08T00:00:00Z",
          updated_at: "2026-12-08T00:00:00Z",
        },
        {
          id: "t2",
          user_id: "u1",
          title: "Task 2",
          date: "2026-12-09",
          done: false,
          carried: false,
          habit_id: null,
          target_id: null,
          amount: 1,
          app_url: null,
          last_reminded_at: null,
          created_at: "2026-12-09T00:00:00Z",
          updated_at: "2026-12-09T00:00:00Z",
        },
      ],
      habits: [
        {
          id: "h1",
          user_id: "u1",
          title: "Read",
          weekdays: [0, 1, 2, 3, 4, 5, 6],
          start_date: "2026-12-01",
          end_date: null,
          target_id: null,
          amount: 1,
          created_at: "2026-12-01T00:00:00Z",
          updated_at: "2026-12-01T00:00:00Z",
        },
      ],
      targets: [],
      journal: [],
      streak: [],
      goalStreaks: [{ id: "g1", user_id: "u1", title: "Pushups", habit_id: null, created_at: "2026-12-01T00:00:00Z" }],
      checkins: [{ id: "c1", user_id: "u1", goal_streak_id: "g1", date: "2026-12-10" }],
      photos: {},
      userId: "u1",
    };
    const report = buildPeriodReport(bundle, "week", "2026-12-10", [
      { key: "art-1", date: "2026-12-09" },
    ]);
    expect(report.completionPct).toBe(50);
    expect(report.activeDays).toBe(2);
    expect(report.totalDays).toBe(7);
    expect(report.habitCompletions).toBe(1);
    expect(report.articlesReadCount).toBe(1);
    expect(report.bestStreak).toBe(1);
  });
});
