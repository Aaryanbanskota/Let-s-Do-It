import { useState } from "react";
import {
  Check,
  ChevronDown,
  Clock,
  Coffee,
  Pause,
  Play,
  Square,
  Timer,
} from "lucide-react";

import { NumericStepper } from "@/components/ui/numeric-stepper";
import type { TimerMode } from "@/hooks/useFocusTimer";
import { playTickSound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type { ClockStyle, SubjectItem } from "@/types/app";

interface FocusViewProps {
  subjects: SubjectItem[];
  clockStyle: ClockStyle;
  playSound: boolean;
  timer: {
    timerMode: TimerMode;
    pomodoroMinutes: number;
    breakMinutes: number;
    countdownMinutes: number;
    formattedClock: string;
    isRunning: boolean;
    isBreak: boolean;
    selectedSubjectId: string | null;
    setSelectedSubjectId: (id: string | null) => void;
    switchMode: (mode: TimerMode) => void;
    applyDeepWorkPreset: (focusMins: number, brkMins: number) => void;
    updateCustomMinutes: (mins: number) => void;
    skipBreak: () => void;
    start: () => void;
    pause: () => void;
    finish: () => void;
  };
}

const PRESETS = [
  { label: "25 / 5", focus: 25, brk: 5 },
  { label: "50 / 10", focus: 50, brk: 10 },
  { label: "90 / 20", focus: 90, brk: 20 },
];

/**
 * Serene, ultra-clean Focus Mode layout matching the reference screenshot.
 */
export function FocusView({
  subjects,
  clockStyle,
  playSound,
  timer,
}: FocusViewProps) {
  const [subjectMenuOpen, setSubjectMenuOpen] = useState(false);

  const clockFontClass =
    clockStyle === "editorial"
      ? "font-heading"
      : clockStyle === "mono"
        ? "font-mono"
        : "font-sans";

  const activeSubjectLabel =
    subjects.find((s) => s.id === timer.selectedSubjectId)?.name ??
    "General Focus";

  return (
    <div className="flex min-h-full w-full flex-col items-center justify-between gap-10 px-4 pt-6 pb-8 sm:gap-14 sm:px-8 sm:pt-10 sm:pb-12 lg:h-full [@media(max-height:500px)]:gap-4 [@media(max-height:500px)]:py-3">
      {/* Top Minimal Mode Pills */}
      <div className="flex flex-col items-center gap-3.5">
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          {(["pomodoro", "countdown", "stopwatch"] as TimerMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                playTickSound(playSound);
                timer.switchMode(m);
              }}
              className={cn(
                "flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs capitalize transition-all duration-200 sm:px-5 sm:py-2.5 sm:text-sm",
                timer.timerMode === m
                  ? "border border-white/15 bg-white/12 font-medium text-white shadow-sm backdrop-blur-md"
                  : "text-white/55 hover:bg-white/5 hover:text-white/90"
              )}
            >
              {m === "stopwatch" ? (
                <Timer className="size-4" />
              ) : (
                <Clock className="size-4" />
              )}
              {m}
            </button>
          ))}
        </div>

        {timer.timerMode === "pomodoro" && !timer.isBreak && !timer.isRunning && (
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
            {PRESETS.map((p) => {
              const active =
                timer.pomodoroMinutes === p.focus &&
                timer.breakMinutes === p.brk;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    playTickSound(playSound);
                    timer.applyDeepWorkPreset(p.focus, p.brk);
                  }}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 font-mono text-xs transition-colors sm:px-4",
                    active
                      ? "bg-white/15 font-medium text-white"
                      : "text-white/45 hover:bg-white/5 hover:text-white/85"
                  )}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Centered Hero Clock + FOCUS MODE Label (pushed down with generous space) */}
      <div className="my-auto flex flex-col items-center gap-4 py-4 sm:gap-5 sm:py-6">
        <div
          className={cn(
            "text-7xl leading-none font-bold tracking-tight text-white tabular-nums sm:text-8xl lg:text-[7.5rem] xl:text-[8.5rem] [@media(max-height:500px)]:text-5xl",
            clockFontClass,
            timer.isBreak && "text-emerald-400"
          )}
        >
          {timer.formattedClock}
        </div>
        <span className="flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.4em] text-white/60 sm:text-sm">
          {timer.isBreak ? (
            <>
              <Coffee className="size-4 text-emerald-400" />
              Break Mode
            </>
          ) : (
            "Focus Mode"
          )}
        </span>
      </div>

      {/* Play/Pause & Finish Controls + Duration / Subject Controls */}
      <div className="flex flex-col items-center gap-7 sm:gap-8">
        <div className="flex items-center gap-6 sm:gap-8">
          {!timer.isRunning ? (
            <button
              type="button"
              onClick={timer.start}
              aria-label="Start focus"
              className="flex size-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:bg-white/15 sm:size-16"
            >
              <Play className="size-6 sm:size-7" />
            </button>
          ) : (
            <button
              type="button"
              onClick={timer.pause}
              aria-label="Pause focus"
              className="flex size-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:bg-white/15 sm:size-16"
            >
              <Pause className="size-6 sm:size-7" />
            </button>
          )}
          <button
            type="button"
            onClick={timer.isBreak ? timer.skipBreak : timer.finish}
            aria-label={timer.isBreak ? "Skip break" : "Finish focus"}
            title={timer.isBreak ? "Skip Break" : "Finish Session"}
            className="flex size-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/80 backdrop-blur-md transition-all hover:scale-105 hover:bg-white/10 hover:text-white sm:size-14"
          >
            <Square className="size-5 sm:size-6" />
          </button>
        </div>

        {!timer.isRunning && (
          <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
            {timer.timerMode !== "stopwatch" && !timer.isBreak && (
              <NumericStepper
                value={
                  timer.timerMode === "pomodoro"
                    ? timer.pomodoroMinutes
                    : timer.countdownMinutes
                }
                min={1}
                max={180}
                step={5}
                suffix="m"
                onChange={(val) => {
                  playTickSound(playSound);
                  timer.updateCustomMinutes(val);
                }}
                className="h-10 border-white/15 bg-white/8 backdrop-blur-md sm:h-11"
                inputClassName="text-sm text-white"
              />
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  playTickSound(playSound);
                  setSubjectMenuOpen((o) => !o);
                }}
                className="flex h-10 min-w-48 items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/8 px-4 text-xs text-white/90 backdrop-blur-md transition-colors hover:bg-white/12 sm:h-11 sm:min-w-52 sm:text-sm"
              >
                <span className="truncate">{activeSubjectLabel}</span>
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-white/55 transition-transform duration-200",
                    subjectMenuOpen && "rotate-180"
                  )}
                />
              </button>

              {subjectMenuOpen && (
                <div className="animate-in fade-in-0 zoom-in-95 absolute bottom-12 left-0 z-30 w-56 rounded-xl border border-white/15 bg-zinc-950/95 p-1.5 shadow-xl backdrop-blur-xl duration-150">
                  <button
                    type="button"
                    onClick={() => {
                      playTickSound(playSound);
                      timer.setSelectedSubjectId(null);
                      setSubjectMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-white transition-colors hover:bg-white/10 sm:text-sm"
                  >
                    <span>General Focus</span>
                    {timer.selectedSubjectId === null && (
                      <Check className="size-4 text-primary" />
                    )}
                  </button>
                  {subjects.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        playTickSound(playSound);
                        timer.setSelectedSubjectId(s.id);
                        setSubjectMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-white transition-colors hover:bg-white/10 sm:text-sm"
                    >
                      <span className="truncate">{s.name}</span>
                      {timer.selectedSubjectId === s.id && (
                        <Check className="size-4 shrink-0 text-primary" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
