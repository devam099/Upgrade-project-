import type { Bundle } from "./store";
import { goalCompletionDates, goalStreakStats } from "./goal-streaks";
import {
  addDays,
  completionRate,
  daysBetween,
  monthRange,
  parseDateStr,
  weekRange,
} from "./upgrade";

export type ReportKind = "week" | "month";

export type PeriodReport = {
  kind: ReportKind;
  periodKey: string;
  periodLabel: string;
  tasksDone: number;
  tasksTotal: number;
  completionPct: number;
  activeDays: number;
  totalDays: number;
  streakCheckins: number;
  activeStreaks: number;
  bestStreak: number;
  habitCompletions: number;
  habitsCount: number;
  journalCount: number;
  articlesReadCount: number;
  badge: string;
};

export type ArticleReadRecord = { key: string; date: string };

export function readStoredArticles(): ArticleReadRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("upgrade-articles-read");
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ArticleReadRecord =>
        typeof item === "object" &&
        item !== null &&
        "key" in item &&
        typeof item.key === "string" &&
        "date" in item &&
        typeof item.date === "string",
    );
  } catch {
    return [];
  }
}

export function buildPeriodReport(
  bundle: Bundle,
  kind: ReportKind,
  anchor: string,
  articles: ArticleReadRecord[] = [],
): PeriodReport {
  const [start, end] = kind === "month" ? monthRange(anchor) : weekRange(anchor);
  const days = daysBetween(start, end);
  const tasks = bundle.tasks.filter((t) => t.date >= start && t.date <= end);
  const tasksDone = tasks.filter((t) => t.done).length;
  const tasksTotal = tasks.length;
  const completionPct = completionRate(tasks);

  const checkinsInRange = bundle.checkins.filter((c) => c.date >= start && c.date <= end);
  const activeDaySet = new Set<string>();
  for (const t of tasks) {
    if (t.done) activeDaySet.add(t.date);
  }
  for (const c of checkinsInRange) {
    activeDaySet.add(c.date);
  }

  let bestStreak = 0;
  for (const goal of bundle.goalStreaks) {
    const habit = bundle.habits.find((h) => h.id === goal.habit_id);
    const dates = goalCompletionDates(goal, bundle.checkins, bundle.tasks);
    const stats = goalStreakStats(dates, end, habit);
    bestStreak = Math.max(bestStreak, stats.best);
  }

  const habitCompletions = tasks.filter((t) => t.done && t.habit_id !== null).length;
  const journalCount = bundle.journal.filter(
    (j) => j.entry_date >= start && j.entry_date <= end,
  ).length;
  const articlesReadCount = articles.filter((a) => a.date >= start && a.date <= end).length;

  const startObj = parseDateStr(start);
  const endObj = parseDateStr(end);
  const periodLabel =
    kind === "month"
      ? startObj.toLocaleDateString("en", { month: "long", year: "numeric" })
      : `${startObj.toLocaleDateString("en", { month: "short", day: "numeric" })} – ${endObj.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}`;

  const periodKey = kind === "month" ? start.slice(0, 7) : start;

  const badge =
    completionPct >= 80 && activeDaySet.size >= Math.ceil(days.length * 0.7)
      ? "Consistency Champion"
      : completionPct >= 50 || activeDaySet.size >= 3
        ? "Momentum Builder"
        : "Fresh Starter";

  return {
    kind,
    periodKey,
    periodLabel,
    tasksDone,
    tasksTotal,
    completionPct,
    activeDays: activeDaySet.size,
    totalDays: days.length,
    streakCheckins: checkinsInRange.length,
    activeStreaks: bundle.goalStreaks.length,
    bestStreak,
    habitCompletions,
    habitsCount: bundle.habits.length,
    journalCount,
    articlesReadCount,
    badge,
  };
}

const WEEK_SEEN_KEY = "upgrade-report-seen-week";
const MONTH_SEEN_KEY = "upgrade-report-seen-month";

export function checkPendingAutoReport(today: string): { kind: ReportKind; anchor: string } | null {
  if (typeof window === "undefined") return null;

  const prevMonthAnchor = addDays(`${today.slice(0, 7)}-01`, -1);
  const prevMonthKey = prevMonthAnchor.slice(0, 7);
  const seenMonth = localStorage.getItem(MONTH_SEEN_KEY);
  if (!seenMonth) {
    localStorage.setItem(MONTH_SEEN_KEY, prevMonthKey);
  } else if (seenMonth < prevMonthKey) {
    return { kind: "month", anchor: prevMonthAnchor };
  }

  const [currentWeekStart] = weekRange(today);
  const prevWeekAnchor = addDays(currentWeekStart, -7);
  const seenWeek = localStorage.getItem(WEEK_SEEN_KEY);
  if (!seenWeek) {
    localStorage.setItem(WEEK_SEEN_KEY, prevWeekAnchor);
  } else if (seenWeek < prevWeekAnchor) {
    return { kind: "week", anchor: prevWeekAnchor };
  }

  return null;
}

