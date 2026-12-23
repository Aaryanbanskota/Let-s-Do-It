import { useState } from "react";
import { Maximize2, X } from "lucide-react";

import { NumericStepper } from "@/components/ui/numeric-stepper";
import { formatDateKey, formatMinutesAsHoursMins } from "@/hooks/useStudyStore";
import { playTickSound } from "@/lib/sound";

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
  targetHours: number;
  playSound: boolean;
  onChangeTargetHours: (hours: number) => void;
}

type FocusedPanel = "overview" | "trends" | "rhythm" | "activity" | null;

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
 * Analytics grid with interactive Monthly Trends hover crosshair (matching reference screenshot)
 * and keyboard-editable Target Hours stepper.
 */
export function AnalyticsView({
  stats,
  targetHours,
  playSound,
  onChangeTargetHours,
}: AnalyticsViewProps) {
  const [focusedPanel, setFocusedPanel] = useState<FocusedPanel>(null);
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const chartData = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const key = formatDateKey(new Date(year, month, day));
    const hrs = Number(((stats.byDate.get(key) ?? 0) / 60).toFixed(2));
    return { day, hrs };
  });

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

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const ringOffset =
    circumference - (stats.completionPercent / 100) * circumference;

  const openPanel = (panel: FocusedPanel) => {
    playTickSound(playSound);
    setFocusedPanel(panel);
  };

  const activeHover =
    hoveredDayIdx !== null ? coords[hoveredDayIdx] ?? null : null;

  return (
    <div className="relative h-full w-full overflow-y-auto">
      <div className="grid min-h-full w-full grid-cols-1 gap-6 px-3 py-4 sm:px-8 lg:grid-cols-2 lg:gap-8">
        {/* Top-Left: Clickable Overview */}
        <div className="flex flex-col justify-between gap-6">
          <button
            type="button"
            onClick={() => openPanel("overview")}
            className="group flex flex-col gap-4 rounded-xl border border-transparent p-3 text-left transition-colors hover:border-border/60 hover:bg-background/40"
          >
            <div className="flex w-full items-center justify-between">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                Overview
              </p>
              <Maximize2 className="size-3.5 opacity-0 transition-opacity group-hover:opacity-70" />
            </div>
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              <div>
                <p className="text-3xl font-semibold tabular-nums">
                  {stats.totalHoursSpent}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Total Hours</p>
              </div>
              <div>
                <p className="text-3xl font-semibold tabular-nums">
                  {formatMinutesAsHoursMins(stats.dailyAverageMinutes)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Daily Average</p>
              </div>
              <div>
                <p className="text-3xl font-semibold tabular-nums">
                  {stats.streak}d
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Streak</p>
              </div>
              <div>
                <p className="text-3xl font-semibold tabular-nums">
                  {formatMinutesAsHoursMins(stats.todayMinutes)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Today</p>
              </div>
            </div>
          </button>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-border/50 bg-background/45 p-3 backdrop-blur-sm">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Most Productive
              </p>
              <p className="mt-1 text-sm font-medium">{stats.mostProductiveLabel}</p>
            </div>
            <div className="rounded-lg border border-border/50 bg-background/45 p-3 backdrop-blur-sm">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Last Productive
              </p>
              <p className="mt-1 text-sm font-medium">{stats.lastProductiveLabel}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openPanel("rhythm")}
            className="group flex items-center gap-8 rounded-xl border border-transparent p-3 text-left transition-colors hover:border-border/60 hover:bg-background/40"
          >
            <div className="relative flex size-32 items-center justify-center">
              <svg className="size-32 -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.15"
                  strokeWidth="8"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={ringOffset}
                  className="text-primary transition-all duration-700"
                />
              </svg>
              <span className="absolute font-mono text-2xl font-semibold">
                {stats.completionPercent}%
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                Daily Rhythm
              </p>
              <p className="text-sm font-medium">{stats.todayKey}</p>
              <p className="font-mono text-xs text-muted-foreground">
                {formatMinutesAsHoursMins(stats.todayMinutes)} completed today
              </p>
            </div>
          </button>
        </div>

        {/* Right Column: Monthly Trends + Keyboard Target Stepper + Annual Activity */}
        <div className="flex flex-col justify-between gap-6">
          <button
            type="button"
            onClick={() => openPanel("trends")}
            className="group flex flex-col gap-3 rounded-xl border border-border/50 bg-background/45 p-4 text-left backdrop-blur-sm transition-colors hover:border-border"
          >
            <div className="flex w-full items-center justify-between">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                Monthly Trends — {MONTH_NAMES[month]} {year}
              </p>
              <Maximize2 className="size-3.5 opacity-0 transition-opacity group-hover:opacity-70" />
            </div>

            <svg viewBox={`0 0 ${W} ${H}`} className="h-36 w-full overflow-visible">
              <defs>
                <linearGradient id="miniTrendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={areaPath} fill="url(#miniTrendGrad)" />
              <path
                d={smoothLine}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              />
            </svg>
          </button>

          {/* Streak & Keyboard-Editable Target Hours */}
          <div className="grid grid-cols-[120px_1fr] items-center gap-6">
            <div className="text-center">
              <p className="text-4xl font-semibold tabular-nums">{stats.streak}</p>
              <p className="mt-1 text-xs text-muted-foreground">Streak days</p>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <NumericStepper
                    value={targetHours}
                    min={1}
                    max={16}
                    suffix="h"
                    onChange={(val) => {
                      playTickSound(playSound);
                      onChangeTargetHours(val);
                    }}
                    className="h-8 bg-background/50"
                    inputClassName="w-8 text-xs"
                  />
                  <span className="font-mono text-xs uppercase text-muted-foreground">
                    Target
                  </span>
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  -{formatMinutesAsHoursMins(stats.remainingMinutes)}
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-foreground transition-all duration-500"
                  style={{ width: `${stats.completionPercent}%` }}
                />
              </div>

              <div className="flex items-center justify-between font-mono text-xs text-muted-foreground">
                <span>{formatMinutesAsHoursMins(stats.todayMinutes)}</span>
                <span>{stats.completionPercent}%</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openPanel("activity")}
            className="flex flex-col gap-2 rounded-xl border border-transparent p-2 text-left transition-colors hover:border-border/60 hover:bg-background/40"
          >
            <div className="flex w-full items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                Annual Activity
              </p>
              <span className="font-mono text-[10px] text-muted-foreground">
                {year}
              </span>
            </div>
            <div className="grid w-full grid-cols-13 gap-1 sm:grid-cols-26">
              {Array.from({ length: 130 }, (_, i) => {
                const dt = new Date();
                dt.setDate(dt.getDate() - (129 - i));
                const mins = stats.byDate.get(formatDateKey(dt)) ?? 0;
                const opacity =
                  mins === 0
                    ? "bg-white/10"
                    : mins < 60
                      ? "bg-white/35"
                      : mins < 180
                        ? "bg-white/65"
                        : "bg-white";
                return (
                  <div
                    key={i}
                    title={`${formatDateKey(dt)}: ${formatMinutesAsHoursMins(mins)}`}
                    className={`aspect-square rounded-[2px] ${opacity}`}
                  />
                );
              })}
            </div>
          </button>
        </div>
      </div>

      {/* Floating Blurred-Backdrop Overlay */}
      {focusedPanel !== null && (
        <div
          onClick={() => setFocusedPanel(null)}
          className="animate-in fade-in-0 fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-6 backdrop-blur-md duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-in zoom-in-95 relative w-full max-w-4xl rounded-2xl border border-white/15 bg-zinc-950/90 p-6 text-white shadow-2xl backdrop-blur-2xl duration-200 sm:p-8"
          >
            <div className="mb-6 flex items-center justify-between">
              <span className="text-sm font-medium text-white/80">
                {focusedPanel === "trends"
                  ? `Monthly Trends - ${MONTH_NAMES[month]} ${year}`
                  : focusedPanel === "rhythm"
                    ? "Daily Rhythm"
                    : focusedPanel === "activity"
                      ? `Annual Activity - ${year}`
                      : "Overview"}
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

            {focusedPanel === "overview" && (
              <div className="grid grid-cols-2 gap-6 sm:grid-cols-5">
                <div>
                  <p className="text-3xl font-semibold tabular-nums">
                    {stats.totalHoursSpent}
                  </p>
                  <p className="mt-1 text-xs text-white/60">Total Hours</p>
                </div>
                <div>
                  <p className="text-3xl font-semibold tabular-nums">
                    {formatMinutesAsHoursMins(stats.dailyAverageMinutes)}
                  </p>
                  <p className="mt-1 text-xs text-white/60">Daily Average</p>
                </div>
                <div>
                  <p className="text-3xl font-semibold tabular-nums">
                    {stats.streak}
                  </p>
                  <p className="mt-1 text-xs text-white/60">Streak days</p>
                </div>
                <div>
                  <p className="text-3xl font-semibold tabular-nums">
                    {formatMinutesAsHoursMins(stats.todayMinutes)}
                  </p>
                  <p className="mt-1 text-xs text-white/60">Today</p>
                </div>
                <div>
                  <p className="text-3xl font-semibold tabular-nums">
                    {formatMinutesAsHoursMins(stats.totalMinutesAll)}
                  </p>
                  <p className="mt-1 text-xs text-white/60">Lifetime Total</p>
                </div>
              </div>
            )}

            {/* Interactive Monthly Trends Chart (Matches Reference Screenshot) */}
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

                  {/* Y-axis ticks */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = PAD_T + plotH - ratio * plotH;
                    const labelVal = (ratio * maxHrs).toFixed(1).replace(/\.0$/, "");
                    return (
                      <g key={ratio}>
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

                  {/* Gradient Area + Smooth Curve */}
                  <path d={areaPath} fill="url(#overlayTrendGrad)" />
                  <path
                    d={smoothLine}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                  />

                  {/* X-axis day numbers */}
                  {coords.map((c, idx) => (
                    <text
                      key={c.day}
                      x={c.x}
                      y={H - 6}
                      textAnchor="middle"
                      className="fill-white/50 font-mono text-[10px]"
                    >
                      {c.day}
                      {idx < 0 ? "" : ""}
                    </text>
                  ))}

                  {/* Hover Crosshair & Dot */}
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

                  {/* Invisible hover hit targets per day */}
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
                      left: `${Math.min(78, Math.max(8, (activeHover.x / W) * 100))}%`,
                    }}
                    className="pointer-events-none absolute top-10 rounded-xl border border-white/15 bg-zinc-900/95 px-4 py-2.5 text-xs shadow-xl backdrop-blur-md"
                  >
                    <p className="font-mono font-semibold text-white">
                      {activeHover.day}
                    </p>
                    <p className="mt-1 font-mono text-white/75">
                      : {activeHover.hrs.toFixed(1)} hours
                    </p>
                  </div>
                )}
              </div>
            )}

            {focusedPanel === "rhythm" && (
              <div className="flex items-center justify-center gap-8 py-4">
                <div className="relative flex size-36 items-center justify-center">
                  <svg className="size-36 -rotate-90" viewBox="0 0 120 120">
                    <circle
                      cx="60"
                      cy="60"
                      r={radius}
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.15"
                      strokeWidth="8"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r={radius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={ringOffset}
                      className="text-primary"
                    />
                  </svg>
                  <span className="absolute font-mono text-2xl font-semibold">
                    {stats.completionPercent}%
                  </span>
                </div>
                <div className="text-sm text-white/75">
                  <p className="font-medium text-white">{stats.todayKey}</p>
                  <p className="mt-1">
                    {formatMinutesAsHoursMins(stats.todayMinutes)} of {targetHours}h
                    target completed
                  </p>
                </div>
              </div>
            )}

            {focusedPanel === "activity" && (
              <div className="grid grid-cols-13 gap-1.5 sm:grid-cols-26">
                {Array.from({ length: 130 }, (_, i) => {
                  const dt = new Date();
                  dt.setDate(dt.getDate() - (129 - i));
                  const mins = stats.byDate.get(formatDateKey(dt)) ?? 0;
                  const opacity =
                    mins === 0
                      ? "bg-white/10"
                      : mins < 60
                        ? "bg-white/35"
                        : mins < 180
                          ? "bg-white/65"
                          : "bg-white";
                  return (
                    <div
                      key={i}
                      title={`${formatDateKey(dt)}: ${formatMinutesAsHoursMins(mins)}`}
                      className={`aspect-square rounded-[3px] ${opacity}`}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
