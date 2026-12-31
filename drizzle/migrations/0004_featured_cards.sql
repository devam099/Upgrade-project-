CREATE TABLE public.featured_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kicker text NOT NULL DEFAULT 'ONE DAY AT A TIME',
  headline_top text NOT NULL,
  headline_bottom text NOT NULL DEFAULT '',
  subtext text NOT NULL DEFAULT '',
  image_url text NOT NULL,
  artwork_title text NOT NULL DEFAULT '',
  artwork_artist text NOT NULL DEFAULT '',
  artwork_source text,
  link_label text NOT NULL,
  link_url text NOT NULL,
  is_sponsored boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  clicks integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX featured_cards_active_idx ON public.featured_cards (is_active, created_at);

GRANT SELECT ON public.featured_cards TO anon, authenticated;
GRANT ALL ON public.featured_cards TO service_role;

ALTER TABLE public.featured_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read active featured cards"
  ON public.featured_cards
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE OR REPLACE FUNCTION public.record_featured_card_click(card_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.featured_cards
  SET clicks = clicks + 1
  WHERE id = card_id AND is_active = true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_featured_card_click(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_featured_card_click(uuid) TO anon, authenticated;

INSERT INTO public.featured_cards (
  kicker, headline_top, headline_bottom, subtext,
  image_url, artwork_title, artwork_artist, artwork_source,
  link_label, link_url, is_sponsored, is_active
) VALUES
  (
    'ONE DAY AT A TIME',
    'Discipline today.',
    'A stronger you tomorrow.',
    'Progress is built in the moments no one sees.',
    '/export-assets/socrates.jpg',
    'The Death of Socrates',
    'Jacques Louis David, 1787',
    'https://www.metmuseum.org/art/collection/search/436105',
    'Why Small Habits Make a Big Difference · Farnam Street',
    'https://fs.blog/habits/',
    false,
    true
  ),
  (
    'SYSTEMS OVER GOALS',
    'Vote for who',
    'you want to become.',
    'Every small action is a vote for your future identity.',
    '/export-assets/oxbow.jpg',
    'The Oxbow',
    'Thomas Cole, 1836',
    'https://www.metmuseum.org/art/collection/search/10497',
    'Identity-Based Habits · James Clear',
    'https://jamesclear.com/identity-based-habits',
    false,
    true
  ),
  (
    'CURIOSITY & EFFORT',
    'Follow what pulls',
    'you forward.',
    'Genuine curiosity outlasts brute-force willpower.',
    '/export-assets/wheat-field.jpg',
    'Wheat Field with Cypresses',
    'Vincent van Gogh, 1889',
    'https://www.metmuseum.org/art/collection/search/436535',
    'What Doesn''t Seem Like Work? · Paul Graham',
    'https://paulgraham.com/work.html',
    false,
    true
  ),
  (
    'PROTECT YOUR FOCUS',
    'Guard your hours.',
    'Build what matters.',
    'Deep work needs uninterrupted blocks of time.',
    '/export-assets/washington-delaware.jpg',
    'Washington Crossing the Delaware',
    'Emanuel Leutze, 1851',
    'https://www.metmuseum.org/art/collection/search/11417',
    'Maker''s Schedule, Manager''s Schedule · Paul Graham',
    'https://paulgraham.com/makersschedule.html',
    false,
    true
  ),
  (
    'COMPOUNDING',
    '1% better today.',
    'Unstoppable in a year.',
    'Small improvements compound quietly until they are undeniable.',
    '/export-assets/venice-turner.jpg',
    'Venice, from the Porch of Madonna della Salute',
    'J. M. W. Turner, ca. 1835',
    'https://www.metmuseum.org/art/collection/search/437853',
    'How to Master Continuous Improvement · James Clear',
    'https://jamesclear.com/continuous-improvement',
    false,
    true
  ),
  (
    'CLEAR THINKING',
    'Strip away noise.',
    'Reason from first principles.',
    'Understanding fundamentals beats memorizing shortcuts.',
    '/export-assets/monet-garden.jpg',
    'The Monet Family in Their Garden at Argenteuil',
    'Edouard Manet, 1874',
    'https://www.metmuseum.org/art/collection/search/436965',
    'First Principles Thinking · Farnam Street',
    'https://fs.blog/first-principles/',
    false,
    true
  ),
  (
    'MENTAL MODELS',
    'Better models,',
    'better decisions.',
    'Build a latticework of ideas you can use every day.',
    '/export-assets/sunflowers.jpg',
    'Sunflowers',
    'Vincent van Gogh, 1887',
    'https://www.metmuseum.org/art/collection/search/436524',
    'Mental Models Explained · Farnam Street',
    'https://fs.blog/mental-models/',
    false,
    true
  );
