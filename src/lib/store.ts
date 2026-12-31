import { queryOptions, useSuspenseQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { getBundle, saveCommand, type Command } from './data.functions';
import { toDateStr } from './upgrade';

export const bundleOptions = () =>
  queryOptions({
    queryKey: ['upgrade', toDateStr(new Date())],
    queryFn: () => getBundle({ data: { today: toDateStr(new Date()) } }),
    staleTime: 30_000,
  });

export type Bundle = Awaited<ReturnType<typeof getBundle>>;

export function useBundle() {
  return useSuspenseQuery(bundleOptions()).data;
}

function applyOptimisticCommand(bundle: Bundle, cmd: Command): Bundle {
  switch (cmd.op) {
    case 'task.toggle':
      return {
        ...bundle,
        tasks: bundle.tasks.map((t) => (t.id === cmd.id ? { ...t, done: cmd.done } : t)),
      };
    case 'task.move':
      return {
        ...bundle,
        tasks: bundle.tasks.map((t) =>
          t.id === cmd.id ? { ...t, date: cmd.date, carried: true, habit_id: null } : t,
        ),
      };
    case 'task.delete':
      return { ...bundle, tasks: bundle.tasks.filter((t) => t.id !== cmd.id) };
    case 'habit.check': {
      const existing = bundle.tasks.find((t) => t.habit_id === cmd.id && t.date === cmd.date);
      if (existing) {
        return {
          ...bundle,
          tasks: bundle.tasks.map((t) =>
            t.id === existing.id ? { ...t, done: cmd.done } : t,
          ),
        };
      }
      if (!cmd.done) return bundle;
      const habit = bundle.habits.find((h) => h.id === cmd.id);
      if (!habit) return bundle;
      const nowIso = new Date().toISOString();
      return {
        ...bundle,
        tasks: [
          ...bundle.tasks,
          {
            id: `optimistic-habit-${cmd.id}-${cmd.date}`,
            user_id: bundle.userId,
            title: habit.title,
            date: cmd.date,
            done: true,
            carried: false,
            habit_id: habit.id,
            target_id: habit.target_id,
            amount: habit.amount,
            app_url: null,
            last_reminded_at: null,
            created_at: nowIso,
            updated_at: nowIso,
          },
        ],
      };
    }
    case 'target.delete':
      return { ...bundle, targets: bundle.targets.filter((t) => t.id !== cmd.id) };
    case 'goalStreak.delete':
      return {
        ...bundle,
        goalStreaks: bundle.goalStreaks.filter((g) => g.id !== cmd.id),
        checkins: bundle.checkins.filter((c) => c.goal_streak_id !== cmd.id),
      };
    case 'goalStreak.check': {
      const filtered = bundle.checkins.filter(
        (c) => !(c.goal_streak_id === cmd.id && c.date === cmd.date),
      );
      return {
        ...bundle,
        checkins: cmd.done
          ? [
              ...filtered,
              {
                id: `optimistic-${cmd.id}-${cmd.date}`,
                user_id: bundle.userId,
                goal_streak_id: cmd.id,
                date: cmd.date,
              },
            ]
          : filtered,
      };
    }
    case 'journal.delete':
      return { ...bundle, journal: bundle.journal.filter((j) => j.id !== cmd.id) };
    default:
      return bundle;
  }
}

export function useSave() {
  const fn = useServerFn(saveCommand);
  const q = useQueryClient();
  return useMutation({
    mutationFn: (data: Command) => fn({ data }),
    onMutate: async (cmd) => {
      await q.cancelQueries({ queryKey: ['upgrade'] });
      const key = bundleOptions().queryKey;
      const previous = q.getQueryData<Bundle>(key);
      if (previous) {
        q.setQueryData<Bundle>(key, applyOptimisticCommand(previous, cmd));
      }
      return { key, previous };
    },
    onError: (e, _cmd, ctx) => {
      if (ctx?.previous) q.setQueryData(ctx.key, ctx.previous);
      toast.error(e.message);
    },
    onSettled: () => q.invalidateQueries({ queryKey: ['upgrade'] }),
  });
}

export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} · Upgrade` },
      { name: 'description', content: description },
      { property: 'og:title', content: `${title} · Upgrade` },
      { property: 'og:description', content: description },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  };
}
