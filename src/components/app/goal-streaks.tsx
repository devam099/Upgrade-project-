import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useBundle, useSave, type Bundle } from "@/lib/store";
import { habitScheduledOn, parseDateStr, toDateStr } from "@/lib/upgrade";
import { goalCompletionDates, goalStreakStats } from "@/lib/goal-streaks";

type Goal = Bundle["goalStreaks"][number];

export function GoalStreaks({ today }: { today: string }) {
  const data = useBundle();
  const [editing, setEditing] = useState<Goal | "new" | null>(null);
  return (
    <section className="mb-12" aria-label="Your goal streaks">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-5">
        <div>
          <h2 className="section-title">Your goal streaks</h2>
          <p className="text-sm text-muted-foreground mt-2">Small daily wins, separate streaks. Only visible to you.</p>
        </div>
        <Button onClick={() => setEditing("new")}><Plus size={16} />Add streak</Button>
      </div>
      {data.goalStreaks.length === 0 ? (
        <div className="border border-dashed border-border rounded-xl p-6">
          <p className="font-medium">Build a streak for anything that matters to you.</p>
          <p className="text-sm text-muted-foreground mt-2">Try “50 pushups” or “Read 20 pages”. Check off each completed day, or link a habit for automatic tracking.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.goalStreaks.map((goal) => <GoalCard key={goal.id} goal={goal} today={today} onEdit={() => setEditing(goal)} />)}
        </div>
      )}
      {editing && <GoalForm goal={editing === "new" ? null : editing} close={() => setEditing(null)} />}
    </section>
  );
}

function GoalForm({ goal, close }: { goal: Goal | null; close: () => void }) {
  const data = useBundle();
  const save = useSave();
  const [title, setTitle] = useState(goal?.title ?? "");
  const [habitId, setHabitId] = useState(goal?.habit_id ?? "");
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{goal ? "Edit streak" : "Add streak"}</DialogTitle>
          <DialogDescription>Give your daily goal a name, and optionally link a habit.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          save.mutate({ op: "goalStreak.save", ...(goal ? { id: goal.id } : {}), title, habit_id: habitId || null }, { onSuccess: close });
        }}>
          <div>
            <label className="form-label" htmlFor="streak-title">Streak name</label>
            <input id="streak-title" className="form-field" required maxLength={300} placeholder="e.g. 50 pushups" value={title} onChange={(event) => setTitle(event.target.value)} />
          </div>
          <div>
            <label className="form-label" htmlFor="streak-habit">Link to a habit (optional)</label>
            <select id="streak-habit" className="form-field" value={habitId} onChange={(event) => setHabitId(event.target.value)}>
              <option value="">None — check off days myself</option>
              {data.habits.map((habit) => <option key={habit.id} value={habit.id}>{habit.title}</option>)}
            </select>
            <p className="text-xs text-muted-foreground mt-2">Linked streaks follow completed habit tasks and their scheduled days. Changing the link changes the displayed history.</p>
          </div>
          <Button className="w-full" disabled={save.isPending || !title.trim()}>{save.isPending ? "Saving…" : "Save streak"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function GoalCard({ goal, today, onEdit }: { goal: Goal; today: string; onEdit: () => void }) {
  const data = useBundle();
  const save = useSave();
  const [open, setOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(today);
  const [deleting, setDeleting] = useState(false);
  const habit = data.habits.find((item) => item.id === goal.habit_id);
  const dates = goalCompletionDates(goal, data.checkins, data.tasks);
  const completed = new Set(dates);
  const stats = goalStreakStats(dates, today, habit);
  const selectedObj = parseDateStr(selectedDate);
  const todayObj = parseDateStr(today);
  const selectedDone = completed.has(selectedDate);
  const todayDone = completed.has(today);
  const isSelectedToday = selectedDate === today;
  const buttonDateLabel = isSelectedToday ? "today" : selectedObj.toLocaleDateString("en", { month: "short", day: "numeric" });
  const selectedLabel = selectedObj.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });

  return (
    <article className="border border-border rounded-xl min-w-0 bg-background">
      <div className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/40 transition-colors rounded-xl">
        {!goal.habit_id && (
          <Button
            type="button"
            variant={todayDone ? "default" : "outline"}
            size="icon"
            disabled={save.isPending}
            className="size-7 rounded-full shrink-0"
            title={todayDone ? "Completed today (click to undo)" : "Mark today complete"}
            aria-label={todayDone ? `Undo today's completion for ${goal.title}` : `Mark ${goal.title} complete for today`}
            onClick={() => save.mutate({ op: "goalStreak.check", id: goal.id, date: today, done: !todayDone })}
          >
            <Check size={14} />
          </Button>
        )}
        <button
          type="button"
          aria-expanded={open}
          className="flex-1 flex items-center justify-between gap-4 text-left min-w-0 py-0.5"
          onClick={() => setOpen((prev) => !prev)}
        >
          <h3 className="font-medium break-words min-w-0">{goal.title}</h3>
          <span className="flex items-center gap-2 text-sm font-medium shrink-0">
            {stats.current} {stats.current === 1 ? "day" : "days"}
            {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </span>
        </button>
      </div>
      {open && (
        <div className="border-t border-border px-5 pb-5 pt-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">{habit ? `Linked habit: ${habit.title}` : "Daily check-in"}</p>
            <div className="flex">
              <Button variant="ghost" size="icon" aria-label={`Edit ${goal.title}`} onClick={onEdit}><Pencil size={14} /></Button>
              <Button variant="ghost" size="icon" aria-label={`Delete ${goal.title}`} onClick={() => setDeleting(true)}><Trash2 size={14} /></Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2 mb-4">Personal best: {stats.best} days · Total completed: {stats.total} days</p>
          {goal.habit_id ? (
            <p className="text-sm text-muted-foreground mb-4">{completed.has(today) ? "Completed today ✓" : "Complete the linked habit task on your Dashboard to count today."}</p>
          ) : (
            <>
              <Button
                variant={selectedDone ? "outline" : "default"}
                disabled={save.isPending}
                className="mb-4"
                onClick={() => save.mutate({ op: "goalStreak.check", id: goal.id, date: selectedDate, done: !selectedDone })}
              >
                <Check size={16} />
                {selectedDone
                  ? `Undo ${isSelectedToday ? "today's" : buttonDateLabel} completion`
                  : `Mark ${buttonDateLabel} complete`}
              </Button>
              <p className="text-xs text-muted-foreground mb-4">
                Already doing this before joining? Select each past date you completed, then mark it complete above.
              </p>
            </>
          )}
          <div className="w-fit rounded-xl border border-border p-1">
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
                completed: (date) => {
                  const dateStr = toDateStr(date);
                  return completed.has(dateStr) && (!habit || habitScheduledOn(habit, dateStr));
                },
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
      {deleting && <Dialog open onOpenChange={setDeleting}><DialogContent><DialogHeader><DialogTitle>Delete {goal.title}?</DialogTitle><DialogDescription>This removes this streak and its check-ins. Your habit tasks and other streaks stay unchanged.</DialogDescription></DialogHeader><Button variant="destructive" disabled={save.isPending} onClick={() => save.mutate({ op: "goalStreak.delete", id: goal.id }, { onSuccess: () => setDeleting(false) })}>Delete streak</Button></DialogContent></Dialog>}
    </article>
  );
}