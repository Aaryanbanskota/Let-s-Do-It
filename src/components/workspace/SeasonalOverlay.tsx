import { useCallback, useEffect, useRef, useState } from "react";
import { Snowflake } from "lucide-react";

import { getActiveSeasonalEvent, SEASONAL_EVENTS } from "@/lib/seasonalEvents";
import { cn } from "@/lib/utils";

import type { AppPage } from "@/types/app";

interface SeasonalOverlayProps {
  enabled: boolean;
  activePage?: AppPage;
}

interface ParticleConfig {
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
}

const PARTICLES: ParticleConfig[] = [
  { left: "4%", size: 4, duration: "13s", delay: "-2s", opacity: 0.55 },
  { left: "9%", size: 3, duration: "16s", delay: "-7s", opacity: 0.4 },
  { left: "14%", size: 5, duration: "12s", delay: "-4s", opacity: 0.6 },
  { left: "20%", size: 3, duration: "18s", delay: "-11s", opacity: 0.35 },
  { left: "26%", size: 4, duration: "14s", delay: "-1s", opacity: 0.5 },
  { left: "32%", size: 6, duration: "11s", delay: "-6s", opacity: 0.45 },
  { left: "38%", size: 3, duration: "17s", delay: "-9s", opacity: 0.38 },
  { left: "44%", size: 4, duration: "13.5s", delay: "-3s", opacity: 0.55 },
  { left: "50%", size: 5, duration: "15s", delay: "-12s", opacity: 0.42 },
  { left: "56%", size: 3, duration: "14.5s", delay: "-5s", opacity: 0.48 },
  { left: "62%", size: 4, duration: "12.5s", delay: "-8s", opacity: 0.52 },
  { left: "68%", size: 6, duration: "16.5s", delay: "-2.5s", opacity: 0.36 },
  { left: "74%", size: 3, duration: "13s", delay: "-10s", opacity: 0.45 },
  { left: "80%", size: 5, duration: "11.5s", delay: "-4.5s", opacity: 0.58 },
  { left: "86%", size: 4, duration: "15.5s", delay: "-7.5s", opacity: 0.4 },
  { left: "91%", size: 3, duration: "14s", delay: "-1.5s", opacity: 0.5 },
  { left: "96%", size: 5, duration: "12s", delay: "-6.5s", opacity: 0.46 },
];

/**
 * Lightweight, GPU-accelerated seasonal atmosphere overlay:
 * - Renders falling snow (Christmas), festival sparkles (Dashain), or spooky embers (Halloween).
 * - Accumulates snow caps on [data-snow-surface] elements during Christmas.
 * - Supports shaking snow off via button click, rapid mouse wiggle, or phone shake.
 * - Displays ambient corner decorations for the active event.
 */
const EASTER_EGG_MESSAGES: Record<string, string[]> = {
  "christmas-snowman": [
    "*brrr!* Don't mind me, just chilling while you study!",
    "You found me! +100 cozy focus energy.",
    "Psst... stay hydrated and keep your streak alive!",
    "Shake the screen if I get too buried in snow!",
  ],
  "christmas-tree": [
    "You found a hidden gift: Unstoppable Focus!",
    "Under the tree: pure discipline—no wrapping needed.",
    "May your goals shine brighter than these lights!",
    "Secret Santa says: Finish one more Pomodoro!",
  ],
  "dashain-celebration": [
    "Happy Dashain! Wishing you strength and top marks.",
    "You found the festive blessing—keep shining!",
  ],
  "halloween-pumpkin": [
    "Boo! Just kidding—procrastination is scarier.",
    "Hidden treat unlocked: zero distractions!",
  ],
  "halloween-skull": [
    "Focus till the bones rattle! You've got this.",
    "A secret skull winked at your study streak.",
  ],
};

function getDecoEggKey(src: string): string {
  if (src.includes("snowman")) return "christmas-snowman";
  if (src.includes("tree")) return "christmas-tree";
  if (src.includes("dashain")) return "dashain-celebration";
  if (src.includes("pumpkin")) return "halloween-pumpkin";
  return "halloween-skull";
}

