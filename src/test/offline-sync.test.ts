import { describe, expect, it } from "vitest";
import { applyOptimisticCommand, type Bundle } from "@/lib/store";

const emptyBundle: Bundle = {
  tasks: [],
  habits: [],
  targets: [],
  journal: [],
  streak: [],
  goalStreaks: [],
  checkins: [],
  photos: {},
  userId: "user-1",
};

describe("offline optimistic state", () => {
  it("creates a task offline with a client UUID and toggles it before sync", () => {
    const taskId = "11111111-1111-4111-8111-111111111111";
    const added = applyOptimisticCommand(emptyBundle, {
      op: "task.add",
      id: taskId,
      title: "Read 10 pages",
      date: "2026-12-31",
      target_id: null,
      amount: 1,
      app_url: null,
    });
    expect(added.tasks).toHaveLength(1);
    expect(added.tasks[0]?.id).toBe(taskId);
    expect(added.tasks[0]?.done).toBe(false);

    const toggled = applyOptimisticCommand(added, {
      op: "task.toggle",
      id: taskId,
      done: true,
    });
    expect(toggled.tasks[0]?.done).toBe(true);
  });

  it("creates a goal streak offline and marks a check-in", () => {
    const streakId = "22222222-2222-4222-8222-222222222222";
    const withStreak = applyOptimisticCommand(emptyBundle, {
      op: "goalStreak.save",
      id: streakId,
      create: true,
      title: "50 pushups",
      habit_id: null,
    });
    expect(withStreak.goalStreaks).toHaveLength(1);

    const checked = applyOptimisticCommand(withStreak, {
      op: "goalStreak.check",
      id: streakId,
      date: "2026-12-31",
      done: true,
    });
    expect(checked.checkins).toHaveLength(1);
    expect(checked.checkins[0]?.goal_streak_id).toBe(streakId);
  });
});
