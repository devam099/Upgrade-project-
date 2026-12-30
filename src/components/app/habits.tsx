import { useClock } from "@/hooks/use-clock";
import { useState } from "react";
import { Plus, Repeat2, Pencil, Trash2, Check, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { useBundle, useSave } from "@/lib/store";
import { toDateStr, weekRange, daysBetween, parseDateStr } from "@/lib/upgrade";
import { HabitForm } from "./forms";
import { Empty } from "./dashboard";
import type { Tables } from "@/integrations/supabase/types";

export function Habits() {
  const now = useClock();
  const data = useBundle();
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Tables<"habits"> | null>(null);
  const today = toDateStr(now);

  return (
    <main className="page">
      <div className="section-top mb-8">
        <div>
          <p className="small-kicker mb-2">CONSISTENCY OVER PERFECTION</p>
          <h1 className="text-[28px] font-semibold">
            Your habits<span className="text-success">.</span>
          </h1>
          <p className="text-muted-foreground mt-2">
            Become who you want to be, one repetition at a time.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus />
          New habit
        </Button>
      </div>
      {data.habits.length === 0 ? (
        <Empty icon={Repeat2} title="Start with something small">
          Your daily routine starts with your first habit.
        </Empty>
      ) : (
        <div className="space-y-5">
          {data.habits.map((h) => (
            <HabitCard key={h.id} habit={h} today={today} onEdit={() => setEdit(h)} />
          ))}
        </div>
      )}
      {open && <HabitForm data={data} onClose={() => setOpen(false)} />}
      {edit && <HabitForm data={data} initial={edit} onClose={() => setEdit(null)} />}
    </main>
  );
}

function HabitCard({
  habit: h,
  today,
  onEdit,
}: {
  habit: Tables<"habits">;
  today: string;
  onEdit: () => void;
}) {
  const data = useBundle();
  const save = useSave();
  const [expanded, setExpanded] = useState(false);
  const [selectedDate, setSelectedDate] = useState(today);

  const [s, e] = weekRange(today);
  const dates = daysBetween(s, e);
  const completedDates = new Set(
    data.tasks.filter((t) => t.habit_id === h.id && t.done).map((t) => t.date),
  );
  const totalDone = completedDates.size;

  const selectedObj = parseDateStr(selectedDate);
  const todayObj = parseDateStr(today);
  const selectedDone = completedDates.has(selectedDate);
  const isSelectedToday = selectedDate === today;
  const buttonDateLabel = isSelectedToday
    ? "today"
    : selectedObj.toLocaleDateString("en", { month: "short", day: "numeric" });
  const selectedLabel = selectedObj.toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  function toggleDate(dateStr: string, nextDone: boolean) {
    const existing = data.tasks.find((t) => t.habit_id === h.id && t.date === dateStr);
    if (existing) {
      save.mutate({ op: "task.toggle", id: existing.id, done: nextDone });
    } else {
      save.mutate({ op: "habit.check", id: h.id, date: dateStr, done: nextDone });
    }
  }

  return (
    <article className="border border-border bg-card rounded-lg p-5">
      <div className="flex items-center gap-3">
        <span className="size-10 rounded-md bg-accent grid place-items-center text-success shrink-0">
          <Repeat2 size={18} />
        </span>
        <button
          type="button"
          aria-expanded={expanded}
          className="min-w-0 flex-1 text-left group"
          onClick={() => setExpanded((prev) => !prev)}
        >
          <div className="flex items-center gap-2">
            <h2 className="font-semibold group-hover:text-success transition-colors">{h.title}</h2>
            <span className="text-xs text-muted-foreground font-normal">
              ({totalDone} {totalDone === 1 ? "day" : "days"})
            </span>
            {expanded ? (
              <ChevronUp size={15} className="text-muted-foreground" />
            ) : (
              <ChevronDown size={15} className="text-muted-foreground" />
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {h.weekdays.length === 7
              ? "Every day"
              : h.weekdays
                  .map((d) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d])
                  .join(" · ")}
            {h.end_date && ` · Until ${h.end_date}`}
          </p>
        </button>
        <Button
          variant="ghost"
          size="icon"
          title="Edit habit"
          aria-label={`Edit habit ${h.title}`}
          onClick={onEdit}
        >
          <Pencil size={15} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          title="Delete habit"
          aria-label={`Delete habit ${h.title}`}
          onClick={() => {
            if (window.confirm("Delete this habit and its linked task history?"))
              save.mutate({ op: "habit.delete", id: h.id });
          }}
        >
          <Trash2 size={15} />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-3 mt-5">
        {dates.map((d) => {
          const task = data.tasks.find((t) => t.habit_id === h.id && t.date === d);
          const done = Boolean(task?.done);
          const isFuture = d > today;
          return (
            <div key={d} className="text-center">
              <p className="text-[10px] text-muted-foreground mb-2">
                {parseDateStr(d).toLocaleDateString("en", { weekday: "short" })}
              </p>
              <Button
                variant={done ? "default" : "outline"}
                className="w-full"
                disabled={isFuture || save.isPending}
                aria-label={`${h.title} ${d}`}
                onClick={() => toggleDate(d, !done)}
              >
                {done ? <Check size={14} /> : parseDateStr(d).getDate()}
              </Button>
            </div>
          );
        })}
      </div>
      {expanded && (
        <div className="border-t border-border mt-5 pt-5">
          <p className="text-xs text-muted-foreground mb-3">
            Total completed: <strong className="text-foreground">{totalDone}</strong>{" "}
            {totalDone === 1 ? "day" : "days"}
          </p>
          <div className="mb-4">
            <Button
              variant={selectedDone ? "outline" : "default"}
              disabled={save.isPending}
              onClick={() => toggleDate(selectedDate, !selectedDone)}
            >
              <Check size={16} />
              {selectedDone
                ? `Undo ${isSelectedToday ? "today's" : buttonDateLabel} completion`
                : `Mark ${buttonDateLabel} complete`}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            Already doing this habit before joining? Select any past date on the calendar, then mark
            it complete above.
          </p>
          <div className="w-fit rounded-xl border border-border p-1 bg-background">
            <Calendar
              mode="single"
              weekStartsOn={1}
              selected={selectedObj}
              defaultMonth={selectedObj}
              disabled={{ after: todayObj }}
              onSelect={(date) => {
                if (date) setSelectedDate(toDateStr(date));
              }}
              modifiers={{
                completed: (date) => completedDates.has(toDateStr(date)),
              }}
              modifiersClassNames={{
                completed: "bg-success text-success-foreground rounded-md hover:bg-success/90",
              }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            Green dates are completed. Selected date: {selectedLabel}.
          </p>
        </div>
      )}
    </article>
  );
}
