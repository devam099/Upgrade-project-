CREATE TABLE public.notification_tests (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, subscription_id uuid REFERENCES public.push_subscriptions(id) ON DELETE SET NULL, mode text NOT NULL CHECK (mode IN ('immediate','scheduled')), status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sending','accepted','failed')), created_at timestamptz NOT NULL DEFAULT now(), attempted_at timestamptz, message text);
GRANT SELECT ON public.notification_tests TO authenticated;
GRANT ALL ON public.notification_tests TO service_role;
ALTER TABLE public.notification_tests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own notification tests" ON public.notification_tests FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX notification_tests_user_created_idx ON public.notification_tests(user_id, created_at DESC);
CREATE INDEX notification_tests_subscription_idx ON public.notification_tests(subscription_id);
CREATE INDEX notification_tests_pending_idx ON public.notification_tests(created_at) WHERE status = 'pending';
CREATE UNIQUE INDEX notification_tests_one_pending_per_browser ON public.notification_tests(user_id, subscription_id) WHERE status IN ('pending','sending');