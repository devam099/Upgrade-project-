import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, Plus } from "lucide-react";
import { useSave, type Bundle } from "@/lib/store";
import { toDateStr } from "@/lib/upgrade";
import { VoiceButton } from "./voice";
import type { Tables } from "@/integrations/supabase/types";

function parseAmountFromTitle(text: string): number | null {
  const match = text.match(/\b(\d+)\b/);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isInteger(value) && value > 0 && value <= 10000 ? value : null;
}
export function TaskForm({
  data,
  onClose,
  date: taskDate,
}: {
  data: Bundle;
  onClose: () => void;
  date: string;
}) {
  const save = useSave();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(taskDate);
  const [target, setTarget] = useState("");
  const [amount, setAmount] = useState(1);
  const [amountEdited, setAmountEdited] = useState(false);
  const [url, setUrl] = useState("");
  const selectedTarget = data.targets.find((t) => t.id === target);

  function updateTitle(nextTitle: string) {
    setTitle(nextTitle);
    if (!amountEdited) {
      const parsed = parseAmountFromTitle(nextTitle);
      if (parsed) setAmount(parsed);
    }
  }
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>A small step forward</DialogTitle>
          <DialogDescription>New task</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            await save.mutateAsync({
              op: "task.add",
              title,
              date,
              target_id: target || null,
              amount,
              app_url: url || null,
            });
            onClose();
          }}
        >
          <div>
            <label className="form-label" htmlFor="task-title">
              Task
            </label>
            <div className="flex gap-2">
              <input
                id="task-title"
                autoFocus
                className="form-field"
                placeholder="What will you do?"
                required
                value={title}
                onChange={(e) => updateTitle(e.target.value)}
              />
              <VoiceButton onText={(s) => updateTitle(`${title} ${s}`.trim())} />
            </div>
          </div>
          <div>
            <label className="form-label" htmlFor="target-link">
              Count toward weekly target (optional)
            </label>
            <select
              id="target-link"
              className="form-field"
              value={target}
              onChange={(e) => {
                const nextTarget = e.target.value;
                setTarget(nextTarget);
                if (nextTarget && !amountEdited) {
                  const parsed = parseAmountFromTitle(title);
                  if (parsed) setAmount(parsed);
                }
              }}
            >
              <option value="">None</option>
              {data.targets.map((t) => (
                <option value={t.id} key={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
          <div className={`grid gap-4 ${target ? "grid-cols-2" : "grid-cols-1"}`}>
            <div>
              <label className="form-label" htmlFor="task-date">
                Date
              </label>
              <input
                id="task-date"
                className="form-field"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            {target && (
              <div>
                <label className="form-label" htmlFor="amount">
                  {selectedTarget?.unit ? `How many ${selectedTarget.unit}?` : "How much to add?"}
                </label>
                <input
                  id="amount"
                  className="form-field"
                  type="number"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => {
                    setAmountEdited(true);
                    setAmount(Number(e.target.value));
                  }}
                />
              </div>
            )}
          </div>
          {selectedTarget && (
            <p className="text-xs text-muted-foreground -mt-2">
              Adds +{amount || 0}
              {selectedTarget.unit ? ` ${selectedTarget.unit}` : ""} to &ldquo;{selectedTarget.title}&rdquo; when completed.
            </p>
          )}
          <div>
            <label className="form-label" htmlFor="app-url">
              App or session link (optional)
            </label>
            <input
              id="app-url"
              type="url"
              placeholder="https://www.duolingo.com/"
              className="form-field"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <Button className="w-full" disabled={save.isPending}>
            {save.isPending ? <Loader2 className="animate-spin" /> : <Plus />}Add task
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export function TargetForm({
  initial,
  onClose,
}: {
  initial?: Tables<"weekly_targets">;
  onClose: () => void;
}) {
  const save = useSave();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [goal, setGoal] = useState(initial?.goal ?? 10);
  const [unit, setUnit] = useState(initial?.unit ?? "");
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initial ? "Edit weekly target" : "Set your weekly target"}</DialogTitle>
          <DialogDescription>A little progress, every day.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            await save.mutateAsync({
              op: "target.save",
              ...(initial ? { id: initial.id } : {}),
              title,
              goal,
              unit,
            });
            onClose();
          }}
        >
          <div>
            <label className="form-label" htmlFor="target-title">
              Target name
            </label>
            <input
              id="target-title"
              className="form-field"
              placeholder="e.g. Do pushups, Read a book, Eat eggs"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label" htmlFor="target-goal">
                Weekly goal (total number)
              </label>
              <input
                id="target-goal"
                type="number"
                min="1"
                className="form-field"
                required
                value={goal}
                onChange={(e) => setGoal(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="form-label" htmlFor="target-unit">
                Unit (what you&apos;re counting)
              </label>
              <input
                id="target-unit"
                className="form-field"
                placeholder="e.g. pushups, pages, minutes"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground -mt-2">
            Preview: 0 / {goal || 0}
            {unit.trim() ? ` ${unit.trim()}` : ""} this week
          </p>
          <Button className="w-full" disabled={save.isPending}>
            Save target
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function HabitForm({
  data,
  initial,
  prefill,
  onClose,
}: {
  data: Bundle;
  initial?: Tables<"habits">;
  prefill?: Tables<"tasks">;
  onClose: () => void;
}) {
  const save = useSave();
  const [title, setTitle] = useState(initial?.title ?? prefill?.title ?? "");
  const [days, setDays] = useState(initial?.weekdays ?? [0, 1, 2, 3, 4, 5, 6]);
  const [start, setStart] = useState(() => initial?.start_date ?? toDateStr(new Date()));
  const [end, setEnd] = useState(initial?.end_date ?? "");
  const [target, setTarget] = useState(initial?.target_id ?? prefill?.target_id ?? "");
  const [amount, setAmount] = useState(initial?.amount ?? prefill?.amount ?? 1);
  const [amountEdited, setAmountEdited] = useState(Boolean(initial || prefill));
  const selectedTarget = data.targets.find((t) => t.id === target);

  function updateTitle(nextTitle: string) {
    setTitle(nextTitle);
    if (!amountEdited) {
      const parsed = parseAmountFromTitle(nextTitle);
      if (parsed) setAmount(parsed);
    }
  }
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initial ? "Edit habit" : "Build a better routine"}</DialogTitle>
          <DialogDescription>{prefill ? "Make this task a habit." : "New habit"}</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            await save.mutateAsync({
              op: "habit.save",
              ...(initial ? { id: initial.id } : {}),
              title,
              weekdays: days,
              start_date: start,
              end_date: end || null,
              target_id: target || null,
              amount,
            });
            onClose();
          }}
        >
          <div>
            <label className="form-label" htmlFor="habit-name">
              Habit
            </label>
            <div className="flex gap-2">
              <input
                id="habit-name"
                autoFocus
                required
                className="form-field"
                value={title}
                onChange={(e) => updateTitle(e.target.value)}
                placeholder="e.g. 10 pushups, Read 20 pages"
              />
              <VoiceButton onText={(s) => updateTitle(`${title} ${s}`.trim())} />
            </div>
          </div>
          <fieldset>
            <legend className="form-label">Repeat on</legend>
            <div className="flex gap-1">
              {weekdays.map((w, i) => (
                <Button
                  key={w}
                  type="button"
                  variant={days.includes(i) ? "default" : "outline"}
                  className="flex-1 px-1 text-xs"
                  aria-pressed={days.includes(i)}
                  onClick={() =>
                    setDays((d) => (d.includes(i) ? d.filter((n) => n !== i) : [...d, i]))
                  }
                >
                  {w}
                </Button>
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label" htmlFor="habit-start">
                Start date
              </label>
              <input
                id="habit-start"
                type="date"
                className="form-field"
                required
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label" htmlFor="habit-end">
                End date (optional)
              </label>
              <input
                id="habit-end"
                type="date"
                className="form-field"
                min={start}
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </div>
          </div>
          <div className={`grid gap-3 ${target ? "grid-cols-2" : "grid-cols-1"}`}>
            <div>
              <label className="form-label" htmlFor="habit-target">
                Count toward weekly target (optional)
              </label>
              <select
                id="habit-target"
                className="form-field"
                value={target}
                onChange={(e) => {
                  const nextTarget = e.target.value;
                  setTarget(nextTarget);
                  if (nextTarget && !amountEdited) {
                    const parsed = parseAmountFromTitle(title);
                    if (parsed) setAmount(parsed);
                  }
                }}
              >
                <option value="">None</option>
                {data.targets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            {target && (
              <div>
                <label className="form-label" htmlFor="habit-amount">
                  {selectedTarget?.unit ? `How many ${selectedTarget.unit}?` : "How much per day?"}
                </label>
                <input
                  id="habit-amount"
                  type="number"
                  min="1"
                  required
                  className="form-field"
                  value={amount}
                  onChange={(e) => {
                    setAmountEdited(true);
                    setAmount(Number(e.target.value));
                  }}
                />
              </div>
            )}
          </div>
          {selectedTarget && (
            <p className="text-xs text-muted-foreground -mt-2">
              Adds +{amount || 0}
              {selectedTarget.unit ? ` ${selectedTarget.unit}` : ""} to &ldquo;{selectedTarget.title}&rdquo; each time you complete this habit.
            </p>
          )}
          <Button disabled={save.isPending || !days.length} className="w-full">
            Save habit
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