export function markReportSeen(kind: ReportKind, periodKey: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(kind === "month" ? MONTH_SEEN_KEY : WEEK_SEEN_KEY, periodKey);
}

export async function renderReportCardPng(params: {
  report: PeriodReport;
  userName: string;
  userEmail: string;
  avatarUrl: string;
}): Promise<Blob | null> {
  if (typeof document === "undefined") return null;
  const { report, userName, userEmail, avatarUrl } = params;
  const width = 1200;
  const height = 760;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const leftW = Math.round(width * 0.22); // ~20% left profile panel

  // Left panel (dark sidebar style)
  ctx.fillStyle = "#1d261a";
  ctx.fillRect(0, 0, leftW, height);

  // Right panel (light card style)
  ctx.fillStyle = "#f8faf7";
  ctx.fillRect(leftW, 0, width - leftW, height);

  // Left panel: Avatar
  const cx = leftW / 2;
  const cy = 150;
  const r = 64;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (avatarUrl) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = "anonymous";
        el.addEventListener("load", () => resolve(el), { once: true });
        el.addEventListener("error", () => reject(new Error("img")), { once: true });
        el.src = avatarUrl;
      });
      ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
    } catch {
      ctx.fillStyle = "#2d3b27";
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = "#9fe236";
      ctx.font = "bold 48px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText((userName || userEmail || "U").slice(0, 1).toUpperCase(), cx, cy);
    }
  } else {
    ctx.fillStyle = "#2d3b27";
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.fillStyle = "#9fe236";
    ctx.font = "bold 48px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText((userName || userEmail || "U").slice(0, 1).toUpperCase(), cx, cy);
  }
  ctx.restore();

  ctx.strokeStyle = "#9fe236";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
  ctx.stroke();

  // Left panel: Name & Branding
  ctx.fillStyle = "#f5f7f4";
  ctx.font = "bold 24px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText((userName || "Upgrade User").slice(0, 18), cx, 265);

  ctx.fillStyle = "#a3b39c";
  ctx.font = "14px sans-serif";
  ctx.fillText(report.kind === "month" ? "MONTHLY REPORT" : "WEEKLY REPORT", cx, 310);

  ctx.fillStyle = "#9fe236";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText("upgrade.", cx, height - 60);

  // Right panel: Header
  const rx = leftW + 56;
  ctx.textAlign = "left";
  ctx.fillStyle = "#5b6b57";
  ctx.font = "bold 14px sans-serif";
  ctx.fillText(report.periodLabel.toUpperCase(), rx, 78);

  ctx.fillStyle = "#182116";
  ctx.font = "bold 40px sans-serif";
  ctx.fillText(
    report.kind === "month" ? "Monthly Progress Report" : "Weekly Progress Report",
    rx,
    126,
  );

  ctx.fillStyle = "#3f7d20";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText(`★ ${report.badge}`, rx, 166);

  // Stats cards grid (3x2)
  const cards = [
    {
      label: "PRODUCTIVITY",
      value: `${report.completionPct}%`,
      sub: `${report.tasksDone} of ${report.tasksTotal} tasks done`,
    },
    {
      label: "ACTIVE DAYS",
      value: `${report.activeDays} / ${report.totalDays}`,
      sub: "Days showing up",
    },
    {
      label: "BEST STREAK",
      value: `${report.bestStreak} days`,
      sub: `${report.streakCheckins} check-ins logged`,
    },
    {
      label: "HABITS BUILT",
      value: `${report.habitCompletions}`,
      sub: `Across ${report.habitsCount} active habits`,
    },
    {
      label: "ARTICLES READ",
      value: `${report.articlesReadCount}`,
      sub: "Featured reads explored",
    },
    {
      label: "REFLECTIONS",
      value: `${report.journalCount}`,
      sub: "Journal entries written",
    },
  ];

  const cols = 3;
  const cardW = 264;
  const cardH = 195;
  const gap = 24;
  const startY = 215;

  cards.forEach((c, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = rx + col * (cardW + gap);
    const y = startY + row * (cardH + gap);

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#dce3d8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#62735e";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(c.label, x + 22, y + 38);

    ctx.fillStyle = "#182116";
    ctx.font = "bold 46px sans-serif";
    ctx.fillText(c.value, x + 22, y + 108);

    ctx.fillStyle = "#5b6b57";
    ctx.font = "15px sans-serif";
    ctx.fillText(c.sub, x + 22, y + 156);
  });

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}
