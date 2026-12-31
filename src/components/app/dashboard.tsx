import { useClock } from "@/hooks/use-clock";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Plus,
  ArrowUpRight,
  Check,
  CheckCheck,
  Target,
  Flame,
  Repeat2,
  Trash2,
  ArrowRight,
  Pencil,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Sprout,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSave, type Bundle } from "@/lib/store";
import {
  addDays,
  toDateStr,
  parseDateStr,
  weekRange,
  daysBetween,
  weeklyProgress,
  completionRate,
  streakStats,
} from "@/lib/upgrade";
import { TaskForm, TargetForm, HabitForm } from "./forms";
import { Hero } from "./hero";
import type { Tables } from "@/integrations/supabase/types";

export { Hero };
export function Empty({
  icon: Icon = Sprout,
  title,
  children,
}: {
  icon?: typeof Sprout;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon size={21} />
      </div>
      <p className="font-medium text-foreground">{title}</p>
      {children && <div className="text-xs mt-2 leading-relaxed">{children}</div>}
    </div>
  );
}
export function Progress({ value, max }: { value: number; max: number }) {
  return (
    <div className="progress-track">
      <span style={{ width: `${Math.min(100, Math.max(0, (value / max) * 100))}%` }} />
    </div>
  );
}
export function Dashboard({
  data,
  preview = false,
  date,
  onDate,
}: {
  data: Bundle;
  preview?: boolean;
  date: string;
  onDate?: (d: string) => void;
}) {
  const now = useClock();
  const today = toDateStr(now);
  const save = useSave();
  const [taskForm, setTaskForm] = useState(false);
  const [targetForm, setTargetForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Tables<"weekly_targets"> | null>(null);
  const [habitTask, setHabitTask] = useState<Tables<"tasks"> | null>(null);
  const [filter, setFilter] = useState("all");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [dismissedTodayReview, setDismissedTodayReview] = useState(false);
  const [dismissedYesterdayReview, setDismissedYesterdayReview] = useState(false);
  const todays = data.tasks.filter((t) => t.date === date);
  const todaysPending = data.tasks.filter((t) => t.date === today && !t.done);
  const yesterday = addDays(today, -1);
  const yesterdaysPending = data.tasks.filter((t) => t.date === yesterday && !t.done);
  const isEndOfDay = now.getHours() >= 19;
  const showTodayReview =
    !preview &&
    date === today &&
    todaysPending.length > 0 &&
    (reviewOpen || (isEndOfDay && !dismissedTodayReview));
  const showYesterdayReview =
    !preview && date === today && yesterdaysPending.length > 0 && !dismissedYesterdayReview;
  const done = todays.filter((t) => t.done).length;
  const [start, end] = weekRange(date);
  const week = data.tasks.filter((t) => t.date >= start && t.date <= end);
  const days = daysBetween(start, end);
  const stats = streakStats(
    data.streak.map((e) => ({ at: e.at, kind: e.kind === "reset" ? "reset" : "start" })),
    now,
  );
  const filtered = todays.filter((t) => filter === "all" || (filter === "done" ? t.done : !t.done));
  return (
    <main className="page">
      <div className="flex justify-between items-end gap-4 mb-7">
        <div>
          <p className="small-kicker mb-2">YOUR PERSONAL GROWTH SPACE</p>
          <h1 className="text-[28px] font-semibold">
            Let’s make today count<span className="text-success">.</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-2">
            Small steps. Real progress. All yours.
          </p>
        </div>
        <div className="topbar-date text-xs text-muted-foreground flex items-center gap-2">
          <CalendarDays size={15} />
          {parseDateStr(today).toLocaleDateString("en", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </div>
      </div>
      <Hero />
      {preview && (
        <div className="flex flex-wrap justify-between items-center gap-3 border-b border-border pb-5 mb-6">
          <p className="text-sm text-muted-foreground">Your fresh start is waiting.</p>
          <Button asChild size="sm">
            <Link to="/auth">
              Create your account <ArrowUpRight />
            </Link>
          </Button>
        </div>
      )}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {[
          {
            label: "Tasks completed",
            value: `${done} / ${todays.length}`,
            detail: "A step closer to your goals",
            Icon: CheckCheck,
          },
          {
            label: "Daily progress",
            value: `${completionRate(todays)}%`,
            detail: "Every effort adds up",
            Icon: ChartIcon,
          },
          {
            label: "Weekly wins",
            value: week.filter((t) => t.done).length,
            detail: "Completed this week",
            Icon: Target,
          },
          {
            label: "Current streak",
            value: `${stats.current} days`,
            detail: "Keep showing up for yourself",
            Icon: Flame,
          },
        ].map(({ label, value, detail, Icon }) => (
          <div className="metric" key={label}>
            <div className="flex justify-between items-center">
              <p className="text-xs text-muted-foreground">{label}</p>
              <Icon size={17} className="text-success" />
            </div>
            <div className="metric-value">{value}</div>
            <p className="text-[11px] text-muted-foreground mt-1">{detail}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-10">
        <section className="min-w-0">
          <div className="section-top">
            <h2 className="section-title">
              <CheckCheck className="text-success" size={19} />
              Daily tasks{" "}
              <span className="text-muted-foreground text-xs font-normal">{todays.length}</span>
            </h2>
            {preview ? (
              <Button asChild size="sm">
                <Link to="/auth">
                  <Plus />
                  Add task
                </Link>
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                {date === today && todaysPending.length > 0 && !showTodayReview && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDismissedTodayReview(false);
                      setReviewOpen(true);
                    }}
                  >
                    End-of-day review
                  </Button>
                )}
                <Button size="sm" onClick={() => setTaskForm(true)}>
                  <Plus />
                  Add task
                </Button>
              </div>
            )}
          </div>
          <div className="week-strip border-b border-border pb-4 mb-3">
            {days.map((d) => (
              <Button
                key={d}
                variant="ghost"
                className={`week-day ${d === date ? "today" : ""}`}
                onClick={() => onDate?.(d)}
              >
                <span className="text-[10px] text-muted-foreground">
                  {parseDateStr(d).toLocaleDateString("en", { weekday: "short" })}
                </span>
                <span className="text-sm font-semibold">{parseDateStr(d).getDate()}</span>
              </Button>
            ))}
          </div>
          <div className="flex items-center justify-between mb-1">
            <div className="flex gap-1">
              {["all", "pending", "done"].map((f) => (
                <Button
                  key={f}
                  variant="ghost"
                  size="sm"
                  className={filter === f ? "text-success bg-accent" : ""}
                  onClick={() => setFilter(f)}
                >
                  {f === "all" ? "All tasks" : f === "pending" ? "Pending" : "Completed"}
                </Button>
              ))}
            </div>
            <div className="flex">
              <Button
                variant="ghost"
                size="icon"
                title="Previous week"
                onClick={() => onDate?.(addDays(date, -7))}
              >
                <ChevronLeft size={15} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title="Next week"
                onClick={() => onDate?.(addDays(date, 7))}
              >
                <ChevronRight size={15} />
              </Button>
            </div>
          </div>
          {showTodayReview && (
            <div className="border border-border bg-card rounded-lg p-4 mb-4">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                <div>
                  <p className="text-sm font-medium">
                    Today you didn&apos;t complete {todaysPending.length}{" "}
                    {todaysPending.length === 1 ? "activity" : "activities"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Send urgent ones to tomorrow, or leave the rest on today as uncompleted.
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDismissedTodayReview(true);
                    setReviewOpen(false);
                  }}
                >
                  Leave remaining on today
                </Button>
              </div>
              <div className="divide-y divide-border">
                {todaysPending.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="text-sm truncate">{t.title}</span>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={save.isPending}
                      onClick={() =>
                        save.mutate({ op: "task.move", id: t.id, date: addDays(today, 1) })
                      }
                    >
                      Send to tomorrow <ArrowRight size={14} />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {showYesterdayReview && (
            <div className="border border-border bg-card rounded-lg p-4 mb-4">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                <div>
                  <p className="text-sm font-medium">
                    Yesterday you didn&apos;t complete {yesterdaysPending.length}{" "}
                    {yesterdaysPending.length === 1 ? "activity" : "activities"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Move urgent ones to today, or leave them on yesterday as missed.
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDismissedYesterdayReview(true)}
                >
                  Leave on yesterday
                </Button>
              </div>
              <div className="divide-y divide-border">
                {yesterdaysPending.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="text-sm truncate">{t.title}</span>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={save.isPending}
                      onClick={() => save.mutate({ op: "task.move", id: t.id, date: today })}
                    >
                      Move to today <ArrowRight size={14} />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {filtered.length === 0 ? (
            <Empty
              icon={CheckCheck}
              title={todays.length ? "Nothing here yet" : "A clear day. A new beginning."}
            >
              {todays.length ? (
                "Try another filter."
              ) : (
                <>
                  <p>What is one thing you want to accomplish today?</p>
                  <div className="mt-4">
                    {preview ? (
                      <Button asChild size="sm">
                        <Link to="/auth">
                          <Plus size={15} />
                          Add task
                        </Link>
                      </Button>
                    ) : (
                      <Button size="sm" onClick={() => setTaskForm(true)}>
                        <Plus size={15} />
                        Add task
                      </Button>
                    )}
                  </div>
                </>
              )}
            </Empty>
          ) : (
            filtered.map((t) => (
              <div className="task-row" key={t.id}>
                <Button
                  variant="outline"
                  size="icon"
                  className={`size-6 rounded-full shrink-0 ${t.done ? "bg-success border-success text-hero-foreground" : ""}`}
                  aria-label={`${t.done ? "Uncheck" : "Complete"} ${t.title}`}
                  disabled={save.isPending}
                  onClick={() => save.mutate({ op: "task.toggle", id: t.id, done: !t.done })}
                >
                  {t.done && <Check size={12} />}
                </Button>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm ${t.done ? "line-through text-muted-foreground" : ""}`}>
                    {t.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[10px] text-muted-foreground mt-1">
                    {t.habit_id && (
                      <span className="flex items-center gap-1">
                        <Repeat2 size={11} />
                        Habit
                      </span>
                    )}
                    {t.carried && <span>Carried over</span>}
                    {!t.done && t.date < today && <span className="text-destructive">Missed</span>}
                    {t.target_id && (
                      <span className="text-success">
                        +{t.amount} {data.targets.find((x) => x.id === t.target_id)?.unit}
                      </span>
                    )}
                    {t.app_url && (
                      <a
                        href={t.app_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-success flex items-center gap-1"
                      >
                        Do your session <ArrowUpRight size={11} />
                      </a>
                    )}
                  </div>
                </div>
                <div className="task-actions">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    title="Make a habit"
                    aria-label={`Make ${t.title} a habit`}
                    onClick={() => setHabitTask(t)}
                  >
                    <Repeat2 size={14} />
                  </Button>
                  {!t.done && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      title="Move to tomorrow"
                      aria-label={`Move ${t.title} to tomorrow`}
                      onClick={() =>
                        save.mutate({ op: "task.move", id: t.id, date: addDays(date, 1) })
                      }
                    >
                      <ArrowRight size={14} />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 text-muted-foreground hover:text-destructive"
                    title="Delete task"
                    aria-label={`Delete ${t.title}`}
                    onClick={() => save.mutate({ op: "task.delete", id: t.id })}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            ))
          )}
          <div className="border-t border-border mt-4 pt-4 text-xs text-muted-foreground flex justify-between">
            <span>
              {done} of {todays.length} completed
            </span>
            <span>
              {date === today
                ? "Today"
                : parseDateStr(date).toLocaleDateString("en", { month: "short", day: "numeric" })}
            </span>
          </div>
        </section>
        <section className="min-w-0">
          <div className="section-top">
            <h2 className="section-title">
              <Target size={19} className="text-success" />
              Weekly targets
            </h2>
            {preview ? (
              <Button asChild variant="ghost" size="icon">
                <Link to="/auth" title="Add weekly target">
                  <Plus size={17} />
                </Link>
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                title="Add weekly target"
                aria-label="Add weekly target"
                onClick={() => setTargetForm(true)}
              >
                <Plus size={17} />
              </Button>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground mb-4">
            {parseDateStr(start).toLocaleDateString("en", { month: "short", day: "numeric" })} –{" "}
            {parseDateStr(end).toLocaleDateString("en", { month: "short", day: "numeric" })}
          </p>
          {data.targets.length === 0 ? (
            <Empty icon={Target} title="Give your week a direction">
              <p>Set a target you can work toward a little each day.</p>
              <div className="mt-4">
                {preview ? (
                  <Button asChild size="sm" variant="outline">
                    <Link to="/auth">
                      <Plus size={15} />
                      Add target
                    </Link>
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => setTargetForm(true)}>
                    <Plus size={15} />
                    Add target
                  </Button>
                )}
              </div>
            </Empty>
          ) : (
            data.targets.map((t) => {
              const progress = weeklyProgress(data.tasks, t.id, date);
              return (
                <article className="border-b border-border py-4" key={t.id}>
                  <div className="flex items-center gap-2 mb-3">
                    <h3 className="flex-1 font-medium text-sm">{t.title}</h3>
                    <span className="font-semibold text-xs text-success">
                      {progress}/{t.goal}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-6"
                      title="Edit target"
                      aria-label={`Edit ${t.title}`}
                      onClick={() => setEditTarget(t)}
                    >
                      <Pencil size={12} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-6"
                      title="Delete target"
                      aria-label={`Delete target ${t.title}`}
                      onClick={() => save.mutate({ op: "target.delete", id: t.id })}
                    >
                      <Trash2 size={12} />
                    </Button>
                  </div>
                  <Progress value={progress} max={t.goal} />
                  <p className="text-[10px] text-muted-foreground mt-2">
                    {progress >= t.goal
                      ? "Target reached. Well done!"
                      : `${t.goal - progress} ${t.unit || "more"} to go`}
                  </p>
                </article>
              );
            })
          )}
        </section>
        <section className="min-w-0 border-t border-border pt-6">
          <div className="flex items-center gap-2 mb-3">
            <BookOpen size={17} className="text-success" />
            <h3 className="text-sm font-semibold">A moment to reflect</h3>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed mb-4">
            What went well today? What will you do differently tomorrow?
          </p>
          <Button asChild variant="outline" size="sm">
            <Link to="/journal">
              Write in your journal <ArrowUpRight size={14} />
            </Link>
          </Button>
        </section>
      </div>
      {taskForm && <TaskForm data={data} date={date} onClose={() => setTaskForm(false)} />}
      {targetForm && <TargetForm onClose={() => setTargetForm(false)} />}
      {editTarget && <TargetForm initial={editTarget} onClose={() => setEditTarget(null)} />}
      {habitTask && (
        <HabitForm data={data} prefill={habitTask} onClose={() => setHabitTask(null)} />
      )}
    </main>
  );
}
function ChartIcon() {
  return (
    <div className="flex items-end gap-[2px] h-4">
      <span className="w-[3px] h-2 bg-success" />
      <span className="w-[3px] h-3 bg-success" />
      <span className="w-[3px] h-4 bg-success" />
    </div>
  );
}
