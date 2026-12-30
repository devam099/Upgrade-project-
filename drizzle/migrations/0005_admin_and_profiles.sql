CREATE TABLE public.app_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  role text NOT NULL CHECK (role IN ('owner', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.app_roles
  WHERE lower(email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_app_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(public.current_app_role() IN ('owner', 'admin'), false);
$$;

CREATE OR REPLACE FUNCTION public.is_app_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(public.current_app_role() = 'owner', false);
$$;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_roles TO authenticated;
GRANT ALL ON public.app_roles TO service_role;
ALTER TABLE public.app_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read roles"
  ON public.app_roles FOR SELECT TO authenticated
  USING (public.is_app_admin());

CREATE POLICY "Only owner can add admins"
  ON public.app_roles FOR INSERT TO authenticated
  WITH CHECK (public.is_app_owner() AND role = 'admin');

CREATE POLICY "Only owner can update admins"
  ON public.app_roles FOR UPDATE TO authenticated
  USING (public.is_app_owner() AND role = 'admin')
  WITH CHECK (public.is_app_owner() AND role = 'admin');

CREATE POLICY "Only owner can remove admins"
  ON public.app_roles FOR DELETE TO authenticated
  USING (public.is_app_owner() AND role = 'admin');

-- Allow admins to read all featured cards (including inactive) and manage them
CREATE POLICY "Admins can read all featured cards"
  ON public.featured_cards FOR SELECT TO authenticated
  USING (public.is_app_admin());

CREATE POLICY "Admins can insert featured cards"
  ON public.featured_cards FOR INSERT TO authenticated
  WITH CHECK (public.is_app_admin());

CREATE POLICY "Admins can update featured cards"
  ON public.featured_cards FOR UPDATE TO authenticated
  USING (public.is_app_admin())
  WITH CHECK (public.is_app_admin());

CREATE POLICY "Admins can delete featured cards"
  ON public.featured_cards FOR DELETE TO authenticated
  USING (public.is_app_admin());

GRANT INSERT, UPDATE, DELETE ON public.featured_cards TO authenticated;

-- User profiles for optional demographics & active user analytics
CREATE TABLE public.user_profiles (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  email text NOT NULL DEFAULT '',
  age_group text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT '',
  gender text NOT NULL DEFAULT '',
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX user_profiles_last_seen_idx ON public.user_profiles (last_seen_at DESC);

GRANT SELECT, INSERT, UPDATE ON public.user_profiles TO authenticated;
GRANT ALL ON public.user_profiles TO service_role;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read own profile"
  ON public.user_profiles FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "Insert own profile"
  ON public.user_profiles FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Update own profile"
  ON public.user_profiles FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Admins can read all profiles"
  ON public.user_profiles FOR SELECT TO authenticated
  USING (public.is_app_admin());
