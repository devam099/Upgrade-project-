import { queryOptions, useSuspenseQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { getBundle, saveCommand, type Command } from './data.functions';
import {
  enqueueMutation,
  readCachedBundle,
  readSyncQueue,
  removeQueuedMutation,
  writeCachedBundle,
} from './offline-db';
import { toDateStr } from './upgrade';

export type Bundle = Awaited<ReturnType<typeof getBundle>>;

function isOfflineNetworkError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed')
  );
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function withClientIdentity(cmd: Command): Command {
  switch (cmd.op) {
    case 'task.add':
      return cmd.id ? cmd : { ...cmd, id: makeUuid() };
    case 'target.save':
      return cmd.id ? cmd : { ...cmd, id: makeUuid(), create: true };
    case 'habit.save':
      return cmd.id ? cmd : { ...cmd, id: makeUuid(), create: true };
    case 'goalStreak.save':
      return cmd.id ? cmd : { ...cmd, id: makeUuid(), create: true };
    case 'journal.save':
      return cmd.id ? cmd : { ...cmd, id: makeUuid(), create: true };
    default:
      return cmd;
  }
}

export function applyOptimisticCommand(bundle: Bundle, cmd: Command): Bundle {
  const nowIso = new Date().toISOString();
  switch (cmd.op) {
    case 'task.add': {
      const id = cmd.id ?? makeUuid();
      return {
        ...bundle,
        tasks: [
          {
            id,
            user_id: bundle.userId,
            title: cmd.title,
            date: cmd.date,
            done: false,
            carried: false,
            habit_id: null,
            target_id: cmd.target_id,
            amount: cmd.amount,
            app_url: cmd.app_url,
            last_reminded_at: null,
            created_at: nowIso,
            updated_at: nowIso,
          },
          ...bundle.tasks,
        ],
      };
    }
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
      return {
        ...bundle,
        tasks: [
          ...bundle.tasks,
          {
            id: makeUuid(),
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
    case 'target.save': {
      const isCreate = cmd.create || !bundle.targets.some((t) => t.id === cmd.id);
      if (!isCreate && cmd.id) {
        return {
          ...bundle,
          targets: bundle.targets.map((t) =>
            t.id === cmd.id ? { ...t, title: cmd.title, goal: cmd.goal, unit: cmd.unit } : t,
          ),
        };
      }
      return {
        ...bundle,
        targets: [
          ...bundle.targets,
          {
            id: cmd.id ?? makeUuid(),
            user_id: bundle.userId,
            title: cmd.title,
            goal: cmd.goal,
            unit: cmd.unit,
            created_at: nowIso,
            updated_at: nowIso,
          },
        ],
      };
    }
    case 'target.delete':
      return { ...bundle, targets: bundle.targets.filter((t) => t.id !== cmd.id) };
    case 'habit.save': {
      const isCreate = cmd.create || !bundle.habits.some((h) => h.id === cmd.id);
      if (!isCreate && cmd.id) {
        return {
          ...bundle,
          habits: bundle.habits.map((h) =>
            h.id === cmd.id
              ? {
                  ...h,
                  title: cmd.title,
                  weekdays: cmd.weekdays,
                  start_date: cmd.start_date,
                  end_date: cmd.end_date,
                  target_id: cmd.target_id,
                  amount: cmd.amount,
                }
              : h,
          ),
        };
      }
      return {
        ...bundle,
        habits: [
          ...bundle.habits,
          {
            id: cmd.id ?? makeUuid(),
            user_id: bundle.userId,
            title: cmd.title,
            weekdays: cmd.weekdays,
            start_date: cmd.start_date,
            end_date: cmd.end_date,
            target_id: cmd.target_id,
            amount: cmd.amount,
            created_at: nowIso,
            updated_at: nowIso,
          },
        ],
      };
    }
    case 'habit.delete':
      return {
        ...bundle,
        habits: bundle.habits.filter((h) => h.id !== cmd.id),
        tasks: bundle.tasks.filter((t) => t.habit_id !== cmd.id),
      };
    case 'goalStreak.save': {
      const isCreate = cmd.create || !bundle.goalStreaks.some((g) => g.id === cmd.id);
      if (!isCreate && cmd.id) {
        return {
          ...bundle,
          goalStreaks: bundle.goalStreaks.map((g) =>
            g.id === cmd.id ? { ...g, title: cmd.title, habit_id: cmd.habit_id } : g,
          ),
        };
      }
      return {
        ...bundle,
        goalStreaks: [
          ...bundle.goalStreaks,
          {
            id: cmd.id ?? makeUuid(),
            user_id: bundle.userId,
            title: cmd.title,
            habit_id: cmd.habit_id,
            created_at: nowIso,
          },
        ],
      };
    }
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
                id: makeUuid(),
                user_id: bundle.userId,
                goal_streak_id: cmd.id,
                date: cmd.date,
              },
            ]
          : filtered,
      };
    }
    case 'journal.save': {
      const isCreate = cmd.create || !bundle.journal.some((j) => j.id === cmd.id);
      if (!isCreate && cmd.id) {
        return {
          ...bundle,
          journal: bundle.journal.map((j) =>
            j.id === cmd.id
              ? {
                  ...j,
                  title: cmd.title,
                  body: cmd.body,
                  entry_date: cmd.entry_date,
                  photos: cmd.photos,
                }
              : j,
          ),
        };
      }
      return {
        ...bundle,
        journal: [
          {
            id: cmd.id ?? makeUuid(),
            user_id: bundle.userId,
            title: cmd.title,
            body: cmd.body,
            entry_date: cmd.entry_date,
            photos: cmd.photos,
            created_at: nowIso,
            updated_at: nowIso,
          },
          ...bundle.journal,
        ],
      };
    }
    case 'journal.delete':
      return { ...bundle, journal: bundle.journal.filter((j) => j.id !== cmd.id) };
    case 'streak.add':
      return {
        ...bundle,
        streak: [
          ...bundle.streak,
          {
            id: makeUuid(),
            user_id: bundle.userId,
            kind: cmd.kind,
            note: cmd.note,
            at: nowIso,
            created_at: nowIso,
          },
        ],
      };
    default:
      return bundle;
  }
}

