import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  ACHIEVEMENT_GIVERS,
  type AchievementDefinition,
  type AchievementRarity,
  RARITY_META,
} from "@/lib/achievements";
import {
  playChestOpenFanfare,
  playChestSelectSound,
  playChestShakeSound,
  playTypeClickSound,
  playVoidCrackSound,
  playVoidRumbleSound,
} from "@/lib/sound";
import { cn } from "@/lib/utils";

interface AchievementChestOverlayProps {
  pendingAchievement: AchievementDefinition | null;
  playSound: boolean;
  onRedeem: (
    achievementId: string,
    addToCard: boolean,
    openShareAfter?: boolean
  ) => void;
}

type ChestStage =
  | "sitting"
  | "centered"
  | "void-tremor"
  | "void-chest"
  | "void-crack"
  | "shaking"
  | "revealed";

interface ChestPalette {
  bodyDark: string;
  bodyMid: string;
  lid: string;
  trim: string;
  trimLight: string;
  lockKeyhole: string;
  glowHex: string;
}

const CHEST_PALETTES: Record<AchievementRarity, ChestPalette> = {
  // Basic: True rustic wooden chest (no gold!)
  basic: {
    bodyDark: "#4a2511",
    bodyMid: "#6b381a",
    lid: "#854823",
    trim: "#3b1d0c",
    trimLight: "#a1623b",
    lockKeyhole: "#1f0e05",
    glowHex: "rgba(161, 98, 59, 0.35)",
  },
  // Normal: Iron chest
  normal: {
    bodyDark: "#334155",
    bodyMid: "#475569",
    lid: "#64748b",
    trim: "#94a3b8",
    trimLight: "#e2e8f0",
    lockKeyhole: "#0f172a",
    glowHex: "rgba(148, 163, 184, 0.45)",
  },
  // Rare: Diamond chest
  rare: {
    bodyDark: "#0e7490",
    bodyMid: "#0891b2",
    lid: "#06b6d4",
    trim: "#22d3ee",
    trimLight: "#a5f3fc",
    lockKeyhole: "#083344",
    glowHex: "rgba(34, 211, 238, 0.5)",
  },
  // Very Rare: Golden chest
  very_rare: {
    bodyDark: "#b45309",
    bodyMid: "#d97706",
    lid: "#f59e0b",
    trim: "#facc15",
    trimLight: "#fef08a",
    lockKeyhole: "#451a03",
    glowHex: "rgba(250, 204, 21, 0.55)",
  },
  // Extreme: Red chest
  extreme: {
    bodyDark: "#7f1d1d",
    bodyMid: "#991b1b",
    lid: "#dc2626",
    trim: "#f87171",
    trimLight: "#fecaca",
    lockKeyhole: "#450a0a",
    glowHex: "rgba(239, 68, 68, 0.55)",
  },
  // Unobtainable: Purple void chest
  unobtainable: {
    bodyDark: "#4c1d95",
    bodyMid: "#5b21b6",
    lid: "#7c3aed",
    trim: "#a855f7",
    trimLight: "#e9d5ff",
    lockKeyhole: "#2e1065",
    glowHex: "rgba(168, 85, 247, 0.6)",
  },
};

const TIER_HINT_LINES: Record<AchievementRarity, string> = {
  basic:
    "Hey! You just sparked something new. Want to peek inside this humble wooden chest?",
  normal:
    "Steady rhythm! An iron chest just arrived for your consistency—care to open it?",
  rare:
    "Whoa, something shimmering just surfaced! A diamond chest awaits you—take a look!",
  very_rare:
    "Incredible focus... a gleaming golden chest just appeared for a rare feat!",
  extreme:
    "The ground is shaking! A crimson chest of extreme discipline has been forged for you!",
  unobtainable:
    "You decide to open this chest? If you are not capable of this, you are going to die.",
};

