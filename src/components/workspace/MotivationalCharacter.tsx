import { useEffect, useRef, useState } from "react";

import {
  getActiveSeasonalEvent,
  REGULAR_CHARACTERS,
  SEASONAL_EVENTS,
} from "@/lib/seasonalEvents";
import { cn } from "@/lib/utils";

const MOTIVATIONAL_QUOTES = [
  "Work hard, you will get this.",
  "Every focused minute is a brick in your future.",
  "Stay locked in. Your future self is watching.",
  "Small progress every day adds up to big results.",
  "Don't stop when you're tired. Stop when you're done.",
  "One more session. You're closer than you think.",
  "Discipline beats motivation when motivation fades.",
  "Deep focus today, effortless confidence tomorrow.",
  "Keep going—your consistency is your superpower.",
  "Breathe, focus, and conquer the next 25 minutes.",
  "You didn't come this far to only come this far.",
  "Make today count. Future you will thank you.",
];

const LAST_CHARACTERS_KEY = "lets-do-it-recent-characters";
const LAST_QUOTE_KEY = "lets-do-it-last-quote";

type Phase = "idle" | "entering" | "visible" | "exiting";

interface Appearance {
  characterSrc: string;
  quote: string;
}

function getRecentCharacters(): string[] {
  try {
    const raw = window.localStorage.getItem(LAST_CHARACTERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRecentCharacter(src: string) {
  try {
    const recent = getRecentCharacters().filter((c) => c !== src);
    recent.unshift(src);
    // Avoid repeating the last 5 characters across refreshes
    window.localStorage.setItem(
      LAST_CHARACTERS_KEY,
      JSON.stringify(recent.slice(0, 5))
    );
  } catch {
    // Ignore storage errors
  }
}

function pickRandomCharacter(
  fallbackLast: string | null,
  enableSeasonalEvents: boolean
): { src: string; isSeasonal: boolean; eventId: ReturnType<typeof getActiveSeasonalEvent> } {
  const activeEvent = enableSeasonalEvents ? getActiveSeasonalEvent() : null;
  const eventChars = activeEvent ? SEASONAL_EVENTS[activeEvent].characters : [];

  // When an event is active, favor event characters ~75% of the time
  const useEventPool =
    eventChars.length > 0 && Math.random() < 0.75;
  const sourcePool = useEventPool ? eventChars : REGULAR_CHARACTERS;

  const recent = getRecentCharacters();
  const excluded = new Set(recent);
  if (fallbackLast) excluded.add(fallbackLast);
  const filtered = sourcePool.filter((c) => !excluded.has(c));
  const candidates = filtered.length > 0 ? filtered : sourcePool;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  saveRecentCharacter(chosen);
  return {
    src: chosen,
    isSeasonal: useEventPool,
    eventId: activeEvent,
  };
}

function pickRandomQuote(
  fallbackLast: string | null,
  eventId: ReturnType<typeof getActiveSeasonalEvent>,
  preferSeasonal: boolean
): string {
  let storedLast: string | null = fallbackLast;
  try {
    storedLast = window.localStorage.getItem(LAST_QUOTE_KEY) ?? fallbackLast;
  } catch {
    // Ignore storage errors
  }
  const eventQuotes = eventId ? SEASONAL_EVENTS[eventId].quotes : [];
  const sourcePool =
    preferSeasonal && eventQuotes.length > 0
      ? eventQuotes
      : MOTIVATIONAL_QUOTES;
  const pool = sourcePool.filter((q) => q !== storedLast);
  const candidates = pool.length > 0 ? pool : sourcePool;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  try {
    window.localStorage.setItem(LAST_QUOTE_KEY, chosen);
  } catch {
    // Ignore storage errors
  }
  return chosen;
}

function computeReadingDurationMs(quote: string): number {
  // ~65ms per character + 2.2s base, clamped between 4.5s and 9s
  return Math.max(4500, Math.min(9000, 2200 + quote.length * 65));
}

interface MotivationalCharacterProps {
  enableSeasonalEvents?: boolean;
}

export function MotivationalCharacter({
  enableSeasonalEvents = true,
}: MotivationalCharacterProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [appearance, setAppearance] = useState<Appearance | null>(null);

  const lastCharRef = useRef<string | null>(null);
  const lastQuoteRef = useRef<string | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    let cancelled = false;

    const clearAllTimers = () => {
      cancelled = true;
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };

    const scheduleNext = (delayMs: number) => {
      const id = window.setTimeout(() => {
        if (cancelled) return;
        const picked = pickRandomCharacter(
          lastCharRef.current,
          enableSeasonalEvents
        );
        const nextChar = picked.src;
        const nextQuote = pickRandomQuote(
          lastQuoteRef.current,
          picked.eventId,
          picked.isSeasonal
        );
        lastCharRef.current = nextChar;
        lastQuoteRef.current = nextQuote;

        // Preload & decode the character PNG before animating either character or bubble
        const preloadImg = new Image();
        preloadImg.src = nextChar;
        const waitForDecode =
          typeof preloadImg.decode === "function"
            ? preloadImg.decode().catch(() => {})
            : new Promise<void>((resolve) => {
                preloadImg.onload = () => resolve();
                preloadImg.onerror = () => resolve();
              });

        waitForDecode.then(() => {
          if (cancelled) return;

          setAppearance({ characterSrc: nextChar, quote: nextQuote });
          setPhase("entering");

          // Trigger enter transition on next frame
          const enterFrame = window.setTimeout(() => {
            if (!cancelled) setPhase("visible");
          }, 40);

          const stayMs = computeReadingDurationMs(nextQuote);

          // Start exit animation after reading time
          const exitTimer = window.setTimeout(() => {
            if (cancelled) return;
            setPhase("exiting");

            // Wait for slide-down animation to finish before resetting to idle
            const cleanupTimer = window.setTimeout(() => {
              if (cancelled) return;
              setPhase("idle");
              setAppearance(null);
              // Very rare periodic reappearances: every 6 to 12 minutes
              const nextDelay = 360_000 + Math.floor(Math.random() * 360_000);
              scheduleNext(nextDelay);
            }, 750);

            timersRef.current.push(cleanupTimer);
          }, 40 + stayMs);

          timersRef.current.push(enterFrame, exitTimer);
        });
      }, delayMs);

      timersRef.current.push(id);
    };

    // Trigger shortly after refresh/load so the user gets an immediate welcome quote
    const initialDelay = 600;
    scheduleNext(initialDelay);

    return () => {
      clearAllTimers();
    };
  }, [enableSeasonalEvents]);

  if (phase === "idle" || !appearance) {
    return null;
  }

  const isVisible = phase === "visible";

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-14 left-2 z-30 flex items-end gap-2 select-none sm:bottom-0 sm:left-5 sm:gap-3 lg:left-16"
    >
      {/* Character rising from bottom-left */}
      <div
        className={cn(
          "shrink-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
          isVisible
            ? "translate-y-0 opacity-100"
            : "translate-y-full opacity-0"
        )}
      >
        <img
          src={appearance.characterSrc}
          alt="Study buddy motivation"
          style={{ imageRendering: "pixelated" }}
          className="h-32 w-auto object-contain drop-shadow-[0_14px_26px_rgba(0,0,0,0.5)] sm:h-48 lg:h-56 xl:h-60"
        />
      </div>

      {/* Pixel-art Speech Bubble (elevated near character's head) */}
      <div
        className={cn(
          "relative mb-28 -ml-3 max-w-[calc(100vw-8.5rem)] origin-bottom-left border-2 border-white/25 bg-[#111114]/95 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-zinc-100 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.75)] backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:mb-40 sm:-ml-4 sm:max-w-[290px] sm:px-4 sm:py-3 sm:text-[13px] lg:mb-48 xl:mb-52",
          isVisible
            ? "translate-y-0 scale-100 opacity-100 delay-150"
            : "translate-y-3 scale-90 opacity-0 delay-0"
        )}
      >
        {/* Subtle inner pixel highlight */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-white/15"
        />
        <p className="tracking-tight text-white/95">{appearance.quote}</p>
        {/* Stepped pixel tail pointing left toward character */}
        <span
          aria-hidden="true"
          className="absolute -bottom-2 left-4 h-2 w-2 border-r-2 border-b-2 border-white/25 bg-[#111114]"
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-3 left-3 h-1.5 w-1.5 bg-white/25"
        />
      </div>
    </div>
  );
}
