import { useEffect, useState } from "react";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import socrates from "@/assets/socrates.jpg.asset.json";
import oxbow from "@/assets/oxbow.jpg.asset.json";
import { supabase } from "@/integrations/supabase/client";

type HeroCard = {
  id?: string;
  url: string;
  title: string;
  artist: string;
  source: string | null;
  kicker: string;
  headlineTop: string;
  headlineBottom: string;
  subtext: string;
  readLabel: string;
  readUrl: string;
  isSponsored?: boolean;
};

const defaultCards: HeroCard[] = [
  {
    url: socrates.url,
    title: "The Death of Socrates",
    artist: "Jacques Louis David, 1787",
    source: "https://www.metmuseum.org/art/collection/search/436105",
    kicker: "ONE DAY AT A TIME",
    headlineTop: "Discipline today.",
    headlineBottom: "A stronger you tomorrow.",
    subtext: "Progress is built in the moments no one sees.",
    readLabel: "Why Small Habits Make a Big Difference · Farnam Street",
    readUrl: "https://fs.blog/habits/",
  },
  {
    url: oxbow.url,
    title: "The Oxbow",
    artist: "Thomas Cole, 1836",
    source: "https://www.metmuseum.org/art/collection/search/10497",
    kicker: "SYSTEMS OVER GOALS",
    headlineTop: "Vote for who",
    headlineBottom: "you want to become.",
    subtext: "Every small action is a vote for your future identity.",
    readLabel: "Identity-Based Habits · James Clear",
    readUrl: "https://jamesclear.com/identity-based-habits",
  },
  {
    url: "/export-assets/wheat-field.jpg",
    title: "Wheat Field with Cypresses",
    artist: "Vincent van Gogh, 1889",
    source: "https://www.metmuseum.org/art/collection/search/436535",
    kicker: "CURIOSITY & EFFORT",
    headlineTop: "Follow what pulls",
    headlineBottom: "you forward.",
    subtext: "Genuine curiosity outlasts brute-force willpower.",
    readLabel: "What Doesn't Seem Like Work? · Paul Graham",
    readUrl: "https://paulgraham.com/work.html",
  },
  {
    url: "/export-assets/washington-delaware.jpg",
    title: "Washington Crossing the Delaware",
    artist: "Emanuel Leutze, 1851",
    source: "https://www.metmuseum.org/art/collection/search/11417",
    kicker: "PROTECT YOUR FOCUS",
    headlineTop: "Guard your hours.",
    headlineBottom: "Build what matters.",
    subtext: "Deep work needs uninterrupted blocks of time.",
    readLabel: "Maker's Schedule, Manager's Schedule · Paul Graham",
    readUrl: "https://paulgraham.com/makersschedule.html",
  },
  {
    url: "/export-assets/venice-turner.jpg",
    title: "Venice, from the Porch of Madonna della Salute",
    artist: "J. M. W. Turner, ca. 1835",
    source: "https://www.metmuseum.org/art/collection/search/437853",
    kicker: "COMPOUNDING",
    headlineTop: "1% better today.",
    headlineBottom: "Unstoppable in a year.",
    subtext: "Small improvements compound quietly until they are undeniable.",
    readLabel: "How to Master Continuous Improvement · James Clear",
    readUrl: "https://jamesclear.com/continuous-improvement",
  },
  {
    url: "/export-assets/monet-garden.jpg",
    title: "The Monet Family in Their Garden at Argenteuil",
    artist: "Edouard Manet, 1874",
    source: "https://www.metmuseum.org/art/collection/search/436965",
    kicker: "CLEAR THINKING",
    headlineTop: "Strip away noise.",
    headlineBottom: "Reason from first principles.",
    subtext: "Understanding fundamentals beats memorizing shortcuts.",
    readLabel: "First Principles Thinking · Farnam Street",
    readUrl: "https://fs.blog/first-principles/",
  },
  {
    url: "/export-assets/sunflowers.jpg",
    title: "Sunflowers",
    artist: "Vincent van Gogh, 1887",
    source: "https://www.metmuseum.org/art/collection/search/436524",
    kicker: "MENTAL MODELS",
    headlineTop: "Better models,",
    headlineBottom: "better decisions.",
    subtext: "Build a latticework of ideas you can use every day.",
    readLabel: "Mental Models Explained · Farnam Street",
    readUrl: "https://fs.blog/mental-models/",
  },
];

function pickRandomArtworkIndex(total: number, exclude: number | null): number {
  if (total <= 1) return 0;
  const candidates = Array.from({ length: total }, (_, i) => i).filter((i) => i !== exclude);
  return candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
}

