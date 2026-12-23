import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatDateKey, formatMinutesAsHoursMins } from "@/hooks/useStudyStore";
import { cn } from "@/lib/utils";

interface StudyCalendarProps {
  byDate: Map<string, number>;
  todayKey: string;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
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
 * Accurate month/year calendar with per-day study minutes indicator.
 */
export function StudyCalendar({ byDate, todayKey }: StudyCalendarProps) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedKey, setSelectedKey] = useState(todayKey);

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const items: Array<{ day: number | null; key: string | null }> = [];

    for (let i = 0; i < firstDay; i++) {
      items.push({ day: null, key: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const key = formatDateKey(new Date(viewYear, viewMonth, d));
      items.push({ day: d, key });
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

  const selectedMinutes = byDate.get(selectedKey) ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-heading text-2xl font-normal tracking-tight">
            {MONTHS[viewMonth]} {viewYear}
          </h3>
          <p className="font-mono text-[11px] text-muted-foreground">
            {selectedKey}: {formatMinutesAsHoursMins(selectedMinutes)} studied
          </p>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={goPrevMonth}
            aria-label="Previous month"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={goNextMonth}
            aria-label="Next month"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            className="py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground"
          >
            {w}
          </div>
        ))}

        {cells.map((cell, idx) => {
          if (!cell.day || !cell.key) {
            return <div key={`empty-${idx}`} className="h-9" />;
          }
          const mins = byDate.get(cell.key) ?? 0;
          const isToday = cell.key === todayKey;
          const isSelected = cell.key === selectedKey;

          return (
            <button
              key={cell.key}
              type="button"
              onClick={() => setSelectedKey(cell.key!)}
              className={cn(
                "relative flex h-9 flex-col items-center justify-center rounded-md font-mono text-xs transition-colors",
                isSelected
                  ? "bg-primary text-primary-foreground font-semibold"
                  : isToday
                    ? "border border-primary/60 text-foreground font-semibold"
                    : "text-foreground/85 hover:bg-muted"
              )}
            >
              <span>{cell.day}</span>
              {mins > 0 && (
                <span
                  className={cn(
                    "mt-0.5 size-1 rounded-full",
                    isSelected ? "bg-primary-foreground" : "bg-primary"
                  )}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