function PixelChestSvg({
  rarity,
  open = false,
  className,
}: {
  rarity: AchievementRarity;
  open?: boolean;
  className?: string;
}) {
  const pal = CHEST_PALETTES[rarity];

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <ellipse cx="32" cy="57" rx="22" ry="4" fill="rgba(0,0,0,0.45)" />
      <rect x="10" y="28" width="44" height="26" rx="2" fill={pal.bodyDark} />
      <rect x="12" y="30" width="40" height="22" fill={pal.bodyMid} />
      <rect x="12" y="37" width="40" height="2" fill={pal.bodyDark} />
      <rect x="12" y="45" width="40" height="2" fill={pal.bodyDark} />
      <rect x="10" y="28" width="5" height="26" fill={pal.trim} />
      <rect x="49" y="28" width="5" height="26" fill={pal.trim} />
      <rect x="10" y="50" width="44" height="4" fill={pal.trim} />

      {open ? (
        <>
          <rect x="14" y="24" width="36" height="8" fill={pal.trimLight} opacity="0.9" />
          <rect x="10" y="8" width="44" height="16" rx="2" fill={pal.bodyMid} />
          <rect x="12" y="10" width="40" height="12" fill={pal.lid} />
          <rect x="10" y="8" width="5" height="16" fill={pal.trim} />
          <rect x="49" y="8" width="5" height="16" fill={pal.trim} />
          <rect x="10" y="8" width="44" height="3" fill={pal.trimLight} />
        </>
      ) : (
        <>
          <rect x="10" y="16" width="44" height="14" rx="2" fill={pal.bodyMid} />
          <rect x="12" y="18" width="40" height="10" fill={pal.lid} />
          <rect x="10" y="16" width="44" height="3" fill={pal.trimLight} />
          <rect x="10" y="16" width="5" height="14" fill={pal.trim} />
          <rect x="49" y="16" width="5" height="14" fill={pal.trim} />
          <rect x="10" y="27" width="44" height="3" fill={pal.trimLight} />
          <rect x="27" y="24" width="10" height="10" rx="1" fill={pal.trimLight} />
          <rect x="30" y="27" width="4" height="5" fill={pal.lockKeyhole} />
        </>
      )}
    </svg>
  );
}

/** Side-edge glowing purple void cracks for the Unobtainable chest event */
function VoidScreenCracks() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-75 overflow-hidden animate-crack-spread"
    >
      {/* Left side cracks */}
      <svg
        viewBox="0 0 240 800"
        preserveAspectRatio="none"
        className="absolute top-0 left-0 h-full w-24 sm:w-44"
      >
        <path
          d="M0,90 L58,135 L30,190 L95,250 L48,320 L118,390 L64,470 L108,540 L38,630 L0,680"
          fill="none"
          stroke="#c084fc"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ filter: "drop-shadow(0 0 12px #a855f7)" }}
        />
        <path
          d="M58,135 L112,118 M95,250 L155,232 M118,390 L184,412 M64,470 L132,495"
          fill="none"
          stroke="#e9d5ff"
          strokeWidth="2.5"
          strokeLinecap="round"
          style={{ filter: "drop-shadow(0 0 8px #c084fc)" }}
        />
      </svg>

      {/* Right side cracks */}
      <svg
        viewBox="0 0 240 800"
        preserveAspectRatio="none"
        className="absolute top-0 right-0 h-full w-24 sm:w-44"
      >
        <path
          d="M240,120 L175,175 L206,230 L138,295 L186,365 L115,435 L168,510 L125,585 L198,660 L240,715"
          fill="none"
          stroke="#c084fc"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ filter: "drop-shadow(0 0 12px #a855f7)" }}
        />
        <path
          d="M175,175 L118,155 M138,295 L78,278 M115,435 L52,456 M168,510 L98,535"
          fill="none"
          stroke="#e9d5ff"
          strokeWidth="2.5"
          strokeLinecap="round"
          style={{ filter: "drop-shadow(0 0 8px #c084fc)" }}
        />
      </svg>
    </div>
  );
}

