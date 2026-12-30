import { useState, useRef } from "react";
import { Plus, BookOpen, Pencil, Trash2, ImagePlus, X, Loader2, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogHeader,
  DialogDescription,
} from "@/components/ui/dialog";
import { useBundle, useSave, type Bundle } from "@/lib/store";
import { toDateStr, parseDateStr } from "@/lib/upgrade";
import { supabase } from "@/integrations/supabase/client";
import { VoiceButton } from "./voice";
import { Empty } from "./dashboard";
import type { Tables } from "@/integrations/supabase/types";
export function Journal() {
  const data = useBundle();
  const save = useSave();
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Tables<"journal_entries"> | null>(null);
  const [view, setView] = useState<Tables<"journal_entries"> | null>(null);
  return (
    <main className="page">
      <div className="section-top mb-8">
        <div>
          <p className="small-kicker mb-2">MAKE SPACE FOR YOURSELF</p>
          <h1 className="text-[28px] font-semibold">
            Your journal<span className="text-success">.</span>
          </h1>
          <p className="text-muted-foreground mt-2">
            The ordinary days. The extraordinary moments.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus />
          New entry
        </Button>
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-7">
        <LockKeyhole size={14} />A little corner of the world, just for you.
      </div>
      {data.journal.length === 0 ? (
        <Empty icon={BookOpen} title="Every day has a story">
          Start with what’s on your mind.
        </Empty>
      ) : (
        <div className="space-y-3 max-w-3xl">
          {data.journal.map((j) => (
            <article
              key={j.id}
              className="rounded-lg border border-border bg-card px-6 py-4 hover:border-success/50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <time className="text-xs text-muted-foreground">
                  {parseDateStr(j.entry_date).toLocaleDateString("en", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </time>
                <div className="flex">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit entry ${j.title}`}
                    title="Edit entry"
                    onClick={() => setEdit(j)}
                  >
                    <Pencil size={15} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete entry ${j.title}`}
                    title="Delete entry"
                    onClick={() => {
                      if (window.confirm("Delete this journal entry and its photos?"))
                        save.mutate({ op: "journal.delete", id: j.id });
                    }}
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
              </div>
              <h2 className="mt-1">
                <button
                  type="button"
                  className="text-left text-xl font-semibold text-foreground hover:text-success transition-colors"
                  aria-label={`Open entry ${j.title}`}
                  onClick={() => setView(j)}
                >
                  {j.title || "Untitled entry"}
                </button>
              </h2>
            </article>
          ))}
        </div>
      )}
      {view && (
        <Dialog open onOpenChange={(v) => !v && setView(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{view.title || "Journal entry"}</DialogTitle>
              <DialogDescription>
                {parseDateStr(view.entry_date).toLocaleDateString("en", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </DialogDescription>
            </DialogHeader>
            <p className="journal-body text-sm">{view.body}</p>
            {view.photos.length > 0 && (
              <div className="grid grid-cols-2 gap-3 mt-2">
                {view.photos.map((p) => (
                  <a href={data.photos[p]} key={p} target="_blank" rel="noreferrer">
                    <img
                      src={data.photos[p]}
                      alt="Journal memory"
                      className="aspect-[4/3] object-cover w-full rounded-md"
                      loading="lazy"
                    />
                  </a>
                ))}
              </div>
            )}
            <div className="flex justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setEdit(view);
                  setView(null);
                }}
              >
                <Pencil size={15} />
                Edit
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
      {open && <JournalForm data={data} onClose={() => setOpen(false)} />}
      {edit && <JournalForm data={data} initial={edit} onClose={() => setEdit(null)} />}
    </main>
  );
}
function JournalForm({
  data,
  initial,
  onClose,
}: {
  data: Bundle;
  initial?: Tables<"journal_entries">;
  onClose: () => void;
}) {
  const save = useSave();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [date, setDate] = useState(() => initial?.entry_date ?? toDateStr(new Date()));
  const [photos, setPhotos] = useState(initial?.photos ?? []);
  const [urls, setUrls] = useState<Record<string, string>>(data.photos);
  const [uploading, setUploading] = useState(false);
  const added = useRef<string[]>([]);
  const saved = useRef(false);
  const [error, setError] = useState("");
  async function close() {
    if (!saved.current && added.current.length)
      await supabase.storage.from("journal-photos").remove(added.current);
    onClose();
  }
  async function upload(files: FileList | null) {
    if (!files) return;
    setUploading(true);
    setError("");
    try {
      if (photos.length + files.length > 12) throw new Error("Choose up to 12 photos.");
      for (const f of Array.from(files)) {
        if (!f.type.startsWith("image/") || f.size > 10 * 1024 * 1024)
          throw new Error("Choose an image smaller than 10 MB.");
        const path = `${data.userId}/${crypto.randomUUID()}.${
          f.name
            .split(".")
            .pop()
            ?.replace(/[^a-zA-Z0-9]/g, "") || "jpg"
        }`;
        const r = await supabase.storage.from("journal-photos").upload(path, f);
        if (r.error) throw r.error;
        added.current.push(path);
        const signed = await supabase.storage.from("journal-photos").createSignedUrl(path, 3600);
        if (signed.error) throw signed.error;
        setUrls((u) => ({ ...u, [path]: signed.data.signedUrl }));
        setPhotos((p) => [...p, path]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Photo upload failed.");
    } finally {
      setUploading(false);
    }
  }
  return (
    <Dialog open onOpenChange={(v) => !v && !uploading && !save.isPending && void close()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit your story" : "Today, in your own words"}</DialogTitle>
          <DialogDescription>Private journal entry</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            try {
              await save.mutateAsync({
                op: "journal.save",
                ...(initial ? { id: initial.id } : {}),
                title,
                body,
                entry_date: date,
                photos,
              });
              saved.current = true;
              const removed = [...(initial?.photos ?? []), ...added.current].filter(
                (p) => !photos.includes(p),
              );
              if (removed.length) await supabase.storage.from("journal-photos").remove(removed);
              onClose();
            } catch (e) {
              setError(e instanceof Error ? e.message : "Could not save.");
            }
          }}
        >
          <div className="grid grid-cols-[1fr_150px] gap-3">
            <div>
              <label htmlFor="journal-title" className="form-label">
                Title
              </label>
              <input
                id="journal-title"
                className="form-field"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="A day worth remembering"
              />
            </div>
            <div>
              <label htmlFor="journal-date" className="form-label">
                Date
              </label>
              <input
                id="journal-date"
                className="form-field"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="journal-body" className="form-label">
                Your thoughts
              </label>
              <VoiceButton onText={(s) => setBody((b) => `${b} ${s}`.trim())} />
            </div>
            <textarea
              id="journal-body"
              className="form-field min-h-[220px] leading-relaxed resize-y"
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="What happened today? How did it make you feel?"
            />
          </div>
          {photos.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {photos.map((p) => (
                <div key={p} className="relative">
                  <img
                    src={urls[p]}
                    alt="Journal attachment"
                    className="aspect-square object-cover w-full rounded-md"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="absolute top-1 right-1 size-6"
                    aria-label="Remove photo"
                    onClick={() => setPhotos(photos.filter((x) => x !== p))}
                  >
                    <X size={12} />
                  </Button>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-between items-center gap-3">
            <Button type="button" variant="outline" size="sm" disabled={uploading} asChild>
              <label className="cursor-pointer">
                <ImagePlus size={16} />
                {uploading ? "Uploading…" : "Add photos"}
                <input
                  aria-label="Journal photos"
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(e) => void upload(e.target.files)}
                />
              </label>
            </Button>
            <Button type="submit" disabled={uploading || save.isPending}>
              {save.isPending ? <Loader2 className="animate-spin" /> : <BookOpen size={16} />}Save
              entry
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