function recordArticleRead(cardKey: string) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem("upgrade-articles-read");
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed)
      ? parsed.filter(
          (item): item is { key: string; date: string } =>
            typeof item === "object" &&
            item !== null &&
            "key" in item &&
            typeof item.key === "string" &&
            "date" in item &&
            typeof item.date === "string",
        )
      : [];
    const today = new Date().toISOString().slice(0, 10);
    list.push({ key: cardKey, date: today });
    localStorage.setItem("upgrade-articles-read", JSON.stringify(list.slice(-500)));
  } catch {
    // Ignore storage errors
  }
}

function recordCardClick(cardId?: string, fallbackKey?: string) {
  recordArticleRead(cardId ?? fallbackKey ?? "article");
  if (!cardId) return;
  void supabase
    .rpc("record_featured_card_click", { card_id: cardId })
    .then(({ error }) => {
      if (error) console.error("[FeaturedCard] click error:", error.message);
    });
}

export function Hero() {
  const [cards, setCards] = useState<HeroCard[]>(defaultCards);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let active = true;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isPaused = media.matches || localStorage.getItem("upgrade-background-pause") === "true";
    setPaused(isPaused);

    function selectInitial(total: number) {
      const rawLast = localStorage.getItem("upgrade-background-last");
      const last = rawLast !== null && /^\d+$/.test(rawLast) ? Number(rawLast) : null;
      if (isPaused) {
        if (last !== null && last < total) setIndex(last);
        return;
      }
      const initial = pickRandomArtworkIndex(total, last);
      localStorage.setItem("upgrade-background-last", String(initial));
      setIndex(initial);
    }

    selectInitial(defaultCards.length);

    void supabase
      .from("featured_cards")
      .select("*")
      .eq("is_active", true)
      .order("created_at")
      .then(({ data, error }) => {
        if (!active || error || !data?.length) return;
        const remoteCards: HeroCard[] = data.map((row) => ({
          id: row.id,
          url: row.image_url,
          title: row.artwork_title,
          artist: row.artwork_artist,
          source: row.artwork_source,
          kicker: row.kicker,
          headlineTop: row.headline_top,
          headlineBottom: row.headline_bottom,
          subtext: row.subtext,
          readLabel: row.link_label,
          readUrl: row.link_url,
          isSponsored: row.is_sponsored,
        }));
        setCards(remoteCards);
        selectInitial(remoteCards.length);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => {
        const next = pickRandomArtworkIndex(cards.length, prev);
        localStorage.setItem("upgrade-background-last", String(next));
        return next;
      });
    }, 30_000);
    return () => clearInterval(timer);
  }, [paused, cards.length]);

  const art = cards[index] ?? cards[0];

  return (
    <section className="hero">
      <img
        key={art?.url}
        src={art?.url}
        alt={art?.title}
        fetchPriority="high"
        width={4000}
        height={2700}
      />
      <div className="hero-content">
        <div className="flex items-center gap-2 mb-4">
          <p className="uppercase text-[10px] text-hero-foreground/70">{art?.kicker}</p>
          {art?.isSponsored && (
            <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-hero-foreground/15 text-hero-foreground/80">
              Partner
            </span>
          )}
        </div>
        <h2>
          {art?.headlineTop}
          <br />
          {art?.headlineBottom}
        </h2>
        <p className="text-sm mt-4 text-hero-foreground/75">{art?.subtext}</p>
        {art?.readUrl && (
          <a
            href={art.readUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => recordCardClick(art.id, art.readUrl)}
            className="inline-flex items-center gap-1.5 text-xs text-hero-foreground/90 hover:text-hero-foreground underline underline-offset-4 mt-4"
          >
            Read: {art.readLabel} <ArrowUpRight size={13} />
          </a>
        )}
      </div>
      <div className="hero-control flex items-center gap-2">
        {art?.title && (
          <a
            href={art.source ?? art.readUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => recordCardClick(art.id, art.readUrl)}
            className="text-[10px] text-hero-foreground/70 hidden sm:inline"
            title={art.artist}
          >
            {art.title} ↗
          </a>
        )}
        <Button
          variant="ghost"
          size="icon"
          title={paused ? "Resume backgrounds" : "Pause backgrounds"}
          aria-label={paused ? "Resume backgrounds" : "Pause backgrounds"}
          className="text-hero-foreground hover:bg-hero-foreground/15"
          onClick={() => {
            setPaused(!paused);
            localStorage.setItem("upgrade-background-pause", String(!paused));
          }}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </Button>
      </div>
    </section>
  );
}
