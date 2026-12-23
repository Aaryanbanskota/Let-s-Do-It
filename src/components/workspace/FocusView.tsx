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
    <div className="flex h-full w-full flex-col items-center justify-center gap-8 px-6">
      {/* Mode Switcher + Deep-Work Presets */}
      <div className="flex flex-col items-center gap-3">
        <div className="flex items-center gap-3">
          {(["pomodoro", "countdown", "stopwatch"] as TimerMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                playTickSound(playSound);
                timer.switchMode(m);
              }}
              className={cn(
                "flex items-center gap-2 rounded-lg px-4 py-2 font-mono text-xs capitalize transition-colors",
                timer.timerMode === m
                  ? "border border-border/60 bg-background/40 text-foreground backdrop-blur-sm"
                  : "text-muted-foreground hover:text-foreground"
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

        {timer.timerMode === "pomodoro" && !timer.isBreak && (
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
                    "rounded-full border px-3 py-1 font-mono text-[11px] transition-colors",
                    active
                      ? "border-primary bg-primary/20 text-primary"
                      : "border-border/50 bg-background/30 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Centered Clock */}
      <div className="flex flex-col items-center gap-3">
        <div
          className={cn(
            "text-7xl font-semibold tracking-tight tabular-nums sm:text-8xl",
            clockFontClass,
            timer.isBreak && "text-emerald-400"
          )}
        >
          {timer.formattedClock}
        </div>
        <span className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">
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

      {/* Controls */}
      <div className="flex flex-col items-center gap-5">
        <div className="flex items-center gap-6">
          {!timer.isRunning ? (
            <button
              type="button"
              onClick={timer.start}
              aria-label="Start focus"
              className="rounded-xl p-3 text-foreground/85 transition-colors hover:bg-white/10 hover:text-foreground"
            >
              <Play className="size-6" />
            </button>
          ) : (
            <button
              type="button"
              onClick={timer.pause}
              aria-label="Pause focus"
              className="rounded-xl p-3 text-foreground/85 transition-colors hover:bg-white/10 hover:text-foreground"
            >
              <Pause className="size-6" />
            </button>
          )}
          <button
            type="button"
            onClick={timer.isBreak ? timer.skipBreak : timer.finish}
            aria-label={timer.isBreak ? "Skip break" : "Finish focus"}
            title={timer.isBreak ? "Skip Break" : "Finish Session"}
            className="rounded-xl p-3 text-foreground/85 transition-colors hover:bg-white/10 hover:text-foreground"
          >
            <Square className="size-6" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {timer.timerMode !== "stopwatch" && !timer.isRunning && !timer.isBreak && (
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
              className="h-9 bg-background/50 backdrop-blur-sm"
              inputClassName="text-xs"
            />
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                playTickSound(playSound);
                setSubjectMenuOpen((o) => !o);
              }}
              className="flex h-9 min-w-48 items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/50 px-3 text-xs backdrop-blur-sm transition-colors hover:bg-background/70"
            >
              <span>{activeSubjectLabel}</span>
              <ChevronDown
                className={cn(
                  "size-3.5 text-muted-foreground transition-transform duration-200",
                  subjectMenuOpen && "rotate-180"
                )}
              />
            </button>

            {subjectMenuOpen && (
              <div className="animate-in fade-in-0 zoom-in-95 absolute bottom-11 left-0 z-30 w-56 rounded-xl border border-border/70 bg-card/95 p-1.5 shadow-xl backdrop-blur-xl duration-150">
                <button
                  type="button"
                  onClick={() => {
                    playTickSound(playSound);
                    timer.setSelectedSubjectId(null);
                    setSubjectMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors hover:bg-muted"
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
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors hover:bg-muted"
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
      </div>
    </div>
  );
}
