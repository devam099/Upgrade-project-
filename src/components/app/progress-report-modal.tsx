import { useState } from "react";
import {
  Award,
  BookOpen,
  CalendarCheck2,
  CheckCheck,
  Download,
  Flame,
  Newspaper,
  Repeat2,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getMyProfile } from "@/lib/admin.functions";
import {
  buildPeriodReport,
  readStoredArticles,
  renderReportCardPng,
  type ReportKind,
} from "@/lib/report-utils";
import { useBundle } from "@/lib/store";
import { useSession } from "./session";

export function ProgressReportModal({
  open,
  kind,
  anchor,
  onKindChange,
  onClose,
}: {
  open: boolean;
  kind: ReportKind;
  anchor: string;
  onKindChange?: (next: ReportKind) => void;
  onClose: () => void;
}) {
  const { user } = useSession();
  const bundle = useBundle();
  const fetchProfile = useServerFn(getMyProfile);
  const [exporting, setExporting] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ["my-profile", user?.id ?? null],
    queryFn: () => fetchProfile(),
    enabled: Boolean(user && open),
    staleTime: 60_000,
    retry: false,
  });

  if (!open) return null;

  const articles = readStoredArticles();
  const report = buildPeriodReport(bundle, kind, anchor, articles);
  const userName = profile?.full_name || user?.email?.split("@")[0] || "Upgrade User";
  const avatarUrl = profile?.avatar_url || "";
  const initial = userName.slice(0, 1).toUpperCase();

  async function handleDownload() {
    setExporting(true);
    try {
      const blob = await renderReportCardPng({
        report,
        userName,
        userEmail: user?.email ?? "",
        avatarUrl,
      });
      if (!blob) throw new Error("Could not generate report image.");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `upgrade-${report.kind}-report-${report.periodKey}.png`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Report image downloaded! Ready to post on Instagram.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to download report.");
    } finally {
      setExporting(false);
    }
  }

  async function handleShare() {
    setExporting(true);
    try {
      const blob = await renderReportCardPng({
        report,
        userName,
        userEmail: user?.email ?? "",
        avatarUrl,
      });
      if (!blob) throw new Error("Could not generate report image.");
      const file = new File([blob], `upgrade-${report.kind}-report.png`, { type: "image/png" });
      const text = `My Upgrade ${report.kind === "month" ? "Monthly" : "Weekly"} Report (${report.periodLabel}): ${report.completionPct}% productivity, ${report.activeDays}/${report.totalDays} active days, and ${report.bestStreak}-day best streak!`;

      if (typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: "My Upgrade Progress Report",
          text,
          files: [file],
        });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `upgrade-${report.kind}-report-${report.periodKey}.png`;
        a.click();
        URL.revokeObjectURL(url);
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
        }
        toast.success("Image downloaded & caption copied — ready to share on Instagram!");
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      toast.error(err instanceof Error ? err.message : "Could not share report.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_4fr]">
          {/* Left 20% Profile Sidebar */}
          <div className="bg-sidebar text-sidebar-foreground p-6 flex flex-col items-center justify-between text-center gap-4">
            <div className="flex flex-col items-center">
              <div className="size-20 rounded-full border-2 border-primary bg-accent text-success grid place-items-center text-2xl font-bold overflow-hidden mb-3">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={userName} className="size-full object-cover" />
                ) : (
                  initial
                )}
              </div>
              <p className="font-semibold text-sm break-words">{userName}</p>
              <p className="text-[11px] text-sidebar-foreground/65 mt-1 uppercase tracking-wider">
                {report.kind === "month" ? "Monthly" : "Weekly"} Report
              </p>
            </div>
            <div className="pt-4 border-t border-sidebar-foreground/15 w-full">
              <span className="font-display font-bold text-lg text-primary">upgrade.</span>
            </div>
          </div>

          {/* Right 80% Report Metrics */}
          <div className="p-6 bg-background">
            <DialogHeader className="text-left mb-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
                <div>
                  <p className="small-kicker">{report.periodLabel}</p>
                  <DialogTitle className="text-xl mt-1">
                    {report.kind === "month" ? "Monthly Progress Report" : "Weekly Progress Report"}
                  </DialogTitle>
                </div>
                {onKindChange && (
                  <div className="flex bg-secondary p-1 rounded-md">
                    <Button
                      size="sm"
                      variant={kind === "week" ? "outline" : "ghost"}
                      onClick={() => onKindChange("week")}
                    >
                      Week
                    </Button>
                    <Button
                      size="sm"
                      variant={kind === "month" ? "outline" : "ghost"}
                      onClick={() => onKindChange("month")}
                    >
                      Month
                    </Button>
                  </div>
                )}
              </div>
              <DialogDescription className="flex items-center gap-1.5 text-success font-medium pt-1">
                <Award size={15} />
                {report.badge}
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
              <ReportStat
                icon={CheckCheck}
                label="Productivity"
                value={`${report.completionPct}%`}
                sub={`${report.tasksDone} / ${report.tasksTotal} tasks done`}
              />
              <ReportStat
                icon={CalendarCheck2}
                label="Active days"
                value={`${report.activeDays} / ${report.totalDays}`}
                sub="Days showing up"
              />
              <ReportStat
                icon={Flame}
                label="Best streak"
                value={`${report.bestStreak} days`}
                sub={`${report.streakCheckins} check-ins`}
              />
              <ReportStat
                icon={Repeat2}
                label="Habits built"
                value={`${report.habitCompletions}`}
                sub={`Across ${report.habitsCount} habits`}
              />
              <ReportStat
                icon={Newspaper}
                label="Articles read"
                value={`${report.articlesReadCount}`}
                sub="Banner posters opened"
              />
              <ReportStat
                icon={BookOpen}
                label="Reflections"
                value={`${report.journalCount}`}
                sub="Journal entries"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-border">
              <Button
                variant="outline"
                size="sm"
                disabled={exporting}
                onClick={() => void handleDownload()}
              >
                <Download size={14} />
                Download PNG
              </Button>
              <Button size="sm" disabled={exporting} onClick={() => void handleShare()}>
                <Share2 size={14} />
                Share to Instagram / Social
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ReportStat({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: typeof CheckCheck;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-3.5">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{label}</span>
        <Icon size={14} className="text-success shrink-0" />
      </div>
      <div className="text-2xl font-display font-semibold mt-1.5">{value}</div>
      <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p>
    </div>
  );
}
