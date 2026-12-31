CREATE OR REPLACE FUNCTION public.prepare_day(p_date date) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
PERFORM pg_advisory_xact_lock(hashtext(uid::text));
INSERT INTO public.tasks(user_id,title,date,habit_id,target_id,amount)
SELECT uid,h.title,p_date,h.id,h.target_id,h.amount FROM public.habits h
WHERE h.user_id=uid AND h.start_date<=p_date AND (h.end_date IS NULL OR h.end_date>=p_date)
AND extract(dow FROM p_date)::integer=ANY(h.weekdays)
AND NOT EXISTS(SELECT 1 FROM public.tasks t WHERE t.habit_id=h.id AND t.date=p_date)
ON CONFLICT DO NOTHING;
END; $$;
