CREATE OR REPLACE FUNCTION public.update_updated_at_column() RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$ LANGUAGE plpgsql SET search_path = public;
CREATE TABLE public.weekly_targets (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), title text NOT NULL, goal integer NOT NULL CHECK (goal > 0), unit text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.habits (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), title text NOT NULL, weekdays integer[] NOT NULL DEFAULT '{0,1,2,3,4,5,6}', start_date date NOT NULL DEFAULT current_date, end_date date, target_id uuid REFERENCES public.weekly_targets(id) ON DELETE SET NULL, amount integer NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.tasks (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), title text NOT NULL, date date NOT NULL DEFAULT current_date, done boolean NOT NULL DEFAULT false, carried boolean NOT NULL DEFAULT false, habit_id uuid REFERENCES public.habits(id) ON DELETE CASCADE, target_id uuid REFERENCES public.weekly_targets(id) ON DELETE SET NULL, amount integer NOT NULL DEFAULT 1, app_url text, last_reminded_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX tasks_habit_date_uq ON public.tasks (habit_id, date) WHERE habit_id IS NOT NULL;
CREATE INDEX tasks_user_date_idx ON public.tasks (user_id, date);
CREATE INDEX tasks_target_idx ON public.tasks (target_id);
CREATE INDEX habits_user_idx ON public.habits (user_id);
CREATE INDEX habits_target_idx ON public.habits (target_id);
CREATE INDEX weekly_targets_user_idx ON public.weekly_targets (user_id);
CREATE TABLE public.streak_events (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), kind text NOT NULL CHECK (kind IN ('start','reset')), at timestamptz NOT NULL DEFAULT now(), note text, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX streak_events_user_idx ON public.streak_events (user_id, at);
CREATE TABLE public.journal_entries (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), title text NOT NULL DEFAULT '', body text NOT NULL DEFAULT '', entry_date date NOT NULL DEFAULT current_date, photos text[] NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX journal_user_date_idx ON public.journal_entries (user_id, entry_date);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weekly_targets, public.habits, public.tasks, public.streak_events, public.journal_entries TO authenticated;
GRANT ALL ON public.weekly_targets, public.habits, public.tasks, public.streak_events, public.journal_entries TO service_role;
ALTER TABLE public.weekly_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.streak_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own targets" ON public.weekly_targets FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own habits" ON public.habits FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own tasks" ON public.tasks FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own streak events" ON public.streak_events FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own journal" ON public.journal_entries FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE TRIGGER t_targets_upd BEFORE UPDATE ON public.weekly_targets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER t_habits_upd BEFORE UPDATE ON public.habits FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER t_tasks_upd BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER t_journal_upd BEFORE UPDATE ON public.journal_entries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE OR REPLACE FUNCTION public.validate_upgrade_links() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF NEW.amount <= 0 THEN RAISE EXCEPTION 'Amount must be positive'; END IF;
IF NEW.target_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.weekly_targets WHERE id=NEW.target_id AND user_id=NEW.user_id) THEN RAISE EXCEPTION 'Target must belong to you'; END IF;
IF TG_TABLE_NAME='tasks' THEN
 IF NEW.habit_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.habits WHERE id=NEW.habit_id AND user_id=NEW.user_id) THEN RAISE EXCEPTION 'Habit must belong to you'; END IF;
END IF;
RETURN NEW; END; $$;
CREATE TRIGGER validate_tasks_links BEFORE INSERT OR UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.validate_upgrade_links();
CREATE TRIGGER validate_habit_links BEFORE INSERT OR UPDATE ON public.habits FOR EACH ROW EXECUTE FUNCTION public.validate_upgrade_links();
CREATE OR REPLACE FUNCTION public.prepare_day(p_date date) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
PERFORM pg_advisory_xact_lock(hashtext(uid::text));
UPDATE public.tasks SET date=p_date, carried=true, habit_id=null WHERE user_id=uid AND date<p_date AND NOT done;
INSERT INTO public.tasks(user_id,title,date,habit_id,target_id,amount)
SELECT uid,h.title,p_date,h.id,h.target_id,h.amount FROM public.habits h
WHERE h.user_id=uid AND h.start_date<=p_date AND (h.end_date IS NULL OR h.end_date>=p_date)
AND extract(dow FROM p_date)::integer=ANY(h.weekdays)
AND NOT EXISTS(SELECT 1 FROM public.tasks t WHERE t.habit_id=h.id AND t.date=p_date)
ON CONFLICT DO NOTHING;
END; $$;
REVOKE EXECUTE ON FUNCTION public.prepare_day(date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.prepare_day(date) TO authenticated;
CREATE POLICY "Own journal photos read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'journal-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Own journal photos insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'journal-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Own journal photos delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'journal-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE TABLE public.push_subscriptions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), endpoint text NOT NULL UNIQUE, p256dh text NOT NULL, auth text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own push subscriptions" ON public.push_subscriptions FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE INDEX push_subscriptions_user_id_idx ON public.push_subscriptions(user_id);
CREATE TRIGGER push_subscriptions_updated_at BEFORE UPDATE ON public.push_subscriptions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TABLE public.app_secrets (name text PRIMARY KEY, value text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.app_secrets TO service_role;
ALTER TABLE public.app_secrets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "No client access" ON public.app_secrets FOR ALL TO authenticated USING (false) WITH CHECK (false);
INSERT INTO public.app_secrets(name, value) VALUES ('cron_token', encode(extensions.gen_random_bytes(32), 'hex')) ON CONFLICT DO NOTHING;