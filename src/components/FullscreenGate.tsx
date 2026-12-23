import { useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  Lock,
  Maximize2,
  ShieldAlert,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { TimeMode } from "@/hooks/useTimeOfDay";
import { cn } from "@/lib/utils";

interface FullscreenGateProps {
  isFullscreen: boolean;
  hasExitedOnce: boolean;
  exitedDuringTimer: boolean;
  penaltyMinutes: number;
  targetHours: number;
  errorMessage: string | null;
  onEnterFullscreen: () => void;
  mode: TimeMode;
  backgroundImage: string;
}

/**
 * Clean, uncluttered full-viewport gatekeeper (z-[9999] so nothing ever renders above it).
 */
export function FullscreenGate({
  isFullscreen,
  hasExitedOnce,
  exitedDuringTimer,
  penaltyMinutes,
  targetHours,
  errorMessage,
  onEnterFullscreen,
  mode,
  backgroundImage,
}: FullscreenGateProps) {
  const [expanded, setExpanded] = useState(false);

  if (isFullscreen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fullscreen-gate-title"
      className="fixed inset-0 z-[9999] flex items-center justify-center p-6"
    >
      <div
        className="absolute inset-0 scale-105 bg-cover bg-center transition-all duration-700"
        style={{ backgroundImage: `url(${backgroundImage})` }}
      />
      <div
        className={
          mode === "night"
            ? "absolute inset-0 bg-black/80 backdrop-blur-2xl"
            : "absolute inset-0 bg-white/75 backdrop-blur-2xl"
        }
      />

      <div className="relative flex w-full max-w-md flex-col gap-6 rounded-2xl border border-border/70 bg-card/95 p-8 shadow-2xl backdrop-blur-xl">
        {/* Status Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img
              src={mode === "day" ? "/lets-logo-white.png" : "/lets-logo-black.png"}
              alt="Let's Do It"
              className="h-6 w-auto object-contain"
            />
            <Badge
              variant={hasExitedOnce ? "destructive" : "secondary"}
              className="gap-1.5 font-mono text-[11px] uppercase tracking-wider"
            >
            {exitedDuringTimer ? (
              <>
                <AlertTriangle className="size-3.5" />
                Timer Paused · +{penaltyMinutes}m
              </>
            ) : hasExitedOnce ? (
              <>
                <ShieldAlert className="size-3.5" />
                Focus Interrupted
              </>
            ) : (
              <>
                <Lock className="size-3.5" />
                Fullscreen Required
              </>
            )}
          </Badge>
          </div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            {mode === "day" ? "Day Mode" : "Night Mode"}
          </span>
        </div>

        {/* Title & Subtitle */}
        <div className="flex flex-col gap-2.5">
          <h2
            id="fullscreen-gate-title"
            className="font-heading text-3xl font-normal leading-tight tracking-tight sm:text-4xl"
          >
            {hasExitedOnce
              ? "Please make it full screen to continue."
              : "Please make it full screen to use this site."}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Let&apos;s Do It is built for total focus. No open tabs, no sidebar
            distractions, just you and your work.
          </p>
        </div>

        {exitedDuringTimer && penaltyMinutes > 0 && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-foreground">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-destructive">
              Penalty Pledge (+{penaltyMinutes}m · 2% of {targetHours}h)
            </p>
            <p className="mt-1.5 text-xs leading-relaxed">
              &ldquo;I lost {penaltyMinutes}m of focus, and I will study{" "}
              {penaltyMinutes}m extra to make up for it.&rdquo;
            </p>
          </div>
        )}

        {/* Smooth Expand/Collapse Details */}
        <div className="flex flex-col gap-2">
          <div
            className={cn(
              "grid transition-all duration-300 ease-out",
              expanded
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0"
            )}
          >
            <div className="overflow-hidden">
              <div className="mb-2 flex flex-col gap-2 rounded-xl border border-border/60 bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
                <p>
                  • Keeps browser tabs and notifications out of sight so your
                  mind stays on one task.
                </p>
                <p>
                  • Pressing{" "}
                  <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                    Esc
                  </kbd>{" "}
                  pauses the site right away. Exiting during a timer adds a
                  small make-up penalty.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="mx-auto flex items-center gap-1.5 py-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
          >
            <span>{expanded ? "Hide details" : "Why fullscreen"}</span>
            <ChevronDown
              className={cn(
                "size-3.5 transition-transform duration-300",
                expanded && "rotate-180"
              )}
            />
          </button>
        </div>

        {errorMessage && (
          <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {errorMessage}
          </p>
        )}

        {/* Action Button + Tagline with clean spacing */}
        <div className="flex flex-col gap-3 pt-1">
          <Button
            size="lg"
            className="h-12 w-full gap-2 rounded-xl text-base font-medium"
            onClick={onEnterFullscreen}
          >
            <Maximize2 data-icon="inline-start" />
            {exitedDuringTimer
              ? `Accept +${penaltyMinutes}m & Enter Fullscreen`
              : "Enter Fullscreen & Start Doing"}
          </Button>
          <p className="text-center font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            Stop planning. Start doing.
          </p>
        </div>
      </div>
    </div>
  );
}