export function SeasonalOverlay({ enabled, activePage }: SeasonalOverlayProps) {
  const activeEvent = enabled ? getActiveSeasonalEvent() : null;
  const isChristmas = activeEvent === "christmas";
  const isHalloween = activeEvent === "halloween";
  const isDashain = activeEvent === "dashain";

  const [snowLevel, setSnowLevel] = useState(0); // 0 to 1
  const [isShaking, setIsShaking] = useState(false);
  const [eggBubble, setEggBubble] = useState<{
    key: string;
    text: string;
  } | null>(null);
  const [poppedSlot, setPoppedSlot] = useState<string | null>(null);

  const eggTimerRef = useRef<number | null>(null);
  const lastShakeAtRef = useRef(0);
  const prevPageRef = useRef<AppPage | undefined>(activePage);
  const mouseTrackRef = useRef<{
    lastX: number;
    lastDir: number;
    flips: number;
    windowStart: number;
  }>({ lastX: 0, lastDir: 0, flips: 0, windowStart: 0 });

  const triggerShake = useCallback(() => {
    const now = Date.now();
    if (now - lastShakeAtRef.current < 850) return;
    lastShakeAtRef.current = now;

    setIsShaking(true);
    document.documentElement.setAttribute("data-snow-shaking", "true");

    window.setTimeout(() => {
      setSnowLevel(0);
      setIsShaking(false);
      document.documentElement.removeAttribute("data-snow-shaking");
    }, 750);
  }, []);

  // Automatically shake snow off when switching workspace tabs or returning to browser tab
  useEffect(() => {
    if (!isChristmas) {
      prevPageRef.current = activePage;
      return;
    }
    if (prevPageRef.current !== activePage) {
      prevPageRef.current = activePage;
      if (snowLevel > 0.05) {
        triggerShake();
      }
    }
  }, [activePage, isChristmas, snowLevel, triggerShake]);

  useEffect(() => {
    if (!isChristmas) return;
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible" && snowLevel > 0.05) {
        triggerShake();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [isChristmas, snowLevel, triggerShake]);

  const triggerEasterEgg = useCallback((src: string, slot: string) => {
    const key = getDecoEggKey(src);
    const pool = EASTER_EGG_MESSAGES[key] ?? [
      "You found a hidden study surprise!",
    ];
    const text = pool[Math.floor(Math.random() * pool.length)];

    setPoppedSlot(slot);
    setEggBubble({ key: `${slot}-${Date.now()}`, text });

    window.setTimeout(() => {
      setPoppedSlot((prev) => (prev === slot ? null : prev));
    }, 620);

    if (eggTimerRef.current !== null) {
      window.clearTimeout(eggTimerRef.current);
    }
    eggTimerRef.current = window.setTimeout(() => {
      setEggBubble(null);
    }, 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (eggTimerRef.current !== null) {
        window.clearTimeout(eggTimerRef.current);
      }
    };
  }, []);

  // Sync snow CSS variables to <html> during Christmas
  useEffect(() => {
    const root = document.documentElement;
    if (!isChristmas) {
      root.removeAttribute("data-christmas-snow");
      root.removeAttribute("data-snow-shaking");
      root.style.removeProperty("--snow-height");
      root.style.removeProperty("--snow-opacity");
      return;
    }

    root.setAttribute("data-christmas-snow", "true");
    root.style.setProperty("--snow-height", `${(snowLevel * 6.5).toFixed(1)}px`);
    root.style.setProperty("--snow-opacity", `${(snowLevel * 0.92).toFixed(2)}`);
  }, [isChristmas, snowLevel]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      const root = document.documentElement;
      root.removeAttribute("data-christmas-snow");
      root.removeAttribute("data-snow-shaking");
      root.style.removeProperty("--snow-height");
      root.style.removeProperty("--snow-opacity");
    };
  }, []);

  // Gradually accumulate snow over time during Christmas
  useEffect(() => {
    if (!isChristmas) return;
    const interval = window.setInterval(() => {
      setSnowLevel((prev) => (prev >= 1 ? 1 : Math.min(1, prev + 0.12)));
    }, 2500);
    return () => window.clearInterval(interval);
  }, [isChristmas]);

  // Detect rapid mouse wiggle or mobile device shake to shake off snow
  useEffect(() => {
    if (!isChristmas || snowLevel < 0.15) return;

    const onMouseMove = (e: MouseEvent) => {
      const t = mouseTrackRef.current;
      const dx = e.clientX - t.lastX;
      t.lastX = e.clientX;
      if (Math.abs(dx) < 14) return;
      const dir = dx > 0 ? 1 : -1;
      const now = performance.now();
      if (now - t.windowStart > 500) {
        t.windowStart = now;
        t.flips = 0;
        t.lastDir = dir;
        return;
      }
      if (dir !== t.lastDir) {
        t.flips += 1;
        t.lastDir = dir;
        if (t.flips >= 3) {
          t.flips = 0;
          triggerShake();
        }
      }
    };

    const onDeviceMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const total =
        Math.abs(acc.x ?? 0) + Math.abs(acc.y ?? 0) + Math.abs(acc.z ?? 0);
      if (total > 28) {
        triggerShake();
      }
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("devicemotion", onDeviceMotion);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("devicemotion", onDeviceMotion);
    };
  }, [isChristmas, snowLevel, triggerShake]);

  if (!activeEvent) return null;

  const eventMeta = SEASONAL_EVENTS[activeEvent];
  const primaryDeco = eventMeta.decorations.find(
    (d) => d.slot === "bottom-right"
  );
  const innerDeco = eventMeta.decorations.find(
    (d) => d.slot === "bottom-right-inner"
  );

  return (
    <>
      {/* Particle Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 overflow-hidden motion-reduce:hidden"
      >
        {/* Subtle top ambient tint */}
        <div
          className="absolute inset-x-0 top-0 h-40"
          style={{
            background: isChristmas
              ? "linear-gradient(to bottom, rgba(186, 230, 253, 0.055), transparent)"
              : isDashain
                ? "linear-gradient(to bottom, rgba(245, 158, 11, 0.06), transparent)"
                : "linear-gradient(to bottom, rgba(139, 92, 246, 0.06), transparent)",
          }}
        />

        {PARTICLES.map((p, idx) => {
          const bgColor = isChristmas
            ? "rgba(241, 245, 249, 0.9)"
            : isDashain
              ? idx % 2 === 0
                ? "rgba(251, 191, 36, 0.85)"
                : "rgba(248, 113, 113, 0.75)"
              : idx % 2 === 0
                ? "rgba(251, 146, 60, 0.8)"
                : "rgba(167, 139, 250, 0.75)";

          return (
            <span
              key={idx}
              style={{
                left: p.left,
                width: `${p.size}px`,
                height: `${p.size}px`,
                opacity: p.opacity,
                backgroundColor: bgColor,
                animation: `${
                  isHalloween || isDashain ? "seasonal-rise" : "seasonal-fall"
                } ${p.duration} linear ${p.delay} infinite`,
              }}
              className="absolute rounded-full will-change-transform"
            />
          );
        })}
      </div>

      {/* Growing Bottom Snowdrift / Mountain Bank (Christmas only) */}
      {isChristmas && (
        <div
          aria-hidden="true"
          style={{
            transform: isShaking
              ? "translate3d(0, 100%, 0) scaleY(0.6)"
              : `translate3d(0, ${Math.round((1 - snowLevel) * 100)}%, 0) scaleY(1)`,
            opacity: isShaking ? 0 : Math.min(0.95, snowLevel * 1.15),
          }}
          className="pointer-events-none fixed inset-x-0 bottom-0 z-10 h-14 origin-bottom transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-20 lg:h-24"
        >
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            {/* Back snow mountain layer */}
            <path
              d="M0,78 C180,22 320,96 520,52 C700,12 860,88 1060,44 C1220,10 1340,68 1440,38 L1440,120 L0,120 Z"
              fill="rgba(226, 232, 240, 0.42)"
            />
            {/* Front fluffy snowdrift layer */}
            <path
              d="M0,92 C140,48 280,106 460,72 C640,38 780,104 980,68 C1160,34 1300,92 1440,64 L1440,120 L0,120 Z"
              fill="rgba(248, 250, 252, 0.86)"
            />
          </svg>
        </div>
      )}

      {/* U-shaped falling snow cascade burst when shaken */}
      {isChristmas && isShaking && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-25 overflow-hidden"
        >
          {PARTICLES.slice(0, 12).map((p, idx) => (
            <span
              key={`shake-${idx}`}
              style={{
                left: p.left,
                top: `${12 + (idx % 3) * 14}%`,
                width: `${p.size + 2}px`,
                height: `${p.size + 2}px`,
                animation: `snow-drop-u 0.72s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 25}ms forwards`,
              }}
              className="absolute rounded-full bg-white/90 shadow-[0_0_6px_rgba(255,255,255,0.5)]"
            />
          ))}
        </div>
      )}

      {/* Corner Decorations (bottom-right, with hidden click Easter egg) */}
      {(primaryDeco || innerDeco) && (
        <div className="pointer-events-none fixed right-2 bottom-16 z-20 flex flex-col items-end gap-1.5 select-none sm:right-4 sm:bottom-0">
          {/* Hidden Easter Egg Bubble */}
          {eggBubble && (
            <div
              key={eggBubble.key}
              className="animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-2 relative mr-1 max-w-[220px] border-2 border-white/25 bg-[#111114]/95 px-3 py-2 font-mono text-[11px] leading-relaxed text-zinc-100 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.75)] backdrop-blur-md duration-200 sm:max-w-[250px] sm:text-xs"
            >
              <p className="text-white/95">{eggBubble.text}</p>
              <span
                aria-hidden="true"
                className="absolute -bottom-2 right-6 h-2 w-2 border-r-2 border-b-2 border-white/25 bg-[#111114]"
              />
            </div>
          )}

          <div className="flex items-end gap-1 sm:gap-2">
            {innerDeco && (
              <button
                type="button"
                onClick={() => triggerEasterEgg(innerDeco.src, "inner")}
                aria-label={innerDeco.alt}
                className={cn(
                  "pointer-events-auto cursor-default border-0 bg-transparent p-0 focus:outline-none",
                  poppedSlot === "inner" && "animate-deco-pop"
                )}
              >
                <img
                  src={innerDeco.src}
                  alt={innerDeco.alt}
                  style={{ imageRendering: "pixelated" }}
                  className="hidden h-16 w-auto object-contain opacity-90 drop-shadow-[0_10px_20px_rgba(0,0,0,0.45)] transition-transform duration-300 hover:scale-105 sm:block sm:h-20 lg:h-24"
                />
              </button>
            )}
            {primaryDeco && (
              <button
                type="button"
                onClick={() => triggerEasterEgg(primaryDeco.src, "primary")}
                aria-label={primaryDeco.alt}
                className={cn(
                  "pointer-events-auto cursor-default border-0 bg-transparent p-0 focus:outline-none",
                  poppedSlot === "primary" && "animate-deco-pop"
                )}
              >
                <img
                  src={primaryDeco.src}
                  alt={primaryDeco.alt}
                  style={{ imageRendering: "pixelated" }}
                  className="h-16 w-auto object-contain opacity-95 drop-shadow-[0_12px_24px_rgba(0,0,0,0.5)] transition-transform duration-300 hover:scale-105 sm:h-28 lg:h-36"
                />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Subtle Shake-to-Clear Snow Pill (appears when snow accumulates) */}
      {isChristmas && snowLevel >= 0.24 && (
        <button
          type="button"
          onClick={triggerShake}
          title="Shake snow off (or wiggle mouse / shake phone)"
          className={cn(
            "animate-in fade-in-0 slide-in-from-top-2 fixed top-14 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/15 bg-zinc-950/85 px-3 py-1 font-mono text-[10px] text-white/85 shadow-lg backdrop-blur-md transition-all duration-200 hover:bg-zinc-900 hover:text-white sm:top-16 sm:text-[11px]",
            isShaking && "scale-95 opacity-60"
          )}
        >
          <Snowflake className="size-3 text-sky-300" />
          <span>Shake snow</span>
        </button>
      )}
    </>
  );
}