export function isBundle(value: unknown): value is Bundle {
  return (
    typeof value === 'object' &&
    value !== null &&
    'tasks' in value &&
    Array.isArray(value.tasks)
  );
}

export const bundleOptions = () =>
  queryOptions({
    queryKey: ['upgrade', toDateStr(new Date())],
    queryFn: async () => {
      const today = toDateStr(new Date());
      try {
        const fresh = await getBundle({ data: { today } });
        const pending = await readSyncQueue();
        let merged = fresh;
        for (const item of pending) {
          merged = applyOptimisticCommand(merged, item.cmd);
        }
        await writeCachedBundle(merged);
        return merged;
      } catch (err) {
        if (typeof window !== 'undefined') {
          const cached = await readCachedBundle();
          if (isBundle(cached)) return cached;
        }
        throw err;
      }
    },
    staleTime: 30_000,
  });

export function useBundle() {
  return useSuspenseQuery(bundleOptions()).data;
}

export function useFlushOfflineQueue() {
  const fn = useServerFn(saveCommand);
  const q = useQueryClient();

  return async function flushOfflineQueue(): Promise<number> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;
    const queue = await readSyncQueue();
    if (!queue.length) return 0;
    let synced = 0;
    for (const item of queue) {
      try {
        await fn({ data: item.cmd });
        await removeQueuedMutation(item.qid);
        synced++;
      } catch (err) {
        if (isOfflineNetworkError(err)) break;
        // Drop permanently invalid queued commands so they don't block the queue
        await removeQueuedMutation(item.qid);
      }
    }
    if (synced > 0) {
      await q.invalidateQueries({ queryKey: ['upgrade'] });
    }
    return synced;
  };
}

export function useSave() {
  const fn = useServerFn(saveCommand);
  const q = useQueryClient();
  return useMutation({
    mutationFn: async (rawCmd: Command) => {
      const cmd = withClientIdentity(rawCmd);
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        await enqueueMutation(cmd);
        return { ok: true, queued: true as const };
      }
      try {
        await fn({ data: cmd });
        return { ok: true, queued: false as const };
      } catch (err) {
        if (isOfflineNetworkError(err)) {
          await enqueueMutation(cmd);
          return { ok: true, queued: true as const };
        }
        throw err;
      }
    },
    onMutate: async (rawCmd) => {
      const cmd = withClientIdentity(rawCmd);
      await q.cancelQueries({ queryKey: ['upgrade'] });
      const key = bundleOptions().queryKey;
      const previous = q.getQueryData<Bundle>(key);
      if (previous) {
        const next = applyOptimisticCommand(previous, cmd);
        q.setQueryData<Bundle>(key, next);
        void writeCachedBundle(next);
      }
      return { key, previous };
    },
    onError: (e, _cmd, ctx) => {
      if (ctx?.previous) {
        q.setQueryData(ctx.key, ctx.previous);
        void writeCachedBundle(ctx.previous);
      }
      const msg = e instanceof Error ? e.message : "";
      const isInternal =
        !msg ||
        msg.includes("SUPABASE") ||
        msg.includes("Lovable") ||
        msg.includes("environment variable") ||
        msg.includes("schema cache");
      toast.error(
        isInternal
          ? "We are working on this — soon it will be solved. Please try again later."
          : msg,
      );
    },
    onSettled: (result) => {
      if (result?.queued) {
        toast.info('Saved offline — will sync when online.');
        return;
      }
      void q.invalidateQueries({ queryKey: ['upgrade'] });
    },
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
