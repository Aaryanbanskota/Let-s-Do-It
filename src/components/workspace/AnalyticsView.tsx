import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";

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

type RhythmTab = "day" | "summary";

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

const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function formatLongDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(y, m - 1, d);
  return `${d} ${MONTH_NAMES[m - 1]} ${WEEKDAY_NAMES[dt.getDay()]}`;
}

function formatRhythmHeaderDate(dateKey: string, todayKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(y, m - 1, d);
  const base = `${d} ${MONTH_NAMES[m - 1]} · ${WEEKDAY_NAMES[dt.getDay()]}`;
  return dateKey === todayKey ? `Today · ${base}` : base;
}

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
 * Clean, spacious editorial Analytics view modeled after the reference layout:
 * - Transparent over the workspace background with crisp typographic hierarchy
 * - Overview + Most/Least Productive on top-left
 * - Daily Rhythm 24h clock ring + Day/Summary toggle on bottom-left
 * - Interactive Monthly Trends curve with month switcher on top-right
 * - Streak + Target progress bar + Annual Activity heatmap on bottom-right
 */
export function AnalyticsView({
  stats,
  subjects = [],
  sessions = [],
  targetHours,
  playSound,
  onChangeTargetHours,
}: AnalyticsViewProps) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [activityYear, setActivityYear] = useState(now.getFullYear());
  const [rhythmTab, setRhythmTab] = useState<RhythmTab>("day");
  const [rhythmDayOffset, setRhythmDayOffset] = useState(0);
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [hoveredActivityCell, setHoveredActivityCell] = useState<{
    key: string;
    mins: number;
  } | null>(null);

  // Compute Most Productive, Least Productive, and Weekly Growth
  const { mostProductive, leastProductive, weeklyGrowthLabel } = useMemo(() => {
    const entries = Array.from(stats.byDate.entries()).filter(([, m]) => m > 0);
    entries.sort((a, b) => b[1] - a[1]);

    const most = entries[0]
      ? { date: formatLongDate(entries[0][0]), mins: entries[0][1] }
      : null;
    const least =
      entries.length > 1
        ? {
            date: formatLongDate(entries[entries.length - 1][0]),
            mins: entries[entries.length - 1][1],
          }
        : null;

    let thisWeekMins = 0;
    let prevWeekMins = 0;
    for (let i = 0; i < 7; i++) {
      const d1 = new Date();
      d1.setDate(d1.getDate() - i);
      thisWeekMins += stats.byDate.get(formatDateKey(d1)) ?? 0;

      const d2 = new Date();
      d2.setDate(d2.getDate() - (i + 7));
      prevWeekMins += stats.byDate.get(formatDateKey(d2)) ?? 0;
    }

    let growth = "0%";
    if (prevWeekMins > 0) {
      const pct = Math.round(((thisWeekMins - prevWeekMins) / prevWeekMins) * 100);
      growth = `${pct >= 0 ? "+" : ""}${pct}%`;
    } else if (thisWeekMins > 0) {
      growth = "+100%";
    }

    return {
      mostProductive: most,
      leastProductive: least,
      weeklyGrowthLabel: growth,
    };
  }, [stats.byDate]);

  // Selected day for Daily Rhythm
  const selectedRhythmDate = useMemo(() => {
    const dt = new Date();
    dt.setDate(dt.getDate() + rhythmDayOffset);
    return formatDateKey(dt);
  }, [rhythmDayOffset]);

  const selectedDayMinutes = stats.byDate.get(selectedRhythmDate) ?? 0;
  const selectedDaySessions = useMemo(
    () => sessions.filter((s) => s.dateKey === selectedRhythmDate),
    [sessions, selectedRhythmDate]
  );
  const selectedDayPercent = Math.min(
    100,
    Math.round((selectedDayMinutes / Math.max(60, stats.targetMinutes)) * 100)
  );

  // Subject summary for Daily Rhythm -> Summary tab
  const summaryRows = useMemo(() => {
    const bySub = new Map<string, number>();
    let general = 0;
    for (const s of sessions) {
      if (s.subjectId) {
        bySub.set(s.subjectId, (bySub.get(s.subjectId) ?? 0) + s.minutes);
      } else {
        general += s.minutes;
      }
    }
    const items = subjects
      .map((sub) => ({
        id: sub.id,
        name: sub.name,
        minutes: bySub.get(sub.id) ?? sub.minutesStudied,
      }))
      .filter((r) => r.minutes > 0);
    if (general > 0) {
      items.push({ id: "general", name: "General Study", minutes: general });
    }
    items.sort((a, b) => b.minutes - a.minutes);
    const total = items.reduce((sum, r) => sum + r.minutes, 0) || 1;
    return items.slice(0, 4).map((r) => ({
      ...r,
      pct: Math.round((r.minutes / total) * 100),
    }));
  }, [sessions, subjects]);

  // Monthly Trends SVG data
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const chartData = useMemo(
    () =>
      Array.from({ length: daysInMonth }, (_, i) => {
        const day = i + 1;
        const key = formatDateKey(new Date(viewYear, viewMonth, day));
        const mins = stats.byDate.get(key) ?? 0;
        return {
          day,
          dateKey: key,
          mins,
          hrs: Number((mins / 60).toFixed(2)),
        };
      }),
    [daysInMonth, stats.byDate, viewMonth, viewYear]
  );

  const rawMaxHrs = Math.max(4, ...chartData.map((p) => p.hrs));
  const maxHrs = Math.ceil(rawMaxHrs / 4) * 4; // 4h, 8h, 12h, 16h...
  const W = 720;
  const H = 210;
  const PAD_L = 38;
  const PAD_R = 14;
  const PAD_T = 16;
  const PAD_B = 26;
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

  const stepMonth = (delta: number) => {
    playTickSound(playSound);
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
    setHoveredDayIdx(null);
  };

  // Daily Rhythm 24h Clock Ring geometry
  const ringR = 54;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc - (selectedDayPercent / 100) * ringCirc;
  const dotAngleRad = ((selectedDayPercent / 100) * 360 - 90) * (Math.PI / 180);
  const dotX = 72 + ringR * Math.cos(dotAngleRad);
  const dotY = 72 + ringR * Math.sin(dotAngleRad);

  // Target bar (allows > 100% display like 300% in reference)
  const rawTargetPct = Math.round(
    (stats.todayMinutes / Math.max(60, stats.targetMinutes)) * 100
  );
  const targetDiffMins = stats.todayMinutes - stats.targetMinutes;

  // Annual Activity Grid (53 weeks x 7 days for activityYear)
  const annualGrid = useMemo(() => {
    const jan1 = new Date(activityYear, 0, 1);
    const startOffset = jan1.getDay();
    const dec31 = new Date(activityYear, 11, 31);
    const totalDays =
      Math.round((dec31.getTime() - jan1.getTime()) / 86_400_000) + 1;
    const totalCells = Math.ceil((startOffset + totalDays) / 7) * 7;

    return Array.from({ length: totalCells }, (_, idx) => {
      const dayIndex = idx - startOffset;
      if (dayIndex < 0 || dayIndex >= totalDays) {
        return null;
      }
      const dt = new Date(activityYear, 0, 1 + dayIndex);
      const key = formatDateKey(dt);
      const mins = stats.byDate.get(key) ?? 0;
      return { key, mins };
    });
  }, [activityYear, stats.byDate]);

  return (
    <div className="relative h-full w-full overflow-y-auto">
      <div className="mx-auto grid min-h-full w-full max-w-7xl grid-cols-1 gap-10 px-4 py-5 pb-24 sm:px-8 lg:grid-cols-2 lg:gap-14 lg:py-8 lg:pb-10">
        {/* LEFT COLUMN: Overview + Most/Least Productive + Daily Rhythm */}
        <div className="flex flex-col justify-between gap-10">
          {/* Overview */}
          <div className="flex flex-col gap-7">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
              Overview
            </p>

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              <div>
                <p className="text-3xl font-semibold tracking-tight tabular-nums">
                  {stats.totalHoursSpent}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Total Hours</p>
              </div>
              <div>
                <p className="text-3xl font-semibold tracking-tight tabular-nums">
                  {formatMinutesAsHoursMins(stats.dailyAverageMinutes)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Daily Average</p>
              </div>
              <div>
                <p className="text-3xl font-semibold tracking-tight tabular-nums">
                  {weeklyGrowthLabel}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Weekly Growth</p>
              </div>
              <div>
                <p className="text-3xl font-semibold tracking-tight tabular-nums">
                  {formatMinutesAsHoursMins(stats.totalMinutesAll)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Lifetime Total</p>
              </div>
            </div>

            {/* Most Productive / Least Productive */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <div className="bg-white/[0.06] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Most Productive
                </div>
                <p className="text-sm font-medium">
                  {mostProductive ? mostProductive.date : "No sessions yet"}
                </p>
                <p className="font-mono text-xs text-muted-foreground">
                  {mostProductive ? formatMinutesAsHoursMins(mostProductive.mins) : "0m"}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <div className="bg-white/[0.06] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Least Productive
                </div>
                <p className="text-sm font-medium">
                  {leastProductive
                    ? leastProductive.date
                    : mostProductive
                      ? mostProductive.date
                      : "No sessions yet"}
                </p>
                <p className="font-mono text-xs text-muted-foreground">
                  {leastProductive
                    ? formatMinutesAsHoursMins(leastProductive.mins)
                    : mostProductive
                      ? formatMinutesAsHoursMins(mostProductive.mins)
                      : "0m"}
                </p>
              </div>
            </div>
          </div>

          {/* Daily Rhythm */}
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                Daily Rhythm
              </p>

              <div className="flex items-center gap-3">
                <div className="flex items-center rounded-full border border-white/15 bg-white/[0.06] p-0.5 font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      playTickSound(playSound);
                      setRhythmTab("day");
                    }}
                    className={cn(
                      "rounded-full px-3 py-0.5 transition-colors",
                      rhythmTab === "day"
                        ? "bg-white text-black font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Day
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTickSound(playSound);
                      setRhythmTab("summary");
                    }}
                    className={cn(
                      "rounded-full px-3 py-0.5 transition-colors",
                      rhythmTab === "summary"
                        ? "bg-white text-black font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Summary
                  </button>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-foreground/90">
                  <button
                    type="button"
                    onClick={() => {
                      playTickSound(playSound);
                      setRhythmDayOffset((d) => d - 1);
                    }}
                    aria-label="Previous day"
                    className="rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <ChevronLeft className="size-3.5" />
                  </button>
                  <span className="min-w-36 text-center text-xs font-medium">
                    {formatRhythmHeaderDate(selectedRhythmDate, stats.todayKey)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playTickSound(playSound);
                      setRhythmDayOffset((d) => Math.min(0, d + 1));
                    }}
                    disabled={rhythmDayOffset >= 0}
                    aria-label="Next day"
                    className="rounded p-1 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
                  >
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {rhythmTab === "day" ? (
              <div className="flex flex-wrap items-center gap-8">
                {/* 24h Clock Ring */}
                <div className="relative flex size-40 shrink-0 items-center justify-center">
                  <svg className="size-40" viewBox="0 0 144 144">
                    {/* Cardinal 24h clock markers */}
                    <text
                      x="72"
                      y="10"
                      textAnchor="middle"
                      className="fill-muted-foreground font-mono text-[8px]"
                    >
                      00
                    </text>
                    <text
                      x="136"
                      y="75"
                      textAnchor="middle"
                      className="fill-muted-foreground font-mono text-[8px]"
                    >
                      06
                    </text>
                    <text
                      x="72"
                      y="140"
                      textAnchor="middle"
                      className="fill-muted-foreground font-mono text-[8px]"
                    >
                      12
                    </text>
                    <text
                      x="8"
                      y="75"
                      textAnchor="middle"
                      className="fill-muted-foreground font-mono text-[8px]"
                    >
                      18
                    </text>

                    {/* Outer track */}
                    <circle
                      cx="72"
                      cy="72"
                      r={ringR}
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.14"
                      strokeWidth="11"
                    />
                    {/* Progress arc */}
                    <circle
                      cx="72"
                      cy="72"
                      r={ringR}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="11"
                      strokeLinecap="butt"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                      transform="rotate(-90 72 72)"
                      className="text-foreground/85 transition-all duration-700"
                    />
                    {/* Inner ring */}
                    <circle
                      cx="72"
                      cy="72"
                      r="42"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.25"
                      strokeWidth="1.5"
                    />
                    {/* Indicator dot on progress tip */}
                    {selectedDayPercent > 0 && (
                      <circle cx={dotX} cy={dotY} r="3" fill="#ffffff" />
                    )}
                  </svg>

                  <span className="absolute font-mono text-2xl font-bold tracking-tight tabular-nums">
                    {selectedDayPercent}%
                  </span>
                </div>

                {/* Inline numeric breakdown beside the ring */}
                <div className="flex flex-wrap items-baseline gap-5 font-mono">
                  <div>
                    <p className="text-lg font-semibold tabular-nums">
                      {formatMinutesAsHoursMins(selectedDayMinutes)}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Studied
                    </p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold tabular-nums">
                      {selectedDaySessions.length}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Sessions
                    </p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold tabular-nums">
                      {formatMinutesAsHoursMins(stats.targetMinutes)}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Goal
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3 py-2">
                {summaryRows.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No subject study data logged yet.
                  </p>
                ) : (
                  summaryRows.map((row) => (
                    <div key={row.id} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium">{row.name}</span>
                        <span className="font-mono text-muted-foreground">
                          {formatMinutesAsHoursMins(row.minutes)} · {row.pct}%
                        </span>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-white/80 transition-all duration-500"
                          style={{ width: `${Math.max(3, row.pct)}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Monthly Trends + Streak/Target + Annual Activity */}
        <div className="flex flex-col justify-between gap-8">
          {/* Monthly Trends */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => stepMonth(-1)}
                  aria-label="Previous month"
                  className="rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <ChevronLeft className="size-3.5" />
                </button>
                <span className="min-w-28 text-center text-xs font-medium">
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </span>
                <button
                  type="button"
                  onClick={() => stepMonth(1)}
                  aria-label="Next month"
                  className="rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <ChevronRight className="size-3.5" />
                </button>
              </div>

              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                Monthly Trends
              </p>
            </div>

            <div className="relative select-none">
              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="h-52 w-full overflow-visible sm:h-56"
                onMouseLeave={() => setHoveredDayIdx(null)}
              >
                <defs>
                  <linearGradient id="refTrendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = PAD_T + plotH - ratio * plotH;
                  const val = Math.round(ratio * maxHrs);
                  return (
                    <text
                      key={ratio}
                      x={PAD_L - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-muted-foreground font-mono text-[10px]"
                    >
                      {val}h
                    </text>
                  );
                })}

                <path d={areaPath} fill="url(#refTrendGrad)" />
                <path
                  d={smoothLine}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2"
                />

                {coords.map((c, idx) => {
                  const showTick =
                    c.day <= 9 || c.day % 2 === 1 || idx === hoveredDayIdx;
                  if (!showTick) return null;
                  return (
                    <text
                      key={c.day}
                      x={c.x}
                      y={H - 5}
                      textAnchor="middle"
                      className={cn(
                        "font-mono text-[9px]",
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
                      stroke="rgba(255,255,255,0.45)"
                      strokeWidth="1"
                    />
                    <circle
                      cx={activeHover.x}
                      cy={activeHover.y}
                      r="4.5"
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
                    left: `${Math.min(72, Math.max(8, (activeHover.x / W) * 100))}%`,
                  }}
                  className="pointer-events-none absolute top-2 rounded-lg border border-white/15 bg-zinc-950/90 px-3 py-1.5 font-mono text-xs text-white shadow-xl backdrop-blur-md"
                >
                  <span>{activeHover.dateKey}</span>
                  <span className="ml-2 text-white/75">
                    {formatMinutesAsHoursMins(activeHover.mins)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Streak Days & Target Bar */}
          <div className="grid grid-cols-[120px_1fr] items-center gap-8">
            <div className="text-center">
              <p className="text-4xl font-semibold tracking-tight tabular-nums">
                {stats.streak}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Streak days</p>
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="flex flex-col items-center">
                <div className="group flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playTickSound(playSound);
                      onChangeTargetHours(Math.max(1, targetHours - 1));
                    }}
                    aria-label="Decrease target hours"
                    className="rounded p-0.5 text-muted-foreground opacity-50 transition-opacity hover:text-foreground group-hover:opacity-100"
                  >
                    <Minus className="size-3.5" />
                  </button>
                  <span className="text-xl font-semibold tabular-nums">
                    {targetHours}h
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playTickSound(playSound);
                      onChangeTargetHours(Math.min(16, targetHours + 1));
                    }}
                    aria-label="Increase target hours"
                    className="rounded p-0.5 text-muted-foreground opacity-50 transition-opacity hover:text-foreground group-hover:opacity-100"
                  >
                    <Plus className="size-3.5" />
                  </button>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  Target
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-white transition-all duration-500"
                  style={{ width: `${stats.completionPercent}%` }}
                />
              </div>

              <div className="flex items-center justify-between font-mono text-xs text-muted-foreground">
                <span>{formatMinutesAsHoursMins(stats.todayMinutes)}</span>
                <span className="text-foreground/85">{rawTargetPct}%</span>
                <span>
                  {targetDiffMins >= 0
                    ? `+${formatMinutesAsHoursMins(targetDiffMins)}`
                    : `-${formatMinutesAsHoursMins(Math.abs(targetDiffMins))}`}
                </span>
              </div>
            </div>
          </div>

          {/* Annual Activity */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                Annual Activity
              </p>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      playTickSound(playSound);
                      setActivityYear((y) => y - 1);
                    }}
                    aria-label="Previous year"
                    className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                  >
                    <ChevronLeft className="size-3.5" />
                  </button>
                  <span className="font-mono text-xs">{activityYear}</span>
                  <button
                    type="button"
                    onClick={() => {
                      playTickSound(playSound);
                      setActivityYear((y) => y + 1);
                    }}
                    aria-label="Next year"
                    className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                  >
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                  <span>Less</span>
                  <span className="size-2.5 rounded-[2px] bg-white/[0.08]" />
                  <span className="size-2.5 rounded-[2px] bg-white/30" />
                  <span className="size-2.5 rounded-[2px] bg-white/60" />
                  <span className="size-2.5 rounded-[2px] bg-white" />
                  <span>More</span>
                </div>
              </div>
            </div>

            <div
              className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto pb-1"
              onMouseLeave={() => setHoveredActivityCell(null)}
            >
              {annualGrid.map((cell, idx) =>
                cell === null ? (
                  <div key={`pad-${idx}`} className="size-2.5 sm:size-3" />
                ) : (
                  <div
                    key={cell.key}
                    onMouseEnter={() => setHoveredActivityCell(cell)}
                    title={`${cell.key}: ${formatMinutesAsHoursMins(cell.mins)}`}
                    className={cn(
                      "size-2.5 rounded-[2px] transition-colors sm:size-3",
                      cell.mins === 0
                        ? "bg-white/[0.06] hover:bg-white/20"
                        : cell.mins < 60
                          ? "bg-white/35"
                          : cell.mins < 180
                            ? "bg-white/65"
                            : "bg-white"
                    )}
                  />
                )
              )}
            </div>

            {hoveredActivityCell && (
              <p className="font-mono text-[10px] text-muted-foreground">
                {hoveredActivityCell.key}:{" "}
                {formatMinutesAsHoursMins(hoveredActivityCell.mins)}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
