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
    <div className="flex min-h-full w-full flex-col items-center justify-center gap-8 px-4 py-4 sm:gap-12 sm:px-6 lg:h-full [@media(max-height:500px)]:gap-4">
      {/* Top Minimal Mode Pills (Matching Reference) */}
      <div className="flex flex-col items-center gap-3">
        <div className="flex items-center gap-2">
          {(["pomodoro", "countdown", "stopwatch"] as TimerMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                playTickSound(playSound);
                timer.switchMode(m);
              }}
              className={cn(
                "flex items-center gap-2 rounded-lg px-4 py-2 text-xs capitalize transition-all duration-200",
                timer.timerMode === m
                  ? "border border-white/10 bg-white/10 font-medium text-white backdrop-blur-md"
                  : "text-white/50 hover:text-white/85"
              )}
            >
              {m === "stopwatch" ? (
                <Timer className="size-3.5" />
              ) : (
                <Clock className="size-3.5" />
              )}
              {m}
            </button>
          ))}
        </div>

        {timer.timerMode === "pomodoro" && !timer.isBreak && !timer.isRunning && (
          <div className="flex items-center gap-2">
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
                    "rounded-full px-3 py-1 font-mono text-[11px] transition-colors",
                    active
                      ? "bg-white/15 text-white"
                      : "text-white/40 hover:text-white/80"
                  )}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Centered Hero Clock + FOCUS MODE Label */}
      <div className="flex flex-col items-center gap-3">
        <div
          className={cn(
            "text-6xl font-bold tracking-tight text-white tabular-nums sm:text-7xl lg:text-[5.5rem] [@media(max-height:500px)]:text-5xl",
            clockFontClass,
            timer.isBreak && "text-emerald-400"
          )}
        >
          {timer.formattedClock}
        </div>
        <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.35em] text-white/55">
          {timer.isBreak ? (
            <>
              <Coffee className="size-3.5 text-emerald-400" />
              Break Mode
            </>
          ) : (
            "Focus Mode"
          )}
        </span>
      </div>

      {/* Minimal Pause / Play & Finish Icons + Subtle Duration / Subject Controls */}
      <div className="flex flex-col items-center gap-6">
        <div className="flex items-center gap-7">
          {!timer.isRunning ? (
            <button
              type="button"
              onClick={timer.start}
              aria-label="Start focus"
              className="rounded-xl p-2.5 text-white/80 transition-all hover:scale-110 hover:text-white"
            >
              <Play className="size-6" />
            </button>
          ) : (
            <button
              type="button"
              onClick={timer.pause}
              aria-label="Pause focus"
              className="rounded-xl p-2.5 text-white/80 transition-all hover:scale-110 hover:text-white"
            >
              <Pause className="size-6" />
            </button>
          )}
          <button
            type="button"
            onClick={timer.isBreak ? timer.skipBreak : timer.finish}
            aria-label={timer.isBreak ? "Skip break" : "Finish focus"}
            title={timer.isBreak ? "Skip Break" : "Finish Session"}
            className="rounded-xl p-2.5 text-white/80 transition-all hover:scale-110 hover:text-white"
          >
            <Square className="size-5" />
          </button>
        </div>

        {!timer.isRunning && (
          <div className="flex flex-wrap items-center justify-center gap-3 opacity-80 transition-opacity hover:opacity-100">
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
                className="h-8 border-white/10 bg-white/5 backdrop-blur-sm"
                inputClassName="text-xs text-white"
              />
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  playTickSound(playSound);
                  setSubjectMenuOpen((o) => !o);
                }}
                className="flex h-8 min-w-44 items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 text-xs text-white/85 backdrop-blur-sm transition-colors hover:bg-white/10"
              >
                <span>{activeSubjectLabel}</span>
                <ChevronDown
                  className={cn(
                    "size-3.5 text-white/50 transition-transform duration-200",
                    subjectMenuOpen && "rotate-180"
                  )}
                />
              </button>

              {subjectMenuOpen && (
                <div className="animate-in fade-in-0 zoom-in-95 absolute bottom-10 left-0 z-30 w-52 rounded-xl border border-white/15 bg-zinc-950/95 p-1.5 shadow-xl backdrop-blur-xl duration-150">
                  <button
                    type="button"
                    onClick={() => {
                      playTickSound(playSound);
                      timer.setSelectedSubjectId(null);
                      setSubjectMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-white transition-colors hover:bg-white/10"
                  >
                    <span>General Focus</span>
                    {timer.selectedSubjectId === null && (
                      <Check className="size-3.5 text-primary" />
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
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-white transition-colors hover:bg-white/10"
                    >
                      <span>{s.name}</span>
                      {timer.selectedSubjectId === s.id && (
                        <Check className="size-3.5 text-primary" />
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
