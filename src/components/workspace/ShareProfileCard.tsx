import { Flame } from "lucide-react";

import { formatMinutesAsHoursMins } from "@/hooks/useStudyStore";
import { ACHIEVEMENTS_CATALOG } from "@/lib/achievements";
import { cn } from "@/lib/utils";
import type {
  ShareCardTheme,
  ShareMetricId,
  SubjectItem,
  UserProfile,
} from "@/types/app";

export interface ShareAnalyticsSnapshot {
  todayMinutes: number;
  totalMinutesAll: number;
  totalHoursSpent: number;
  streak: number;
  dailyAverageMinutes: number;
  completionPercent: number;
  sessionsCount: number;
}

export interface MetricDefinition {
  id: ShareMetricId;
  label: string;
  description: string;
  getValue: (snap: ShareAnalyticsSnapshot, subjects: SubjectItem[]) => string;
}

export const SHARE_METRIC_CATALOG: MetricDefinition[] = [
  {
    id: "today",
    label: "Today",
    description: "Time studied today",
    getValue: (snap) => formatMinutesAsHoursMins(snap.todayMinutes),
  },
  {
    id: "totalTime",
    label: "Total Studied",
    description: "All-time study hours",
    getValue: (snap) => formatMinutesAsHoursMins(snap.totalMinutesAll),
  },
  {
    id: "streak",
    label: "Day Streak",
    description: "Current consecutive days",
    getValue: (snap) => `${snap.streak}d`,
  },
  {
    id: "dailyAvg",
    label: "Daily Avg",
    description: "Average per active day",
    getValue: (snap) => formatMinutesAsHoursMins(snap.dailyAverageMinutes),
  },
  {
    id: "target",
    label: "Daily Target",
    description: "Today's goal completion",
    getValue: (snap) => `${snap.completionPercent}%`,
  },
  {
    id: "sessions",
    label: "Sessions",
    description: "Completed focus sessions",
    getValue: (snap) => String(snap.sessionsCount),
  },
  {
    id: "subjects",
    label: "Subjects Studied",
    description: "Breakdown of subjects & time",
    getValue: (_snap, subjects) => `${subjects.length} active`,
  },
];

export const EXP_SPECTRUM_COLORS = [
  "#6366f1",
  "#7c3aed",
  "#8b5cf6",
  "#a855f7",
  "#d946ef",
  "#ec4899",
  "#f43f5e",
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#eab308",
  "#84cc16",
  "#22c55e",
  "#10b981",
];

interface ShareProfileCardProps {
  profile: UserProfile;
  theme: ShareCardTheme;
  metrics: ShareMetricId[];
  snapshot: ShareAnalyticsSnapshot;
  subjects: SubjectItem[];
  onReorderMetric?: (fromIndex: number, toIndex: number) => void;
}

