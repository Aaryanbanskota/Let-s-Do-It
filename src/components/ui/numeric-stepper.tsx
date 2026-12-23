import { Minus, Plus } from "lucide-react";

import { cn } from "@/lib/utils";

interface NumericStepperProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  onChange: (val: number) => void;
  className?: string;
  inputClassName?: string;
}

/**
 * Keyboard-editable numeric input with -/+ stepper buttons and no browser scroll arrows.
 */
export function NumericStepper({
  value,
  min = 0,
  max = 999,
  step = 1,
  suffix = "",
  onChange,
  className,
  inputClassName,
}: NumericStepperProps) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  return (
    <div
      className={cn(
        "flex items-center justify-between rounded-lg border border-border/60 bg-background px-2",
        className
      )}
    >
      <button
        type="button"
        onClick={() => onChange(clamp(value - step))}
        aria-label="Decrease"
        className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Minus className="size-3.5" />
      </button>

      <div className="flex items-center justify-center">
        <input
          type="text"
          inputMode="numeric"
          value={String(value)}
          onChange={(e) => {
            const digits = e.target.value.replace(/[^0-9]/g, "");
            if (digits === "") {
              onChange(min);
              return;
            }
            onChange(clamp(Number(digits)));
          }}
          className={cn(
            "w-12 bg-transparent text-center font-mono font-semibold tabular-nums focus:outline-none",
            inputClassName
          )}
        />
        {suffix && (
          <span className="font-mono text-xs text-muted-foreground">
            {suffix}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => onChange(clamp(value + step))}
        aria-label="Increase"
        className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}
