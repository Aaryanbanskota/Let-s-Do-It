import { useMemo, useState } from "react";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Clock,
  Flame,
  Maximize2,
  Target,
  Trophy,
  X,
} from "lucide-react";

import { NumericStepper } from "@/components/ui/numeric-stepper";
import { formatDateKey, formatMinutesAsHoursMins } from "@/hooks/useStudyStore";
import { playTickSound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type { StudySession, SubjectItem } from "@/types/app";

interface AnalyticsViewProps {
  stats: {
    todayKey: string;
    todayMinutes: number;
    targetMinutes: number;
    completionPercent: number;
    remainingMinutes: number;
    totalMinutesAll: number;
    totalHoursSpent: number;
    streak: number;
    dailyAverageMinutes: number;
    byDate: Map<string, number>;
    mostProductiveLabel: string;
    lastProductiveLabel: string;
  };
  subjects?: SubjectItem[];
  sessions?: StudySession[];
  targetHours: number;
  playSound: boolean;
  onChangeTargetHours: (hours: number) => void;
}

type FocusedPanel = "trends" | "activity" | null;
type TrendRange = "month" | "week";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const SHORT_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function buildSmoothSvgPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const mx = (p0.x + p1.x) / 2;
    d += ` C ${mx.toFixed(1)} ${p0.y.toFixed(1)}, ${mx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

/**
 * Redesigned Analytics Dashboard:
 * - Hero KPI strip (Today, Total Studied, Streak, Best Day)
 * - Daily Goal ring + interactive Target Hours stepper
 * - Interactive Focus Trends (This Month smooth area curve with live hover crosshair OR Last 7 Days bars)
 * - Subject Breakdown progress bars + 18-Week Activity Heatmap with legend
 */
export function AnalyticsView({
  stats,
  subjects = [],
  sessions = [],
  targetHours,
  playSound,
  onChangeTargetHours,
}: AnalyticsViewProps) {
  const [focusedPanel, setFocusedPanel] = useState<FocusedPanel>(null);
  const [trendRange, setTrendRange] = useState<TrendRange>("month");
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [hoveredHeatmapCell, setHoveredHeatmapCell] = useState<{
    date: string;
    minutes: number;
  } | null>(null);

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const chartData = useMemo(
    () =>
      Array.from({ length: daysInMonth }, (_, i) => {
        const day = i + 1;
        const key = formatDateKey(new Date(year, month, day));
        const mins = stats.byDate.get(key) ?? 0;
        return {
          day,
          dateKey: key,
          mins,
          hrs: Number((mins / 60).toFixed(2)),
        };
      }),
    [daysInMonth, month, stats.byDate, year]
  );

  const weeklyBars = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date();
      dt.setDate(dt.getDate() - (6 - i));
      const key = formatDateKey(dt);
      const mins = stats.byDate.get(key) ?? 0;
      return {
        label: SHORT_WEEKDAYS[dt.getDay()],
        dateKey: key,
        mins,
        hrs: Number((mins / 60).toFixed(1)),
        isToday: i === 6,
      };
    });
  }, [stats.byDate]);

  const weeklyMaxMins = Math.max(60, ...weeklyBars.map((b) => b.mins));

  const maxHrs = Math.max(2, ...chartData.map((p) => Math.ceil(p.hrs * 2) / 2));
  const W = 720;
  const H = 220;
  const PAD_L = 42;
  const PAD_R = 16;
  const PAD_T = 20;
  const PAD_B = 28;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const coords = chartData.map((p, i) => ({
    ...p,
    x: PAD_L + (i / Math.max(1, daysInMonth - 1)) * plotW,
    y: PAD_T + plotH - (p.hrs / maxHrs) * plotH,
  }));

  const smoothLine = buildSmoothSvgPath(coords);
  const areaPath =
    coords.length > 0
      ? `${smoothLine} L ${coords[coords.length - 1].x.toFixed(1)} ${(PAD_T + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(PAD_T + plotH).toFixed(1)} Z`
      : "";

  const activeHover =
    hoveredDayIdx !== null ? coords[hoveredDayIdx] ?? null : null;

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const ringOffset =
    circumference - (stats.completionPercent / 100) * circumference;

  // Subject breakdown from sessions (fallback to subject.minutesStudied if no sessions)
  const subjectBreakdown = useMemo(() => {
    const bySub = new Map<string, { minutes: number; count: number }>();
    let generalMins = 0;
    let generalCount = 0;

    for (const s of sessions) {
      if (s.subjectId) {
        const cur = bySub.get(s.subjectId) ?? { minutes: 0, count: 0 };
        cur.minutes += s.minutes;
        cur.count += 1;
        bySub.set(s.subjectId, cur);
      } else {
        generalMins += s.minutes;
        generalCount += 1;
      }
    }

    const rows = subjects
      .map((sub) => {
        const entry = bySub.get(sub.id);
        const mins = entry ? entry.minutes : sub.minutesStudied;
        return {
          id: sub.id,
          name: sub.name,
          color: sub.color || "#3b82f6",
          minutes: mins,
          count: entry?.count ?? 0,
        };
      })
      .filter((r) => r.minutes > 0);

    if (generalMins > 0) {
      rows.push({
        id: "general",
        name: "General Study",
        color: "#a1a1aa",
        minutes: generalMins,
        count: generalCount,
      });
    }

    rows.sort((a, b) => b.minutes - a.minutes);
    const total = rows.reduce((sum, r) => sum + r.minutes, 0) || 1;
    return rows.map((r) => ({
      ...r,
      percent: Math.round((r.minutes / total) * 100),
    }));
  }, [sessions, subjects]);

  // 126 days (18 weeks x 7 days) heatmap
  const heatmapCells = useMemo(() => {
    return Array.from({ length: 126 }, (_, i) => {
      const dt = new Date();
      dt.setDate(dt.getDate() - (125 - i));
      const key = formatDateKey(dt);
      const mins = stats.byDate.get(key) ?? 0;
      return { key, mins };
    });
  }, [stats.byDate]);

  const activeDaysInHeatmap = heatmapCells.filter((c) => c.mins > 0).length;

  const openPanel = (panel: FocusedPanel) => {
    playTickSound(playSound);
    setFocusedPanel(panel);
  };

  return (
    <div className="relative h-full w-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-3 py-4 pb-24 sm:px-6 lg:pb-8">
        {/* Top Hero KPI Strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <div className="rounded-2xl border border-white/10 bg-zinc-950/55 p-4 backdrop-blur-xl transition-colors hover:border-white/20">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Today&apos;s Focus
              </span>
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Clock className="size-3.5" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
              {formatMinutesAsHoursMins(stats.todayMinutes)}
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
              {stats.completionPercent}% of {targetHours}h daily goal
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-950/55 p-4 backdrop-blur-xl transition-colors hover:border-white/20">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Total Studied
              </span>
              <span className="flex size-7 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400">
                <BarChart3 className="size-3.5" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
              {stats.totalHoursSpent}h
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
              {sessions.length} logged {sessions.length === 1 ? "session" : "sessions"}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-950/55 p-4 backdrop-blur-xl transition-colors hover:border-white/20">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Current Streak
              </span>
              <span className="flex size-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
                <Flame className="size-3.5" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
              {stats.streak}d
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
              Avg {formatMinutesAsHoursMins(stats.dailyAverageMinutes)} / active day
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-950/55 p-4 backdrop-blur-xl transition-colors hover:border-white/20">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Peak Day
              </span>
              <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <Trophy className="size-3.5" />
              </span>
            </div>
            <p className="mt-2.5 truncate text-lg font-semibold tracking-tight sm:text-xl">
              {stats.mostProductiveLabel}
            </p>
            <p className="mt-1.5 truncate font-mono text-[11px] text-muted-foreground">
              Last: {stats.lastProductiveLabel}
            </p>
          </div>
        </div>

        {/* Middle Bento Row: Daily Goal Ring + Interactive Focus Trends */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[340px_1fr]">
          {/* Daily Goal & Target Control Card */}
          <div className="flex flex-col justify-between gap-5 rounded-2xl border border-white/10 bg-zinc-950/55 p-5 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="size-4 text-primary" />
                <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  Daily Rhythm
                </h3>
              </div>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {stats.todayKey}
              </span>
            </div>

            <div className="flex items-center justify-center py-1">
              <div className="relative flex size-36 items-center justify-center">
                <svg className="size-36 -rotate-90" viewBox="0 0 128 128">
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.12"
                    strokeWidth="9"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={ringOffset}
                    className={cn(
                      "transition-all duration-700",
                      stats.completionPercent >= 100
                        ? "text-emerald-400"
                        : "text-primary"
                    )}
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="font-mono text-3xl font-bold tracking-tight">
                    {stats.completionPercent}%
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    of {targetHours}h
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  Daily Target
                </span>
                <NumericStepper
                  value={targetHours}
                  min={1}
                  max={16}
                  suffix="h"
                  onChange={(val) => {
                    playTickSound(playSound);
                    onChangeTargetHours(val);
                  }}
                  className="h-8 bg-background/60"
                  inputClassName="w-8 text-xs"
                />
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    stats.completionPercent >= 100
                      ? "bg-emerald-400"
                      : "bg-primary"
                  )}
                  style={{ width: `${stats.completionPercent}%` }}
                />
              </div>

              <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                <span>{formatMinutesAsHoursMins(stats.todayMinutes)} done</span>
                <span>
                  {stats.remainingMinutes === 0
                    ? "Goal reached!"
                    : `${formatMinutesAsHoursMins(stats.remainingMinutes)} left`}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Focus Trends Card */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-zinc-950/55 p-5 backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  Focus Trends
                </p>
                <p className="mt-0.5 text-sm font-medium">
                  {trendRange === "month"
                    ? `${MONTH_NAMES[month]} ${year}`
                    : "Last 7 Days"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center rounded-full border border-white/10 bg-white/5 p-0.5 font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      playTickSound(playSound);
                      setTrendRange("month");
                    }}
                    className={cn(
                      "rounded-full px-3 py-1 transition-colors",
                      trendRange === "month"
                        ? "bg-white text-black font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Month
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTickSound(playSound);
                      setTrendRange("week");
                    }}
                    className={cn(
                      "rounded-full px-3 py-1 transition-colors",
                      trendRange === "week"
                        ? "bg-white text-black font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    7 Days
                  </button>
                </div>

                {trendRange === "month" && (
                  <button
                    type="button"
                    onClick={() => openPanel("trends")}
                    aria-label="Expand monthly trends"
                    className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Maximize2 className="size-3.5" />
                  </button>
                )}
              </div>
            </div>

            {trendRange === "month" ? (
              <div className="relative select-none">
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  className="h-52 w-full overflow-visible sm:h-56"
                  onMouseLeave={() => setHoveredDayIdx(null)}
                >
                  <defs>
                    <linearGradient id="inlineTrendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="currentColor" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = PAD_T + plotH - ratio * plotH;
                    const labelVal = (ratio * maxHrs).toFixed(1).replace(/\.0$/, "");
                    return (
                      <g key={ratio}>
                        <line
                          x1={PAD_L}
                          y1={y}
                          x2={W - PAD_R}
                          y2={y}
                          stroke="currentColor"
                          strokeOpacity="0.08"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={PAD_L - 10}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-muted-foreground font-mono text-[10px]"
                        >
                          {labelVal}h
                        </text>
                      </g>
                    );
                  })}

                  <path d={areaPath} fill="url(#inlineTrendGrad)" className="text-primary" />
                  <path
                    d={smoothLine}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    className="text-primary"
                  />

                  {coords.map((c, idx) => {
                    const showLabel =
                      c.day === 1 ||
                      c.day === daysInMonth ||
                      c.day % 5 === 0 ||
                      idx === hoveredDayIdx;
                    if (!showLabel) return null;
                    return (
                      <text
                        key={c.day}
                        x={c.x}
                        y={H - 6}
                        textAnchor="middle"
                        className={cn(
                          "font-mono text-[10px]",
                          idx === hoveredDayIdx
                            ? "fill-foreground font-semibold"
                            : "fill-muted-foreground"
                        )}
                      >
                        {c.day}
                      </text>
                    );
                  })}

                  {activeHover && (
                    <g>
                      <line
                        x1={activeHover.x}
                        y1={PAD_T}
                        x2={activeHover.x}
                        y2={PAD_T + plotH}
                        stroke="rgba(255,255,255,0.4)"
                        strokeWidth="1"
                      />
                      <circle
                        cx={activeHover.x}
                        cy={activeHover.y}
                        r="5"
                        fill="#ffffff"
                      />
                    </g>
                  )}

                  {coords.map((c, idx) => (
                    <rect
                      key={c.day}
                      x={c.x - plotW / (daysInMonth * 2)}
                      y={PAD_T}
                      width={plotW / daysInMonth}
                      height={plotH}
                      fill="transparent"
                      onMouseEnter={() => setHoveredDayIdx(idx)}
                    />
                  ))}
                </svg>

                {activeHover && (
                  <div
                    style={{
                      left: `${Math.min(72, Math.max(10, (activeHover.x / W) * 100))}%`,
                    }}
                    className="pointer-events-none absolute top-2 rounded-xl border border-white/15 bg-zinc-900/95 px-3 py-2 text-xs shadow-xl backdrop-blur-md"
                  >
                    <p className="font-mono font-semibold text-white">
                      {activeHover.dateKey}
                    </p>
                    <p className="mt-0.5 font-mono text-white/75">
                      {formatMinutesAsHoursMins(activeHover.mins)} ({activeHover.hrs.toFixed(1)}h)
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-52 items-end justify-between gap-2 pt-4 sm:h-56 sm:gap-4">
                {weeklyBars.map((bar) => {
                  const pct = Math.max(6, Math.round((bar.mins / weeklyMaxMins) * 100));
                  return (
                    <div
                      key={bar.dateKey}
                      className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
                    >
                      <span className="font-mono text-[10px] text-muted-foreground opacity-80 transition-opacity group-hover:opacity-100">
                        {bar.mins > 0 ? formatMinutesAsHoursMins(bar.mins) : "0m"}
                      </span>
                      <div className="flex h-36 w-full max-w-10 items-end rounded-lg bg-white/[0.04] p-1">
                        <div
                          style={{ height: `${bar.mins > 0 ? pct : 4}%` }}
                          className={cn(
                            "w-full rounded-md transition-all duration-500",
                            bar.mins === 0
                              ? "bg-white/10"
                              : bar.isToday
                                ? "bg-emerald-400"
                                : "bg-primary/80 group-hover:bg-primary"
                          )}
                        />
                      </div>
                      <span
                        className={cn(
                          "font-mono text-[11px]",
                          bar.isToday
                            ? "font-semibold text-emerald-400"
                            : "text-muted-foreground"
                        )}
                      >
                        {bar.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Bento Row: Subject Distribution + 18-Week Activity Heatmap */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Subject Breakdown Card */}
          <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-zinc-950/55 p-5 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="size-4 text-blue-400" />
                <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  Subject Breakdown
                </h3>
              </div>
              <span className="font-mono text-[11px] text-muted-foreground">
                {subjectBreakdown.length}{" "}
                {subjectBreakdown.length === 1 ? "category" : "categories"}
              </span>
            </div>

            {subjectBreakdown.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 py-10 text-center">
                <BookOpen className="size-6 text-muted-foreground/50" />
                <p className="mt-2 text-xs text-muted-foreground">
                  Complete a focus session to see your subject time distribution.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5">
                {subjectBreakdown.slice(0, 6).map((item) => (
                  <div key={item.id} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate font-medium">{item.name}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-muted-foreground">
                        <span>{formatMinutesAsHoursMins(item.minutes)}</span>
                        <span className="w-8 text-right text-foreground/80">
                          {item.percent}%
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(3, item.percent)}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 18-Week Activity Heatmap Card */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-zinc-950/55 p-5 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays className="size-4 text-emerald-400" />
                <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  Consistency Heatmap
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-muted-foreground">
                  {activeDaysInHeatmap} active days
                </span>
                <button
                  type="button"
                  onClick={() => openPanel("activity")}
                  aria-label="Expand activity heatmap"
                  className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Maximize2 className="size-3.5" />
                </button>
              </div>
            </div>

            <div
              className="grid grid-cols-18 gap-1.5"
              onMouseLeave={() => setHoveredHeatmapCell(null)}
            >
              {heatmapCells.map((cell) => {
                const level =
                  cell.mins === 0
                    ? "bg-white/10 hover:bg-white/20"
                    : cell.mins < 45
                      ? "bg-emerald-500/35 hover:bg-emerald-500/50"
                      : cell.mins < 120
                        ? "bg-emerald-500/65 hover:bg-emerald-500/80"
                        : "bg-emerald-400 hover:bg-emerald-300";
                return (
                  <div
                    key={cell.key}
                    onMouseEnter={() =>
                      setHoveredHeatmapCell({ date: cell.key, minutes: cell.mins })
                    }
                    title={`${cell.key}: ${formatMinutesAsHoursMins(cell.mins)}`}
                    className={cn(
                      "aspect-square rounded-[3px] transition-colors",
                      level
                    )}
                  />
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 font-mono text-[10px] text-muted-foreground">
              <span>
                {hoveredHeatmapCell
                  ? `${hoveredHeatmapCell.date}: ${formatMinutesAsHoursMins(hoveredHeatmapCell.minutes)}`
                  : "Last 18 weeks · Hover any square"}
              </span>
              <div className="flex items-center gap-1.5">
                <span>Less</span>
                <span className="size-2.5 rounded-[2px] bg-white/10" />
                <span className="size-2.5 rounded-[2px] bg-emerald-500/35" />
                <span className="size-2.5 rounded-[2px] bg-emerald-500/65" />
                <span className="size-2.5 rounded-[2px] bg-emerald-400" />
                <span>More</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Expanded Overlay for Trends or Activity */}
      {focusedPanel !== null && (
        <div
          onClick={() => setFocusedPanel(null)}
          className="animate-in fade-in-0 fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md duration-200 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-in zoom-in-95 relative w-full max-w-4xl rounded-2xl border border-white/15 bg-zinc-950/95 p-5 text-white shadow-2xl backdrop-blur-2xl duration-200 sm:p-8"
          >
            <div className="mb-6 flex items-center justify-between">
              <span className="text-sm font-medium text-white/85">
                {focusedPanel === "trends"
                  ? `Monthly Trends — ${MONTH_NAMES[month]} ${year}`
                  : `Consistency Heatmap — Last 18 Weeks (${year})`}
              </span>
              <button
                type="button"
                onClick={() => setFocusedPanel(null)}
                aria-label="Close overlay"
                className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-white/70 transition-colors hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            {focusedPanel === "trends" && (
              <div className="relative select-none">
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  className="h-64 w-full overflow-visible"
                  onMouseLeave={() => setHoveredDayIdx(null)}
                >
                  <defs>
                    <linearGradient id="overlayTrendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = PAD_T + plotH - ratio * plotH;
                    const labelVal = (ratio * maxHrs).toFixed(1).replace(/\.0$/, "");
                    return (
                      <g key={ratio}>
                        <line
                          x1={PAD_L}
                          y1={y}
                          x2={W - PAD_R}
                          y2={y}
                          stroke="rgba(255,255,255,0.08)"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={PAD_L - 10}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-white/50 font-mono text-[10px]"
                        >
                          {labelVal}h
                        </text>
                      </g>
                    );
                  })}

                  <path d={areaPath} fill="url(#overlayTrendGrad)" />
                  <path
                    d={smoothLine}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                  />

                  {coords.map((c) => (
                    <text
                      key={c.day}
                      x={c.x}
                      y={H - 6}
                      textAnchor="middle"
                      className="fill-white/50 font-mono text-[10px]"
                    >
                      {c.day}
                    </text>
                  ))}

                  {activeHover && (
                    <g>
                      <line
                        x1={activeHover.x}
                        y1={PAD_T}
                        x2={activeHover.x}
                        y2={PAD_T + plotH}
                        stroke="rgba(255,255,255,0.45)"
                        strokeWidth="1"
                      />
                      <circle
                        cx={activeHover.x}
                        cy={activeHover.y}
                        r="5"
                        fill="#ffffff"
                      />
                    </g>
                  )}

                  {coords.map((c, idx) => (
                    <rect
                      key={c.day}
                      x={c.x - plotW / (daysInMonth * 2)}
                      y={PAD_T}
                      width={plotW / daysInMonth}
                      height={plotH}
                      fill="transparent"
                      onMouseEnter={() => setHoveredDayIdx(idx)}
                    />
                  ))}
                </svg>

                {activeHover && (
                  <div
                    style={{
                      left: `${Math.min(76, Math.max(8, (activeHover.x / W) * 100))}%`,
                    }}
                    className="pointer-events-none absolute top-4 rounded-xl border border-white/15 bg-zinc-900/95 px-4 py-2.5 text-xs shadow-xl backdrop-blur-md"
                  >
                    <p className="font-mono font-semibold text-white">
                      {activeHover.dateKey}
                    </p>
                    <p className="mt-1 font-mono text-white/75">
                      {formatMinutesAsHoursMins(activeHover.mins)} ({activeHover.hrs.toFixed(1)}h)
                    </p>
                  </div>
                )}
              </div>
            )}

            {focusedPanel === "activity" && (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-18 gap-1.5">
                  {heatmapCells.map((cell) => {
                    const level =
                      cell.mins === 0
                        ? "bg-white/10"
                        : cell.mins < 45
                          ? "bg-emerald-500/35"
                          : cell.mins < 120
                            ? "bg-emerald-500/65"
                            : "bg-emerald-400";
                    return (
                      <div
                        key={cell.key}
                        title={`${cell.key}: ${formatMinutesAsHoursMins(cell.mins)}`}
                        className={`aspect-square rounded-[3px] ${level}`}
                      />
                    );
                  })}
                </div>
                <p className="font-mono text-xs text-white/60">
                  {activeDaysInHeatmap} active days in the last 18 weeks
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
