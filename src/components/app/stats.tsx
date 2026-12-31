import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { ChevronLeft, ChevronRight, TrendingUp, Target, CheckCheck, Repeat2, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBundle } from "@/lib/store";
import {
  daysBetween,
  toDateStr,
  weekRange,
  monthRange,
  parseDateStr,
  completionRate,
  weeklyProgress,
  addDays,
  habitScheduledOn,
} from "@/lib/upgrade";
import { Progress } from "./dashboard";
import { ProgressReportModal } from "./progress-report-modal";
export function Stats({
  period,
  anchor,
  onChange,
}: {
  period: string;
  anchor: string;
  onChange: (period: string, anchor: string) => void;
}) {
  const data = useBundle();
  const [reportOpen, setReportOpen] = useState(false);
  const monthly = period === "month";
  const [s, e] = monthly ? monthRange(anchor) : weekRange(anchor);
  const days = daysBetween(s, e);
  const tasks = data.tasks.filter((t) => t.date >= s && t.date <= e);
  const done = tasks.filter((t) => t.done).length;
  const chart = days.map((d) => ({
    date: d,
    label: parseDateStr(d).toLocaleDateString(
      "en",
      monthly ? { day: "numeric" } : { weekday: "short" },
    ),
    done: tasks.filter((t) => t.date === d && t.done).length,
    pending: tasks.filter((t) => t.date === d && !t.done).length,
  }));
  function shift(n: number) {
    if (!monthly) {
      onChange(period, addDays(anchor, n * 7));
      return;
    }
    const d = parseDateStr(anchor);
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    onChange(period, toDateStr(d));
  }
  const habitRuns = data.habits.map((h) => {
    let run = 0,
      best = 0;
    for (const d of daysBetween(h.start_date, toDateStr(new Date()))) {
      if (!habitScheduledOn(h, d)) continue;
      if (data.tasks.some((t) => t.habit_id === h.id && t.date === d && t.done)) {
        run++;
        best = Math.max(run, best);
      } else if (d !== toDateStr(new Date())) run = 0;
    }
    return { h, best };
  });
  return (
    <main className="page">
      <div className="section-top mb-8">
        <div>
          <p className="small-kicker mb-2">THE BIGGER PICTURE</p>
          <h1 className="text-[28px] font-semibold">
            Your progress<span className="text-success">.</span>
          </h1>
          <p className="text-muted-foreground mt-2">Take a step back. See how far you’ve come.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setReportOpen(true)}>
            <Share2 size={14} />
            Share Report
          </Button>
          <div className="flex bg-secondary p-1 rounded-md">
            <Button
              size="sm"
              variant={monthly ? "ghost" : "outline"}
              onClick={() => onChange("week", anchor)}
            >
              Week
            </Button>
            <Button
              size="sm"
              variant={monthly ? "outline" : "ghost"}
              onClick={() => onChange("month", anchor)}
            >
              Month
            </Button>
          </div>
        </div>
      </div>
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous period"
            onClick={() => shift(-1)}
          >
            <ChevronLeft />
          </Button>
          <h2 className="text-sm font-semibold">
            {parseDateStr(s).toLocaleDateString("en", { month: "long", day: "numeric" })} –{" "}
            {parseDateStr(e).toLocaleDateString("en", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </h2>
          <Button variant="ghost" size="icon" aria-label="Next period" onClick={() => shift(1)}>
            <ChevronRight />
          </Button>
        </div>
        <Button variant="ghost" size="sm" onClick={() => onChange(period, toDateStr(new Date()))}>
          Current {monthly ? "month" : "week"}
        </Button>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Tasks completed", v: done, Icon: CheckCheck },
          { label: "Completion rate", v: `${completionRate(tasks)}%`, Icon: TrendingUp },
          { label: "Active habits", v: data.habits.length, Icon: Repeat2 },
          {
            label: "Best habit streak",
            v: `${Math.max(0, ...habitRuns.map((x) => x.best))} days`,
            Icon: Target,
          },
        ].map((x) => (
          <div className="metric" key={x.label}>
            <div className="flex justify-between text-muted-foreground text-xs">
              {x.label}
              <x.Icon size={17} className="text-success" />
            </div>
            <div className="metric-value">{x.v}</div>
          </div>
        ))}
      </div>
      <section className="border-b border-border pb-8">
        <h2 className="section-title mb-6">Daily activity</h2>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} barSize={monthly ? 12 : 32}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--card)",
                  borderColor: "var(--border)",
                  borderRadius: 6,
                }}
              />
              <Bar dataKey="done" name="Completed" fill="var(--success)" radius={[3, 3, 0, 0]} />
              <Bar dataKey="pending" name="Pending" fill="var(--border)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="flex gap-5 justify-center text-xs mt-3 text-muted-foreground">
          <span className="flex items-center gap-2">
            <i className="size-2 rounded-sm bg-success" />
            Completed
          </span>
          <span className="flex items-center gap-2">
            <i className="size-2 rounded-sm bg-border" />
            Pending
          </span>
        </div>
      </section>
      <div className="grid md:grid-cols-2 gap-8 mt-8">
        <section>
          <h2 className="section-title mb-5">Weekly targets</h2>
          {data.targets.length === 0 ? (
            <p className="text-sm text-muted-foreground">No weekly targets yet.</p>
          ) : (
            data.targets.map((t) => {
              const p = weeklyProgress(data.tasks, t.id, anchor);
              return (
                <div key={t.id} className="mb-5">
                  <div className="flex justify-between text-sm mb-2">
                    <span>{t.title}</span>
                    <span className="text-success font-semibold">
                      {p}/{t.goal}
                    </span>
                  </div>
                  <Progress value={p} max={t.goal} />
                </div>
              );
            })
          )}
          {monthly && (
            <p className="text-xs text-muted-foreground">
              Targets for the week of the selected date.
            </p>
          )}
        </section>
        <section>
          <h2 className="section-title mb-5">Personal bests</h2>
          {habitRuns.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Your habits will find their rhythm here.
            </p>
          ) : (
            habitRuns.map(({ h, best }) => (
              <div key={h.id} className="flex justify-between py-3 border-b border-border text-sm">
                <span>{h.title}</span>
                <span className="text-success">{best} days</span>
              </div>
            ))
          )}
        </section>
      </div>
      <ProgressReportModal
        open={reportOpen}
        kind={monthly ? "month" : "week"}
        anchor={anchor}
        onKindChange={(next) => onChange(next, anchor)}
        onClose={() => setReportOpen(false)}
      />
    </main>
  );
}