export function AchievementChestOverlay({
  pendingAchievement,
  playSound,
  onRedeem,
}: AchievementChestOverlayProps) {
  const isUnobtainable = pendingAchievement?.rarity === "unobtainable";

  const [stage, setStage] = useState<ChestStage>(
    isUnobtainable ? "void-tremor" : "sitting"
  );
  const [enterPhase, setEnterPhase] = useState<
    "hidden" | "character" | "bubble" | "chest"
  >("hidden");
  const [typedCount, setTypedCount] = useState(0);
  const [voidWarningTyped, setVoidWarningTyped] = useState(0);

  const fullHintText = pendingAchievement
    ? TIER_HINT_LINES[pendingAchievement.rarity]
    : "";

  // Handle normal character entrance OR Unobtainable void tremor sequence
  useEffect(() => {
    setEnterPhase("hidden");
    setTypedCount(0);
    setVoidWarningTyped(0);

    if (!pendingAchievement) return;

    if (pendingAchievement.rarity === "unobtainable") {
      setStage("void-tremor");
      playVoidRumbleSound(playSound);
      const t = window.setTimeout(() => {
        setStage("void-chest");
      }, 1500);
      return () => window.clearTimeout(t);
    }

    setStage("sitting");
    let cancelled = false;
    const giverSrc = ACHIEVEMENT_GIVERS[pendingAchievement.giver].characterSrc;
    const img = new Image();
    img.src = giverSrc;
    const ready =
      typeof img.decode === "function"
        ? img.decode().catch(() => {})
        : new Promise<void>((res) => {
            img.onload = () => res();
            img.onerror = () => res();
          });

    const timers: number[] = [];
    let typeInterval: number | null = null;

    ready.then(() => {
      if (cancelled) return;
      timers.push(
        window.setTimeout(() => {
          if (!cancelled) setEnterPhase("character");
        }, 40),
        window.setTimeout(() => {
          if (!cancelled) setEnterPhase("bubble");

          let idx = 0;
          let tickStep = 0;
          typeInterval = window.setInterval(() => {
            if (cancelled) return;
            idx += 2;
            tickStep += 1;
            if (tickStep % 2 === 1) {
              playTypeClickSound(playSound);
            }
            if (idx >= fullHintText.length) {
              setTypedCount(fullHintText.length);
              if (typeInterval !== null) window.clearInterval(typeInterval);
              timers.push(
                window.setTimeout(() => {
                  if (!cancelled) setEnterPhase("chest");
                }, 180)
              );
            } else {
              setTypedCount(idx);
            }
          }, 26);
        }, 380)
      );
    });

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
      if (typeInterval !== null) window.clearInterval(typeInterval);
    };
  }, [
    pendingAchievement?.id,
    pendingAchievement?.giver,
    pendingAchievement?.rarity,
    fullHintText,
    playSound,
  ]);

  // Typewriter for the "Unknown" warning when void-crack triggers
  useEffect(() => {
    if (stage !== "void-crack") return;
    setVoidWarningTyped(0);
    let idx = 0;
    let step = 0;
    const interval = window.setInterval(() => {
      idx += 2;
      step += 1;
      if (step % 2 === 1) playTypeClickSound(playSound);
      if (idx >= fullHintText.length) {
        setVoidWarningTyped(fullHintText.length);
        window.clearInterval(interval);
      } else {
        setVoidWarningTyped(idx);
      }
    }, 28);
    return () => window.clearInterval(interval);
  }, [stage, fullHintText, playSound]);

  if (!pendingAchievement) return null;

  const giverMeta = ACHIEVEMENT_GIVERS[pendingAchievement.giver];
  const rarityMeta = RARITY_META[pendingAchievement.rarity];
  const chestPalette = CHEST_PALETTES[pendingAchievement.rarity];

  const showCharacter = enterPhase !== "hidden";
  const showBubble = enterPhase === "bubble" || enterPhase === "chest";
  const showChest = enterPhase === "chest";
  const visibleHintText = fullHintText.slice(0, typedCount);

  const isHighTier =
    pendingAchievement.rarity === "rare" ||
    pendingAchievement.rarity === "very_rare" ||
    pendingAchievement.rarity === "extreme" ||
    pendingAchievement.rarity === "unobtainable";

  const handleOpenSmallChest = () => {
    playChestSelectSound(playSound);
    setStage("centered");
  };

  const handleTapVoidChest = () => {
    playVoidCrackSound(playSound);
    setStage("void-crack");
  };

  const handleOpenBigChest = () => {
    if (stage !== "centered" && stage !== "void-crack") return;
    playChestShakeSound(playSound);
    setStage("shaking");
    window.setTimeout(() => {
      playChestOpenFanfare(playSound, isHighTier);
      setStage("revealed");
    }, 750);
  };

  // --- UNOBTAINABLE VOID CHEST: Stage 1 (Ground is shaking) ---
  if (stage === "void-tremor") {
    return (
      <div
        role="status"
        aria-live="assertive"
        className="animate-void-tremor pointer-events-none fixed inset-0 z-70 flex flex-col items-center justify-end bg-purple-950/25 pb-16 backdrop-blur-[1px] sm:pb-24"
      >
        <div className="mb-8 rounded-2xl border-2 border-purple-400/60 bg-[#0d0816]/95 px-5 py-3 font-mono text-sm font-semibold tracking-wider text-purple-200 shadow-[0_0_40px_rgba(168,85,247,0.5)]">
          Ground is shaking...
        </div>
        <div className="animate-in slide-in-from-bottom-10 duration-1000">
          <PixelChestSvg
            rarity="unobtainable"
            className="size-24 opacity-90 drop-shadow-[0_0_24px_rgba(168,85,247,0.7)]"
          />
        </div>
      </div>
    );
  }

  // --- NORMAL / NON-UNOBTAINABLE SITTING CHARACTER ---
  if (stage === "sitting") {
    return (
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-16 left-2 z-30 flex max-w-[calc(100vw-1rem)] items-end gap-2 select-none sm:bottom-0 sm:left-5 sm:gap-3 lg:left-16"
      >
        <div
          className={cn(
            "shrink-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
            showCharacter
              ? "translate-y-0 opacity-100"
              : "translate-y-full opacity-0"
          )}
        >
          <img
            src={giverMeta.characterSrc}
            alt={giverMeta.name}
            style={{ imageRendering: "pixelated" }}
            className="h-24 w-auto object-contain drop-shadow-[0_14px_26px_rgba(0,0,0,0.55)] sm:h-40 lg:h-52"
          />
        </div>

        <div className="flex min-w-0 flex-col items-start gap-2 pb-1 sm:pb-5">
          <div
            className={cn(
              "relative max-w-[calc(100vw-8.5rem)] origin-bottom-left border-2 bg-[#111114]/95 px-3 py-2 font-mono text-[11px] leading-relaxed text-zinc-100 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-w-[285px] sm:px-3.5 sm:py-2.5 sm:text-xs",
              showBubble
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-3 scale-90 opacity-0"
            )}
            style={{ borderColor: chestPalette.trim }}
          >
            <div className="mb-0.5 flex flex-wrap items-center gap-1.5">
              <span
                className="text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: chestPalette.trimLight }}
              >
                {giverMeta.name}
              </span>
              <span
                className={cn(
                  "rounded px-1 py-0 text-[9px] font-medium uppercase",
                  rarityMeta.badgeClass
                )}
              >
                {rarityMeta.label}
              </span>
            </div>
            <p className="min-h-[2.5em] text-white/95">
              {visibleHintText}
              {showBubble && typedCount < fullHintText.length && (
                <span className="ml-0.5 inline-block h-3 w-1.5 animate-pulse bg-white/80 align-middle" />
              )}
            </p>
            <span
              aria-hidden="true"
              className="absolute -bottom-2 left-4 h-2 w-2 border-r-2 border-b-2 bg-[#111114]"
              style={{ borderColor: chestPalette.trim }}
            />
          </div>

          <button
            type="button"
            onClick={handleOpenSmallChest}
            aria-label="Open unlocked achievement chest"
            title="Click to open your achievement chest!"
            className={cn(
              "pointer-events-auto group relative flex items-center gap-2 rounded-xl border bg-black/55 px-2.5 py-1.5 backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 active:scale-95",
              showChest
                ? "translate-y-0 scale-100 opacity-100"
                : "pointer-events-none translate-y-4 scale-75 opacity-0"
            )}
            style={{ borderColor: chestPalette.trim }}
          >
            <PixelChestSvg
              rarity={pendingAchievement.rarity}
              className="animate-chest-bob size-10 sm:size-13"
            />
            <span
              className="pr-1 font-mono text-[11px] font-semibold"
              style={{ color: chestPalette.trimLight }}
            >
              Tap Chest!
            </span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Achievement Unlocked"
      className={cn(
        "fixed inset-0 z-70 flex items-center justify-center bg-black/80 p-3 backdrop-blur-md animate-in fade-in-0 duration-300 sm:p-4",
        stage === "void-crack" && "bg-[#090312]/90"
      )}
    >
      {/* Screen cracks appear when Unobtainable chest is tapped */}
      {(stage === "void-crack" ||
        (isUnobtainable && stage === "shaking")) && <VoidScreenCracks />}

      <div
        className="relative z-80 flex max-h-[92dvh] w-full max-w-md flex-col items-center gap-4 overflow-y-auto rounded-3xl border bg-[#121216]/95 p-5 text-center shadow-[0_30px_90px_rgba(0,0,0,0.85)] sm:gap-5 sm:p-8"
        style={{ borderColor: chestPalette.trim }}
      >
        {stage === "void-chest" ? (
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/45 bg-purple-500/15 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-purple-300">
              <Sparkles className="size-3.5" />
              Ground is Shaking...
            </span>

            <button
              type="button"
              onClick={handleTapVoidChest}
              aria-label="Tap the Void Chest"
              className="group relative flex flex-col items-center justify-center gap-3 rounded-3xl p-4 focus:outline-none"
            >
              <div
                className="pointer-events-none absolute inset-0 rounded-full blur-2xl"
                style={{ backgroundColor: chestPalette.glowHex }}
              />
              <PixelChestSvg
                rarity="unobtainable"
                className="animate-chest-bob relative size-36 transition-transform duration-300 group-hover:scale-105 sm:size-44"
              />
              <span className="relative rounded-full border border-purple-400/50 bg-purple-500/20 px-4 py-1.5 font-mono text-xs font-semibold text-purple-200 transition-colors group-hover:bg-purple-500/30">
                Tap Chest
              </span>
            </button>
          </>
        ) : stage === "void-crack" ? (
          <>
            <div className="flex items-center gap-2">
              <span className="rounded border border-purple-400/40 bg-purple-500/20 px-2.5 py-0.5 font-mono text-xs font-semibold uppercase tracking-widest text-purple-200">
                Unknown
              </span>
              <span className="rounded border border-zinc-600/50 bg-zinc-800/80 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                Unknown
              </span>
            </div>

            <div className="relative flex items-center justify-center py-2">
              <div
                className="pointer-events-none absolute inset-0 animate-pulse rounded-full blur-2xl"
                style={{ backgroundColor: chestPalette.glowHex }}
              />
              <PixelChestSvg
                rarity="unobtainable"
                className="animate-void-tremor relative size-32 sm:size-40"
              />
            </div>

            <div className="w-full rounded-xl border-2 border-purple-500/45 bg-[#0d0816] p-4 text-left font-mono text-xs leading-relaxed text-purple-100 sm:text-sm">
              <p className="min-h-[3.2em]">
                {fullHintText.slice(0, voidWarningTyped)}
                {voidWarningTyped < fullHintText.length && (
                  <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-purple-300 align-middle" />
                )}
              </p>
            </div>

            <Button
              type="button"
              onClick={handleOpenBigChest}
              className="w-full bg-purple-600 font-semibold text-white hover:bg-purple-500"
            >
              Open This Chest Anyway
            </Button>
          </>
        ) : stage !== "revealed" ? (
          <>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-widest",
                rarityMeta.badgeClass
              )}
            >
              <Sparkles className="size-3.5" />
              {rarityMeta.label} Achievement Unlocked!
            </span>

            <button
              type="button"
              onClick={handleOpenBigChest}
              aria-label="Shake and open chest"
              className="group relative flex items-center justify-center rounded-3xl p-4 focus:outline-none"
            >
              <div
                className="pointer-events-none absolute inset-0 rounded-full blur-2xl transition-opacity group-hover:opacity-100"
                style={{ backgroundColor: chestPalette.glowHex }}
              />
              <PixelChestSvg
                rarity={pendingAchievement.rarity}
                className={cn(
                  "relative size-32 transition-transform duration-300 sm:size-44",
                  stage === "shaking"
                    ? "animate-chest-shake"
                    : "animate-chest-bob group-hover:scale-105"
                )}
              />
            </button>

            <p className="font-mono text-xs text-white/75">
              {stage === "shaking"
                ? "Opening your reward..."
                : "Click the chest to open it!"}
            </p>
          </>
        ) : (
          <div className="flex w-full flex-col items-center gap-4">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-widest",
                rarityMeta.badgeClass
              )}
            >
              <Sparkles className="size-3.5" />
              {rarityMeta.label} Achievement
            </span>

            <div className="relative flex flex-col items-center pt-2">
              <div
                className="pointer-events-none absolute -top-2 size-36 animate-pulse rounded-full blur-2xl"
                style={{ backgroundColor: chestPalette.glowHex }}
              />
              <img
                src={pendingAchievement.iconSrc}
                alt={pendingAchievement.title}
                style={{
                  imageRendering: "pixelated",
                  transform: `scale(${pendingAchievement.iconScale ?? 1})`,
                }}
                className="animate-achievement-emerge relative z-10 size-28 object-contain drop-shadow-[0_14px_30px_rgba(0,0,0,0.65)] sm:size-32"
              />
              <PixelChestSvg
                rarity={pendingAchievement.rarity}
                open
                className="-mt-6 size-20 opacity-90"
              />
            </div>

            <div className="animate-in fade-in-0 slide-in-from-bottom-2 flex flex-col gap-1 duration-500">
              <h3 className="font-heading text-2xl font-normal text-white sm:text-3xl">
                {pendingAchievement.title}
              </h3>
              <p className="text-xs text-zinc-300 sm:text-sm">
                {pendingAchievement.description}
              </p>
            </div>

            <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs leading-relaxed text-zinc-400">
              You can add this achievement to your profile by clicking{" "}
              <strong className="text-white">Share</strong> and seeing your
              profile card.
            </p>

            <div className="flex w-full flex-col gap-2 pt-1 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  playTickSoundPlaceholder(playSound);
                  onRedeem(pendingAchievement.id, false, false);
                }}
                className="flex-1"
              >
                Claim
              </Button>
              <Button
                type="button"
                onClick={() => {
                  playTickSoundPlaceholder(playSound);
                  onRedeem(pendingAchievement.id, true, true);
                }}
                className="flex-1 font-semibold"
              >
                Open Share Card
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function playTickSoundPlaceholder(playSound: boolean) {
  playChestSelectSound(playSound);
}
