import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Plus,
  Square,
  Timer,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NumericStepper } from "@/components/ui/numeric-stepper";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { TimerMode } from "@/hooks/useFocusTimer";
import { formatDateKey, formatMinutesAsHoursMins } from "@/hooks/useStudyStore";
import { playTickSound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type { ClockStyle, StudySession, SubjectItem } from "@/types/app";

interface DashboardViewProps {
  byDate: Map<string, number>;
  todayKey: string;
  clockStyle: ClockStyle;
  playSound: boolean;
  subjects: SubjectItem[];
  onCreateSubject: (name: string) => string | null;
  onSaveQuickNote: (content: string, subjectId: string | null) => void;
  onLogDaySession: (
    minutes: number,
    subjectId: string | null,
    mode: StudySession["mode"],
    dateKey: string,
    topicName?: string,
    note?: string
  ) => void;
  timer: {
    timerMode: TimerMode;
    formattedClock: string;
    isRunning: boolean;
    switchMode: (mode: TimerMode) => void;
    start: () => void;
    pause: () => void;
    finish: () => void;
  };
}

const WEEKDAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const MONTHS = [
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

/**
 * High-contrast Month Calendar (collapsible) + Focus Mode Timer.
 * Clicking any calendar date opens the Day Log modal (Hours, Minutes, Subject/Topic, Daily Note).
 */
export function DashboardView({
  byDate,
  todayKey,
  clockStyle,
  playSound,
  subjects,
  onCreateSubject,
  onSaveQuickNote,
  onLogDaySession,
  timer,
}: DashboardViewProps) {
  const [calendarOpen, setCalendarOpen] = useState(true);
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());

  // Day Log Modal state
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [logHours, setLogHours] = useState(0);
  const [logMinutes, setLogMinutes] = useState(0);
  const [logSubjectId, setLogSubjectId] = useState<string>("general");
  const [logFocusType, setLogFocusType] = useState<string>("General Study");
  const [creatingSub, setCreatingSub] = useState(false);
  const [newSubDraft, setNewSubDraft] = useState("");
  const [logNote, setLogNote] = useState("");

  const cells = useMemo(() => {
    const jsDay = new Date(viewYear, viewMonth, 1).getDay();
    const offset = (jsDay + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const items: Array<{ date: Date; day: number; key: string; isCurrentMonth: boolean }> = [];

    const prevMonthLastDay = new Date(viewYear, viewMonth, 0).getDate();
    for (let i = offset - 1; i >= 0; i--) {
      const d = prevMonthLastDay - i;
      const dt = new Date(viewYear, viewMonth - 1, d);
      items.push({ date: dt, day: d, key: formatDateKey(dt), isCurrentMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth, d);
      items.push({ date: dt, day: d, key: formatDateKey(dt), isCurrentMonth: true });
    }
    const remaining = 42 - items.length;
    for (let d = 1; d <= remaining; d++) {
      const dt = new Date(viewYear, viewMonth + 1, d);
      items.push({ date: dt, day: d, key: formatDateKey(dt), isCurrentMonth: false });
    }
    return items;
  }, [viewMonth, viewYear]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSaveDayLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate) return;
    const resolvedSubjectId =
      logSubjectId === "general" ? null : logSubjectId;
    const totalMins = logHours * 60 + logMinutes;
    if (totalMins > 0) {
      onLogDaySession(
        totalMins,
        resolvedSubjectId,
        "manual",
        formatDateKey(selectedDate),
        logFocusType,
        logNote.trim() || undefined
      );
    }
    if (logNote.trim()) {
      onSaveQuickNote(logNote.trim(), resolvedSubjectId);
    }
    setSelectedDate(null);
    setLogHours(0);
    setLogMinutes(0);
    setLogNote("");
    setCreatingSub(false);
    setNewSubDraft("");
  };

  const handleInlineCreateSubject = () => {
    if (!newSubDraft.trim()) return;
    const createdId = onCreateSubject(newSubDraft);
    if (createdId) setLogSubjectId(createdId);
    setNewSubDraft("");
    setCreatingSub(false);
  };

  const clockFontClass =
    clockStyle === "editorial"
      ? "font-heading"
      : clockStyle === "mono"
        ? "font-mono"
        : "font-sans";

  return (
    <div className="flex min-h-full w-full items-center justify-center gap-6 px-2 py-2 sm:px-6 lg:h-full lg:gap-8 lg:px-10">
      {/* Fallback Show Calendar button on mobile/tablet if collapsed before resize */}
      {!calendarOpen && (
        <button
          type="button"
          onClick={() => {
            playTickSound(playSound);
            setCalendarOpen(true);
          }}
          aria-label="Show calendar"
          className="flex items-center gap-2 rounded-lg border border-border/60 bg-background/70 px-4 py-2 font-mono text-xs text-foreground backdrop-blur-md transition-colors hover:bg-background/90 lg:hidden"
        >
          <PanelLeftOpen className="size-4" />
          <span>Show Calendar</span>
        </button>
      )}

      {/* Left: Smoothly Collapsible Calendar (Only Calendar shown on mobile/tablet) */}
      <div
        className={cn(
          "overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          calendarOpen
            ? "w-full max-w-[660px] flex-1 opacity-100 scale-100"
            : "w-0 max-w-0 flex-none opacity-0 scale-95 pointer-events-none"
        )}
      >
        <div
          data-snow-surface
          className="relative flex w-full flex-col gap-3 rounded-2xl border border-border/60 bg-background/70 p-3.5 shadow-xl backdrop-blur-xl sm:p-6"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  playTickSound(playSound);
                  setCalendarOpen(false);
                }}
                aria-label="Collapse calendar"
                className="hidden rounded-md border border-border/60 bg-card/70 p-1.5 text-muted-foreground transition-colors hover:text-foreground lg:inline-flex"
              >
                <PanelLeftClose className="size-4" />
              </button>

              <div className="flex items-center gap-1 sm:gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playTickSound(playSound);
                    goPrevMonth();
                  }}
                  aria-label="Previous month"
                  className="p-1 text-muted-foreground hover:text-foreground"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <span className="whitespace-nowrap font-heading text-base italic tracking-tight text-foreground sm:text-xl">
                  {MONTHS[viewMonth]} {viewYear}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playTickSound(playSound);
                    goNextMonth();
                  }}
                  aria-label="Next month"
                  className="p-1 text-muted-foreground hover:text-foreground"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
            <span className="hidden whitespace-nowrap font-mono text-[10px] uppercase tracking-wider text-muted-foreground sm:inline">
              Click today/future to log
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((w) => (
              <div
                key={w}
                className="pb-1 text-center font-mono text-[10px] font-semibold tracking-widest text-muted-foreground"
              >
                {w}
              </div>
            ))}

            {cells.map((cell) => {
              const mins = byDate.get(cell.key) ?? 0;
              const isToday = cell.key === todayKey;
              const isPast = cell.key < todayKey;
              const hasActivity = mins > 0;

              return (
                <button
                  key={cell.key}
                  type="button"
                  disabled={isPast}
                  onClick={() => {
                    if (isPast) return;
                    playTickSound(playSound);
                    setSelectedDate(cell.date);
                  }}
                  title={
                    isPast
                      ? "Past day (locked)"
                      : "Click to log study time & note"
                  }
                  className={cn(
                    "flex aspect-square flex-col justify-between rounded-lg border p-2.5 text-left transition-colors",
                    isPast
                      ? "cursor-not-allowed border-border/30 bg-muted/20 opacity-40"
                      : isToday
                        ? "border-primary bg-primary/15 shadow-sm"
                        : hasActivity
                          ? "border-primary/50 bg-primary/10 hover:bg-primary/20"
                          : "border-border/60 bg-card/65 hover:border-foreground/50 hover:bg-card/85",
                    !cell.isCurrentMonth && "opacity-30"
                  )}
                >
                  <span
                    className={cn(
                      "font-mono text-xs",
                      isToday
                        ? "font-bold text-primary"
                        : isPast
                          ? "text-muted-foreground"
                          : "font-medium text-foreground/90"
                    )}
                  >
                    {cell.day}
                  </span>

                  {hasActivity && (
                    <span className="self-center rounded bg-primary/20 px-1.5 py-0.5 font-mono text-xs font-semibold text-primary">
                      {formatMinutesAsHoursMins(mins)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Minimal Focus Timer (desktop lg+ only; mobile/tablet shows Calendar only) */}
      <div className="relative hidden flex-1 flex-col items-center justify-center gap-6 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:flex">
        <button
          type="button"
          onClick={() => {
            playTickSound(playSound);
            setCalendarOpen(true);
          }}
          aria-label="Show calendar"
          className={cn(
            "absolute left-0 top-0 flex items-center gap-2 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-mono text-xs text-foreground backdrop-blur-md transition-all duration-300 hover:bg-background/80",
            calendarOpen
              ? "pointer-events-none scale-90 opacity-0"
              : "scale-100 opacity-100"
          )}
        >
          <PanelLeftOpen className="size-4" />
          <span>Calendar</span>
        </button>

        <div className="flex items-center gap-4 text-muted-foreground">
          <button
            type="button"
            onClick={() => timer.switchMode("stopwatch")}
            title="Stopwatch"
            className={cn(
              "rounded-full p-2 transition-colors",
              timer.timerMode === "stopwatch"
                ? "text-foreground"
                : "hover:text-foreground"
            )}
          >
            <Timer className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => timer.switchMode("pomodoro")}
            title="Pomodoro / Countdown"
            className={cn(
              "rounded-full p-2 transition-colors",
              timer.timerMode !== "stopwatch"
                ? "text-foreground"
                : "hover:text-foreground"
            )}
          >
            <Clock className="size-5" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-2">
          <div
            className={cn(
              "text-6xl font-semibold tracking-tight tabular-nums sm:text-7xl",
              clockFontClass
            )}
          >
            {timer.formattedClock}
          </div>
          <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted-foreground">
            Focus Mode
          </span>
        </div>

        <div className="flex items-center gap-5">
          {!timer.isRunning ? (
            <button
              type="button"
              onClick={timer.start}
              aria-label="Start timer"
              className="rounded-lg p-2.5 text-foreground/85 transition-colors hover:bg-white/10 hover:text-foreground"
            >
              <Play className="size-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={timer.pause}
              aria-label="Pause timer"
              className="rounded-lg p-2.5 text-foreground/85 transition-colors hover:bg-white/10 hover:text-foreground"
            >
              <Pause className="size-5" />
            </button>
          )}
          <button
            type="button"
            onClick={timer.finish}
            aria-label="Finish session"
            className="rounded-lg p-2.5 text-foreground/85 transition-colors hover:bg-white/10 hover:text-foreground"
          >
            <Square className="size-5" />
          </button>
        </div>
      </div>

      {/* Day Log Modal (Screenshot 3 Reference) */}
      <Dialog
        open={selectedDate !== null}
        onOpenChange={(open) => !open && setSelectedDate(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-center text-sm font-medium text-muted-foreground">
              {selectedDate?.toLocaleDateString("en-US", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveDayLog} className="flex flex-col gap-4">
            <div>
              <Label className="text-xs font-medium">Duration</Label>
              <p className="mb-2 text-[11px] text-muted-foreground">
                Type or step how many hours and minutes you studied.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col items-center gap-1">
                  <NumericStepper
                    value={logHours}
                    min={0}
                    max={24}
                    onChange={setLogHours}
                    className="h-12 w-full"
                    inputClassName="text-xl"
                  />
                  <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    Hours
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <NumericStepper
                    value={logMinutes}
                    min={0}
                    max={59}
                    step={5}
                    onChange={setLogMinutes}
                    className="h-12 w-full"
                    inputClassName="text-xl"
                  />
                  <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    Minutes
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-medium">Study Type</Label>
              <p className="text-[11px] text-muted-foreground">
                Choose the mode for this study block.
              </p>
              <Select
                value={logFocusType}
                onValueChange={(v) => v && setLogFocusType(v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Study mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="General Study">General Study</SelectItem>
                    <SelectItem value="General Focus">General Focus</SelectItem>
                    <SelectItem value="Focus Mode">Focus Mode</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-medium">Subject</Label>
              <p className="text-[11px] text-muted-foreground">
                Pick an existing subject or create a new one right here.
              </p>
              <div className="flex items-center gap-2">
                <Select
                  value={logSubjectId}
                  onValueChange={(v) => v && setLogSubjectId(v)}
                >
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="general">No Subject (General)</SelectItem>
                      {subjects.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={() => setCreatingSub((v) => !v)}
                  title="Create new subject"
                >
                  <Plus className="size-4" />
                </Button>
              </div>

              {creatingSub && (
                <div className="flex items-center gap-2 pt-1">
                  <Input
                    value={newSubDraft}
                    onChange={(e) => setNewSubDraft(e.target.value)}
                    placeholder="New subject name..."
                    className="h-8 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleInlineCreateSubject}
                  >
                    Create
                  </Button>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-medium">Daily Note</Label>
              <p className="text-[11px] text-muted-foreground">
                Write a short note about what you covered today.
              </p>
              <Textarea
                value={logNote}
                onChange={(e) => setLogNote(e.target.value)}
                placeholder="Write a short note..."
                className="min-h-20 resize-none text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedDate(null)}
              >
                Close
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
