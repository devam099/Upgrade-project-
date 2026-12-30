CREATE TABLE public.goal_streaks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL DEFAULT auth.uid(),
 title text NOT NULL,
 habit_id uuid REFERENCES public.habits(id) ON DELETE SET NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX goal_streaks_owner_idx ON public.goal_streaks(user_id, created_at);
CREATE INDEX goal_streaks_habit_idx ON public.goal_streaks(habit_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.goal_streaks TO authenticated;
GRANT ALL ON public.goal_streaks TO service_role;
ALTER TABLE public.goal_streaks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own goal streaks" ON public.goal_streaks FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Create own goal streaks" ON public.goal_streaks FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND (habit_id IS NULL OR habit_id IN (SELECT id FROM public.habits WHERE user_id = (select auth.uid()))));
CREATE POLICY "Update own goal streaks" ON public.goal_streaks FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()) AND (habit_id IS NULL OR habit_id IN (SELECT id FROM public.habits WHERE user_id = (select auth.uid()))));
CREATE POLICY "Delete own goal streaks" ON public.goal_streaks FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE TABLE public.streak_checkins (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL DEFAULT auth.uid(),
 goal_streak_id uuid NOT NULL REFERENCES public.goal_streaks(id) ON DELETE CASCADE,
 date date NOT NULL,
 UNIQUE(goal_streak_id, date)
);
CREATE INDEX streak_checkins_owner_idx ON public.streak_checkins(user_id, date);
GRANT SELECT, INSERT, DELETE ON public.streak_checkins TO authenticated;
GRANT ALL ON public.streak_checkins TO service_role;
ALTER TABLE public.streak_checkins ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own streak checkins" ON public.streak_checkins FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Create own streak checkins" ON public.streak_checkins FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND goal_streak_id IN (SELECT id FROM public.goal_streaks WHERE user_id = (select auth.uid()) AND habit_id IS NULL));
CREATE POLICY "Delete own streak checkins" ON public.streak_checkins FOR DELETE TO authenticated USING (user_id = (select auth.uid()));