import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fetchLinkPreview, type AdminCommand } from "@/lib/admin.functions";
import type { Tables } from "@/integrations/supabase/types";

type FeaturedCard = Tables<"featured_cards">;

export function CardForm({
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
  const [fetching, setFetching] = useState(false);
  const fetchPreview = useServerFn(fetchLinkPreview);

  async function autoFillFromUrl(targetUrl: string) {
    const trimmed = targetUrl.trim();
    if (!/^https?:\/\//i.test(trimmed)) {
      toast.error("Paste a valid https:// link first.");
      return;
    }
    setFetching(true);
    try {
      const meta = await fetchPreview({ data: { url: trimmed } });
      setKicker(meta.kicker);
      setHeadlineTop(meta.headline_top);
      setHeadlineBottom(meta.headline_bottom);
      setSubtext(meta.subtext);
      setImageUrl(meta.image_url);
      setArtworkTitle(meta.artwork_title);
      setArtworkArtist(meta.artwork_artist);
      setLinkLabel(meta.link_label);
      setLinkUrl(meta.link_url);
      toast.success("Details filled from link!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not read details from that link.");
    } finally {
      setFetching(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit featured card" : "Add featured card / sponsor"}</DialogTitle>
          <DialogDescription>
            Paste the post or product URL below and click Auto-fill to populate all fields
            automatically.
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
            <label className="form-label" htmlFor="fc-url">
              Post / Product URL
            </label>
            <div className="flex gap-2">
              <input
                id="fc-url"
                type="url"
                className="form-field flex-1"
                required
                placeholder="https://..."
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData("text").trim();
                  if (!initial && !headlineTop && /^https?:\/\//i.test(pasted)) {
                    setTimeout(() => void autoFillFromUrl(pasted), 0);
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                disabled={fetching || !linkUrl.trim()}
                onClick={() => void autoFillFromUrl(linkUrl)}
              >
                {fetching ? <Loader2 size={14} className="animate-spin" /> : "Auto-fill"}
              </Button>
            </div>
          </div>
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