export function ShareProfileCard({
  profile,
  theme,
  metrics,
  snapshot,
  subjects,
  onReorderMetric,
}: ShareProfileCardProps) {
  const isLight = theme === "light";

  const initials =
    (profile.name ?? "")
      .trim()
      .split(/\s+/)
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "FL";

  // Total 24 ticks for the `goal` rainbow bar (daily study target %)
  const totalTicks = 24;
  const goalProgress = Math.max(0, Math.min(100, snapshot.completionPercent));
  const filledTicks = Math.round((goalProgress / 100) * totalTicks);

  const statMetrics = metrics.filter((id) => id !== "subjects");
  const showSubjects = metrics.includes("subjects");

  const sortedSubjects = [...subjects]
    .sort((a, b) => b.minutesStudied - a.minutesStudied)
    .slice(0, 3);

  const equippedBadges = (profile.equippedAchievements ?? [])
    .map((id) => ACHIEVEMENTS_CATALOG.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a))
    .slice(0, 4);

  const gridColsClass =
    statMetrics.length === 1
      ? "grid-cols-1"
      : statMetrics.length === 2
        ? "grid-cols-2"
        : statMetrics.length === 4
          ? "grid-cols-2"
          : "grid-cols-3";

  const colsCount =
    statMetrics.length === 1
      ? 1
      : statMetrics.length === 2 || statMetrics.length === 4
        ? 2
        : 3;

  return (
    <div
      className={cn(
        "w-full max-w-[380px] overflow-hidden rounded-[28px] border transition-colors duration-200 select-none",
        isLight
          ? "border-black/[0.07] bg-white text-zinc-900 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.12)]"
          : "border-white/[0.1] bg-[#141416] text-zinc-50 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.75)]"
      )}
    >
      {/* Inset Banner */}
      <div className="p-2 sm:p-2.5 pb-0 sm:pb-0">
        <div
          className={cn(
            "relative h-32 w-full overflow-hidden rounded-[20px] sm:h-36",
            !profile.bannerUrl &&
              (isLight
                ? "bg-gradient-to-br from-[#c7d9ec] via-[#e2ecf5] to-[#b8cde2]"
                : "bg-gradient-to-br from-[#1b2436] via-[#273248] to-[#171c28]")
          )}
        >
          {profile.bannerUrl ? (
            <img
              src={profile.bannerUrl}
              alt="Profile banner"
              className="size-full object-cover"
            />
          ) : (
            <>
              {/* Soft cloud-like radial glows to echo the reference sky banner */}
              <div
                className={cn(
                  "pointer-events-none absolute -top-6 left-1/4 size-44 rounded-full blur-2xl",
                  isLight ? "bg-white/75" : "bg-sky-300/15"
                )}
              />
              <div
                className={cn(
                  "pointer-events-none absolute top-4 right-1/4 size-32 rounded-full blur-xl",
                  isLight ? "bg-white/65" : "bg-indigo-300/10"
                )}
              />
            </>
          )}

          {/* Top-right floating streak pill */}
          <div
            className={cn(
              "absolute top-3 right-3 flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium backdrop-blur-md",
              isLight
                ? "bg-white/85 text-zinc-900 shadow-[0_2px_10px_rgba(0,0,0,0.08)]"
                : "border border-white/15 bg-zinc-950/75 text-zinc-100 shadow-[0_4px_14px_rgba(0,0,0,0.4)]"
            )}
          >
            <Flame className="size-3.5 text-amber-500" />
            <span>{snapshot.streak}d Streak</span>
          </div>
        </div>
      </div>

      {/* Avatar + goal rainbow tick bar */}
      <div className="relative flex items-end justify-between gap-2 px-4 sm:px-5">
        <div
          className={cn(
            "-mt-10 flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full ring-[5px] sm:-mt-12 sm:size-24",
            isLight
              ? "bg-zinc-100 text-zinc-700 ring-white shadow-sm"
              : "bg-zinc-800 text-zinc-200 ring-[#141416] shadow-md"
          )}
        >
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              className="size-full object-cover"
            />
          ) : (
            <span className="font-heading text-2xl font-semibold tracking-tight">
              {initials}
            </span>
          )}
        </div>

        {/* goal segmented progress bar */}
        <div className="mb-1 flex min-w-0 items-center gap-1.5 sm:mb-1.5 sm:gap-2">
          <span
            className={cn(
              "text-[11px] font-medium tracking-tight sm:text-xs",
              isLight ? "text-zinc-500" : "text-zinc-400"
            )}
          >
            goal
          </span>
          <div
            className="flex items-center gap-[1.5px] sm:gap-[2.5px]"
            title={`Daily target: ${snapshot.completionPercent}%`}
          >
            {Array.from({ length: totalTicks }, (_, i) => {
              const isFilled = i < filledTicks;
              const colorIdx = Math.min(
                EXP_SPECTRUM_COLORS.length - 1,
                Math.floor((i / totalTicks) * EXP_SPECTRUM_COLORS.length)
              );
              return (
                <span
                  key={i}
                  className="h-3 w-[2.5px] rounded-full transition-colors sm:h-3.5 sm:w-[3px]"
                  style={{
                    backgroundColor: isFilled
                      ? EXP_SPECTRUM_COLORS[colorIdx]
                      : isLight
                        ? "#e4e4e7"
                        : "rgba(255,255,255,0.12)",
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Name & Bio */}
      <div className="px-4 pt-3 pb-3.5 sm:px-5 sm:pt-3.5 sm:pb-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="truncate text-lg font-semibold tracking-tight sm:text-[22px]">
              {(profile.name ?? "").trim() || "Focused Learner"}
            </h3>
            <img
              src={isLight ? "/lets-logo-white.png" : "/lets-logo-black.png"}
              alt="Let's Do It"
              title="Let's Do It"
              className={cn(
                "size-5 shrink-0 rounded-full object-cover",
                isLight ? "ring-1 ring-black/10" : "ring-1 ring-white/15"
              )}
            />
          </div>
          {profile.accountType === "cloud" && profile.cloudHandle && (
            <span
              className={cn(
                "shrink-0 font-mono text-[11px]",
                isLight ? "text-zinc-400" : "text-zinc-500"
              )}
            >
              @{profile.cloudHandle}
            </span>
          )}
        </div>
        <p
          className={cn(
            "mt-1 line-clamp-2 text-[13.5px] leading-relaxed",
            isLight ? "text-zinc-500" : "text-zinc-400"
          )}
        >
          {(profile.bio ?? "").trim() || "Stop planning. Start doing."}
        </p>
      </div>

      {/* Read-only Analytics Grid (drag-and-drop configured) */}
      {statMetrics.length > 0 && (
        <div
          className={cn(
            "grid border-t",
            gridColsClass,
            isLight ? "border-black/[0.07]" : "border-white/[0.08]"
          )}
        >
          {statMetrics.map((metricId, idx) => {
            const def = SHARE_METRIC_CATALOG.find((m) => m.id === metricId);
            if (!def) return null;
            const globalIdx = metrics.indexOf(metricId);
            const isLastInRow = (idx + 1) % colsCount === 0;
            const totalRows = Math.ceil(statMetrics.length / colsCount);
            const currentRow = Math.floor(idx / colsCount) + 1;
            const isLastRow = currentRow === totalRows;

            return (
              <div
                key={metricId}
                draggable={Boolean(onReorderMetric)}
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", String(globalIdx));
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                  if (onReorderMetric) e.preventDefault();
                }}
                onDrop={(e) => {
                  if (!onReorderMetric) return;
                  e.preventDefault();
                  const raw = e.dataTransfer.getData("text/plain");
                  const fromIdx = Number.parseInt(raw, 10);
                  if (!Number.isNaN(fromIdx) && fromIdx !== globalIdx) {
                    onReorderMetric(fromIdx, globalIdx);
                  }
                }}
                className={cn(
                  "flex flex-col items-center justify-center px-3 py-4 text-center transition-colors",
                  onReorderMetric &&
                    (isLight
                      ? "cursor-grab hover:bg-zinc-50 active:cursor-grabbing"
                      : "cursor-grab hover:bg-white/[0.03] active:cursor-grabbing"),
                  !isLastInRow &&
                    (isLight
                      ? "border-r border-black/[0.07]"
                      : "border-r border-white/[0.08]"),
                  !isLastRow &&
                    (isLight
                      ? "border-b border-black/[0.07]"
                      : "border-b border-white/[0.08]")
                )}
              >
                <span className="text-[19px] font-bold tracking-tight tabular-nums">
                  {def.getValue(snapshot, subjects)}
                </span>
                <span
                  className={cn(
                    "mt-0.5 text-[11.5px] font-medium",
                    isLight ? "text-zinc-500" : "text-zinc-400"
                  )}
                >
                  {def.label}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Equipped Achievements Strip (Max 4, big icons only, middle-only vertical dividers) */}
      {equippedBadges.length > 0 && (
        <div
          className={cn(
            "grid border-t",
            equippedBadges.length === 1
              ? "grid-cols-1"
              : equippedBadges.length === 2
                ? "grid-cols-2"
                : equippedBadges.length === 3
                  ? "grid-cols-3"
                  : "grid-cols-4",
            isLight ? "border-black/[0.07]" : "border-white/[0.08]"
          )}
        >
          {equippedBadges.map((ach, idx) => (
            <div
              key={ach.id}
              title={`${ach.title} — ${ach.description}`}
              className="relative flex h-16 items-center justify-center px-2 py-2 sm:h-[72px]"
            >
              <img
                src={ach.iconSrc}
                alt={ach.title}
                style={{
                  imageRendering: "pixelated",
                  transform: `scale(${ach.iconScale ?? 1})`,
                }}
                className="size-11 object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.4)] transition-transform duration-200 hover:scale-110 sm:size-12"
              />
              {idx < equippedBadges.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute top-3.5 bottom-3.5 right-0 w-px",
                    isLight ? "bg-black/[0.08]" : "bg-white/[0.1]"
                  )}
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Subjects Studied Row (mirrors reference's 3-column bottom bar) */}
      {showSubjects && (
        <div
          className={cn(
            "border-t",
            isLight ? "border-black/[0.07]" : "border-white/[0.08]"
          )}
        >
          {sortedSubjects.length === 0 ? (
            <div
              className={cn(
                "px-4 py-3.5 text-center text-xs",
                isLight ? "text-zinc-400" : "text-zinc-500"
              )}
            >
              No subjects logged yet · General Deep Focus
            </div>
          ) : (
            <div
              className={cn(
                "grid",
                sortedSubjects.length === 1
                  ? "grid-cols-1"
                  : sortedSubjects.length === 2
                    ? "grid-cols-2"
                    : "grid-cols-3"
              )}
            >
              {sortedSubjects.map((subject, idx) => (
                <div
                  key={subject.id}
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 px-2.5 py-3 text-center",
                    idx < sortedSubjects.length - 1 &&
                      (isLight
                        ? "border-r border-black/[0.07]"
                        : "border-r border-white/[0.08]")
                  )}
                >
                  <div className="flex max-w-full items-center gap-1.5">
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: subject.color }}
                    />
                    <span className="truncate text-xs font-medium">
                      {subject.name}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "font-mono text-[11px] tabular-nums",
                      isLight ? "text-zinc-500" : "text-zinc-400"
                    )}
                  >
                    {formatMinutesAsHoursMins(subject.minutesStudied)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
