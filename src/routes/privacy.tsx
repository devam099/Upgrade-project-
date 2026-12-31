import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/store";

export const Route = createFileRoute("/privacy")({
  head: () => pageHead("Privacy Policy", "How Upgrade collects, uses, and protects your data."),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <main className="page max-w-3xl">
      <div className="mb-6">
        <Button asChild variant="ghost" size="sm">
          <Link to="/auth">
            <ArrowLeft size={15} />
            Back
          </Link>
        </Button>
      </div>

      <p className="small-kicker mb-2">LEGAL &amp; PRIVACY</p>
      <h1 className="text-3xl font-semibold mb-2">
        Privacy Policy<span className="text-success">.</span>
      </h1>
      <p className="text-xs text-muted-foreground mb-8">Last updated: December 31, 2026</p>

      <div className="space-y-6 text-sm leading-relaxed text-foreground/90">
        <section className="border border-border bg-card rounded-xl p-5 space-y-2">
          <h2 className="font-semibold text-base">1. Information we collect</h2>
          <p className="text-muted-foreground">
            When you create an account or use Upgrade, we collect only the information needed to
            run your private workspace:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
            <li>
              <strong>Account details:</strong> Email address and authentication credentials (or
              basic profile info from Google Sign-In).
            </li>
            <li>
              <strong>Profile details:</strong> Name, date of birth, gender, country, preferred app
              language, profile photo, and how you heard about Upgrade.
            </li>
            <li>
              <strong>Your workspace data:</strong> Daily tasks, habits, weekly targets, goal
              streaks, journal entries, and uploaded journal photos.
            </li>
            <li>
              <strong>Notifications (optional):</strong> Browser push subscription tokens if you
              enable Task Reminders in Settings.
            </li>
          </ul>
        </section>

        <section className="border border-border bg-card rounded-xl p-5 space-y-2">
          <h2 className="font-semibold text-base">2. How we use your data</h2>
          <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
            <li>To display and sync your tasks, habits, streaks, and journal across sessions.</li>
            <li>To send task and check-in reminders when you enable notifications.</li>
            <li>
              To understand high-level audience demographics (such as age group, country, and
              language) and improve Upgrade.
            </li>
            <li>We do not sell your personal data, tasks, or journal entries to third parties.</li>
          </ul>
        </section>

        <section className="border border-border bg-card rounded-xl p-5 space-y-2">
          <h2 className="font-semibold text-base">3. Storage, offline cache &amp; security</h2>
          <p className="text-muted-foreground">
            Your account data is stored in Supabase (PostgreSQL and private storage buckets)
            protected by Row Level Security so only you can access your tasks, habits, streaks, and
            journal entries. For offline support, your device may temporarily cache your workspace and
            pending changes locally in your browser&apos;s IndexedDB and localStorage, which are
            cleared when you sign out.
          </p>
        </section>

        <section className="border border-border bg-card rounded-xl p-5 space-y-2">
          <h2 className="font-semibold text-base">4. External links &amp; affiliate disclosure</h2>
          <p className="text-muted-foreground">
            The dashboard banner may feature educational articles, books, courses, or partner
            recommendations. Some links may be affiliate links, meaning Upgrade may earn a small
            commission if you make a purchase or sign up—at no extra cost to you. Clicking an
            external link opens a third-party website with its own privacy policy, and we record
            anonymous total click counts per card.
          </p>
        </section>

        <section className="border border-border bg-card rounded-xl p-5 space-y-2">
          <h2 className="font-semibold text-base">5. Age eligibility (6+)</h2>
          <p className="text-muted-foreground">
            Upgrade is intended for users aged <strong>6 years and older</strong>. If you are under
            the age of digital consent in your country (such as under 13), please create and use your
            account with a parent or legal guardian&apos;s permission. We do not knowingly collect
            data from children under 6, and any account found to belong to a child under 6 will be
            deleted promptly.
          </p>
        </section>

        <section className="border border-border bg-card rounded-xl p-5 space-y-2">
          <h2 className="font-semibold text-base">6. Your rights, account deletion &amp; contact</h2>
          <p className="text-muted-foreground">
            You can update your profile anytime on the Profile page and delete individual tasks,
            habits, streaks, or journal entries directly inside the app.
          </p>
          <p className="text-muted-foreground">
            To request complete deletion of your account and all associated data (profile, tasks,
            habits, streaks, journal entries, uploaded photos, and push subscriptions), email{" "}
            <a href="mailto:upgradehelpsupport@gmail.com" className="text-success underline">
              upgradehelpsupport@gmail.com
            </a>{" "}
            from your registered email address with the subject{" "}
            <strong>&ldquo;Delete my Upgrade account&rdquo;</strong>. Verified requests are
            permanently deleted within 7 days.
          </p>
        </section>
      </div>

      <p className="text-xs text-muted-foreground flex gap-2 mt-8 items-center">
        <ShieldCheck size={15} className="text-success" />
        Your tasks, journal and streak are private.
      </p>
    </main>
  );
}
