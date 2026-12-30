import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowUpRight,
  BarChart3,
  Eye,
  EyeOff,
  Loader2,
  MousePointerClick,
  Pencil,
  Plus,
  Shield,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getAdminDashboard, adminCommand, type AdminCommand } from "@/lib/admin.functions";
import type { Tables } from "@/integrations/supabase/types";

type FeaturedCard = Tables<"featured_cards">;

export function Admin() {
  const fetchDashboard = useServerFn(getAdminDashboard);
  const runCmd = useServerFn(adminCommand);
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<"cards" | "users" | "admins">("cards");
  const [editingCard, setEditingCard] = useState<FeaturedCard | "new" | null>(null);
  const [newAdminEmail, setNewAdminEmail] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () => fetchDashboard(),
    retry: false,
  });

  const mutate = useMutation({
    mutationFn: (cmd: AdminCommand) => runCmd({ data: cmd }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success("Saved.");
    },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <main className="page flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-muted-foreground" />
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="page max-w-lg py-16 text-center">
        <div className="mx-auto size-12 rounded-full bg-destructive/10 text-destructive grid place-items-center mb-4">
          <ShieldAlert size={22} />
        </div>
        <h1 className="text-2xl font-semibold">Access restricted</h1>
        <p className="text-sm text-muted-foreground mt-2 mb-6">
          {error instanceof Error ? error.message : "Only administrators can open this page."}
        </p>
        <Button asChild>
          <Link to="/dashboard">Back to Dashboard</Link>
        </Button>
      </main>
    );
  }

  const totalClicks = data.cards.reduce((sum, c) => sum + c.clicks, 0);
  const activeCards = data.cards.filter((c) => c.is_active).length;

  return (
    <main className="page">
      <div className="section-top mb-8">
        <div>
          <p className="small-kicker mb-2">
            {data.myRole === "owner" ? "OWNER CONTROL PANEL" : "ADMINISTRATOR PANEL"}
          </p>
          <h1 className="text-[28px] font-semibold">
            Admin<span className="text-success">.</span>
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage featured posters, track clicks, and view user demographics.
          </p>
        </div>
        {tab === "cards" && (
          <Button onClick={() => setEditingCard("new")}>
            <Plus size={16} />
            Add card / sponsor
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="metric">
          <div className="flex justify-between items-center">
            <p className="text-xs text-muted-foreground">Total users</p>
            <Users size={17} className="text-success" />
          </div>
          <div className="metric-value">{data.analytics.totalUsers}</div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {data.analytics.activeLast7Days} active in last 7 days
          </p>
        </div>
        <div className="metric">
          <div className="flex justify-between items-center">
            <p className="text-xs text-muted-foreground">Total card clicks</p>
            <MousePointerClick size={17} className="text-success" />
          </div>
          <div className="metric-value">{totalClicks}</div>
          <p className="text-[11px] text-muted-foreground mt-1">Across all featured cards</p>
        </div>
        <div className="metric">
          <div className="flex justify-between items-center">
            <p className="text-xs text-muted-foreground">Active posters</p>
            <BarChart3 size={17} className="text-success" />
          </div>
          <div className="metric-value">
            {activeCards} / {data.cards.length}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Rotating in hero banner</p>
        </div>
        <div className="metric">
          <div className="flex justify-between items-center">
            <p className="text-xs text-muted-foreground">Administrators</p>
            <Shield size={17} className="text-success" />
          </div>
          <div className="metric-value">{data.admins.length}</div>
          <p className="text-[11px] text-muted-foreground mt-1">
            Your role: <strong className="text-foreground uppercase">{data.myRole}</strong>
          </p>
        </div>
      </div>

      <div className="flex gap-2 border-b border-border pb-3 mb-6">
        {(
          [
            ["cards", "Featured cards & sponsors"],
            ["users", "User analytics"],
            ["admins", "Administrators"],
          ] as const
        ).map(([key, label]) => (
          <Button
            key={key}
            variant={tab === key ? "default" : "ghost"}
            size="sm"
            onClick={() => setTab(key)}
          >
            {label}
          </Button>
        ))}
      </div>

      {tab === "cards" && (
        <section className="space-y-4">
          {data.cards.map((card) => (
            <article
              key={card.id}
              className="border border-border bg-card rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center"
            >
              <img
                src={card.image_url}
                alt={card.artwork_title || card.headline_top}
                className="w-full sm:w-32 h-20 object-cover rounded-lg border border-border shrink-0 bg-muted"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-sm">
                    {card.headline_top} {card.headline_bottom}
                  </h2>
                  {card.is_sponsored && (
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-accent text-success font-medium">
                      Partner
                    </span>
                  )}
                  <span
                    className={`text-[10px] uppercase px-2 py-0.5 rounded font-medium ${
                      card.is_active
                        ? "bg-success/15 text-success"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {card.is_active ? "Active" : "Paused"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1 truncate">{card.link_label}</p>
                <a
                  href={card.link_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-success mt-1 break-all"
                >
                  {card.link_url} <ArrowUpRight size={12} />
                </a>
              </div>
              <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                <div className="text-right pr-2">
                  <p className="text-lg font-semibold leading-none">{card.clicks}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">clicks</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  title={card.is_active ? "Pause card" : "Activate card"}
                  disabled={mutate.isPending}
                  onClick={() =>
                    mutate.mutate({ op: "card.toggle", id: card.id, is_active: !card.is_active })
                  }
                >
                  {card.is_active ? <EyeOff size={15} /> : <Eye size={15} />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Edit card"
                  onClick={() => setEditingCard(card)}
                >
                  <Pencil size={15} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Delete card"
                  className="text-muted-foreground hover:text-destructive"
                  disabled={mutate.isPending}
                  onClick={() => {
                    if (window.confirm("Delete this featured card?")) {
                      mutate.mutate({ op: "card.delete", id: card.id });
                    }
                  }}
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            </article>
          ))}
        </section>
      )}

      {tab === "users" && (
        <section className="space-y-8">
          <div className="grid md:grid-cols-3 gap-5">
            <BreakdownCard
              title="Age groups"
              items={data.analytics.byAgeGroup}
              total={data.analytics.totalUsers}
            />
            <BreakdownCard
              title="Countries"
              items={data.analytics.byCountry}
              total={data.analytics.totalUsers}
            />
            <BreakdownCard
              title="Gender"
              items={data.analytics.byGender}
              total={data.analytics.totalUsers}
            />
          </div>

          <div className="border border-border bg-card rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-sm">Recent users</h2>
              <p className="text-xs text-muted-foreground mt-1">
                Demographics are optionally filled by users in Settings.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground border-b border-border bg-muted/30">
                  <tr>
                    <th className="px-5 py-3 font-medium">Email</th>
                    <th className="px-5 py-3 font-medium">Age group</th>
                    <th className="px-5 py-3 font-medium">Country</th>
                    <th className="px-5 py-3 font-medium">Gender</th>
                    <th className="px-5 py-3 font-medium">Last active</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.analytics.recentUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-6 text-center text-muted-foreground">
                        No user profiles recorded yet.
                      </td>
                    </tr>
                  ) : (
                    data.analytics.recentUsers.map((u) => (
                      <tr key={u.user_id}>
                        <td className="px-5 py-3">{u.email || "—"}</td>
                        <td className="px-5 py-3 text-muted-foreground">{u.age_group || "—"}</td>
                        <td className="px-5 py-3 text-muted-foreground">{u.country || "—"}</td>
                        <td className="px-5 py-3 text-muted-foreground">{u.gender || "—"}</td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {new Date(u.last_seen_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {tab === "admins" && (
        <section className="max-w-xl space-y-6">
          {data.myRole === "owner" ? (
            <form
              className="border border-border bg-card rounded-xl p-5 flex flex-col sm:flex-row gap-3"
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                if (!newAdminEmail.trim()) return;
                mutate.mutate(
                  { op: "role.add", email: newAdminEmail.trim() },
                  { onSuccess: () => setNewAdminEmail("") },
                );
              }}
            >
              <input
                type="email"
                required
                placeholder="teammate@example.com"
                className="form-field flex-1"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
              />
              <Button disabled={mutate.isPending}>
                <Plus size={15} />
                Make admin
              </Button>
            </form>
          ) : (
            <p className="text-xs text-muted-foreground border border-border rounded-lg p-4">
              Only the main owner can add or remove administrators.
            </p>
          )}

          <div className="border border-border bg-card rounded-xl divide-y divide-border">
            {data.admins.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{a.email}</p>
                  <p className="text-xs text-muted-foreground">
                    {a.role === "owner" ? "Main Owner (protected)" : "Administrator"}
                  </p>
                </div>
                {data.myRole === "owner" && a.role !== "owner" && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive"
                    title="Remove admin"
                    disabled={mutate.isPending}
                    onClick={() => mutate.mutate({ op: "role.remove", id: a.id })}
                  >
                    <Trash2 size={15} />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {editingCard && (
        <CardForm
          initial={editingCard === "new" ? undefined : editingCard}
          busy={mutate.isPending}
          onSave={(cmd) => mutate.mutate(cmd, { onSuccess: () => setEditingCard(null) })}
          onClose={() => setEditingCard(null)}
        />
      )}
    </main>
  );
}

function BreakdownCard({
  title,
  items,
  total,
}: {
  title: string;
  items: { label: string; count: number }[];
  total: number;
}) {
  return (
    <div className="border border-border bg-card rounded-xl p-5">
      <h2 className="font-semibold text-sm mb-4">{title}</h2>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">No data yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const pct = total ? Math.round((item.count / total) * 100) : 0;
            return (
              <div key={item.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span>{item.label}</span>
                  <span className="text-muted-foreground">
                    {item.count} ({pct}%)
                  </span>
                </div>
                <div className="progress-track">
                  <span style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CardForm({
  initial,
  busy,
  onSave,
  onClose,
}: {
  initial?: FeaturedCard | undefined;
  busy: boolean;
  onSave: (cmd: AdminCommand) => void;
  onClose: () => void;
}) {
  const [kicker, setKicker] = useState(initial?.kicker ?? "RECOMMENDED READ");
  const [headlineTop, setHeadlineTop] = useState(initial?.headline_top ?? "");
  const [headlineBottom, setHeadlineBottom] = useState(initial?.headline_bottom ?? "");
  const [subtext, setSubtext] = useState(initial?.subtext ?? "");
  const [imageUrl, setImageUrl] = useState(initial?.image_url ?? "");
  const [artworkTitle, setArtworkTitle] = useState(initial?.artwork_title ?? "");
  const [artworkArtist, setArtworkArtist] = useState(initial?.artwork_artist ?? "");
  const [linkLabel, setLinkLabel] = useState(initial?.link_label ?? "");
  const [linkUrl, setLinkUrl] = useState(initial?.link_url ?? "");
  const [isSponsored, setIsSponsored] = useState(initial?.is_sponsored ?? false);
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit featured card" : "Add featured card / sponsor"}</DialogTitle>
          <DialogDescription>
            Paste an image URL, a short hook, and the destination link (article, book, or affiliate URL).
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSave({
              op: "card.save",
              ...(initial ? { id: initial.id } : {}),
              kicker,
              headline_top: headlineTop,
              headline_bottom: headlineBottom,
              subtext,
              image_url: imageUrl,
              artwork_title: artworkTitle,
              artwork_artist: artworkArtist,
              artwork_source: null,
              link_label: linkLabel,
              link_url: linkUrl,
              is_sponsored: isSponsored,
              is_active: isActive,
            });
          }}
        >
          <div>
            <label className="form-label" htmlFor="fc-kicker">
              Tag / Kicker
            </label>
            <input
              id="fc-kicker"
              className="form-field"
              required
              value={kicker}
              onChange={(e) => setKicker(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label" htmlFor="fc-top">
                Headline line 1
              </label>
              <input
                id="fc-top"
                className="form-field"
                required
                placeholder="e.g. Read Harry Potter"
                value={headlineTop}
                onChange={(e) => setHeadlineTop(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label" htmlFor="fc-bottom">
                Headline line 2
              </label>
              <input
                id="fc-bottom"
                className="form-field"
                placeholder="e.g. Spark your imagination."
                value={headlineBottom}
                onChange={(e) => setHeadlineBottom(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="form-label" htmlFor="fc-sub">
              Short description
            </label>
            <input
              id="fc-sub"
              className="form-field"
              placeholder="Why should they click?"
              value={subtext}
              onChange={(e) => setSubtext(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="fc-img">
              Poster image URL (or /export-assets/...)
            </label>
            <input
              id="fc-img"
              className="form-field"
              required
              placeholder="https://..."
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label" htmlFor="fc-art">
                Poster credit (optional)
              </label>
              <input
                id="fc-art"
                className="form-field"
                value={artworkTitle}
                onChange={(e) => setArtworkTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label" htmlFor="fc-artist">
                Author / Artist (optional)
              </label>
              <input
                id="fc-artist"
                className="form-field"
                value={artworkArtist}
                onChange={(e) => setArtworkArtist(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="form-label" htmlFor="fc-label">
              Link button text
            </label>
            <input
              id="fc-label"
              className="form-field"
              required
              placeholder="e.g. Harry Potter Box Set · Amazon"
              value={linkLabel}
              onChange={(e) => setLinkLabel(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="fc-url">
              Destination URL (article or affiliate link)
            </label>
            <input
              id="fc-url"
              type="url"
              className="form-field"
              required
              placeholder="https://..."
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isSponsored}
                onChange={(e) => setIsSponsored(e.target.checked)}
              />
              Sponsored / Partner badge
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Active in rotation
            </label>
          </div>
          <Button className="w-full" disabled={busy}>
            {busy ? "Saving..." : "Save card"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
