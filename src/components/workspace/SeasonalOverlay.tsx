import { getActiveSeasonalEvent } from "@/lib/seasonalEvents";

interface SeasonalOverlayProps {
  enabled: boolean;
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
 * Lightweight, GPU-accelerated pure-CSS seasonal atmosphere overlay.
 * Renders nothing when events are disabled or outside event windows.
 */
export function SeasonalOverlay({ enabled }: SeasonalOverlayProps) {
  if (!enabled) return null;

  const activeEvent = getActiveSeasonalEvent();
  if (!activeEvent) return null;

  const isChristmas = activeEvent === "christmas";
  const isHalloween = activeEvent === "halloween";
  const isDashain = activeEvent === "dashain";

  return (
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
  );
}
