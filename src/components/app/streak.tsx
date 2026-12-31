import { useClock } from "@/hooks/use-clock";
import { toDateStr } from "@/lib/upgrade";
import { GoalStreaks } from "./goal-streaks";

export function Streak() {
  const now = useClock();
  const today = toDateStr(now);
  return (
    <main className="page">
      <GoalStreaks today={today} />
    </main>
  );
}
