import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  ACHIEVEMENT_GIVERS,
  type AchievementDefinition,
} from "@/lib/achievements";
import { playTickSound } from "@/lib/sound";
import { cn } from "@/lib/utils";

interface AchievementChestOverlayProps {
  pendingAchievement: AchievementDefinition | null;
  playSound: boolean;
  onRedeem: (achievementId: string, addToCard: boolean) => void;
}

type ChestStage = "sitting" | "centered" | "shaking" | "revealed";

function PixelChestSvg({
  open = false,
  className,
}: {
  open?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Shadow */}
      <ellipse cx="32" cy="57" rx="22" ry="4" fill="rgba(0,0,0,0.45)" />

      {/* Chest Base */}
      <rect x="10" y="28" width="44" height="26" rx="2" fill="#78350f" />
      <rect x="12" y="30" width="40" height="22" fill="#92400e" />
      {/* Wood planks */}
      <rect x="12" y="37" width="40" height="2" fill="#78350f" />
      <rect x="12" y="45" width="40" height="2" fill="#78350f" />

      {/* Gold side straps */}
      <rect x="10" y="28" width="5" height="26" fill="#f59e0b" />
      <rect x="49" y="28" width="5" height="26" fill="#f59e0b" />
      <rect x="10" y="50" width="44" height="4" fill="#d97706" />

      {open ? (
        <>
          {/* Open dark interior glow */}
          <rect x="14" y="24" width="36" height="8" fill="#fef08a" opacity="0.85" />
          {/* Tilted open lid */}
          <rect x="10" y="8" width="44" height="16" rx="2" fill="#92400e" />
          <rect x="12" y="10" width="40" height="12" fill="#b45309" />
          <rect x="10" y="8" width="5" height="16" fill="#f59e0b" />
          <rect x="49" y="8" width="5" height="16" fill="#f59e0b" />
          <rect x="10" y="8" width="44" height="3" fill="#fbbf24" />
        </>
      ) : (
        <>
          {/* Closed Lid */}
          <rect x="10" y="16" width="44" height="14" rx="2" fill="#92400e" />
          <rect x="12" y="18" width="40" height="10" fill="#b45309" />
          <rect x="10" y="16" width="44" height="3" fill="#fbbf24" />
          <rect x="10" y="16" width="5" height="14" fill="#f59e0b" />
          <rect x="49" y="16" width="5" height="14" fill="#f59e0b" />
          {/* Gold center trim & lock */}
          <rect x="10" y="27" width="44" height="3" fill="#fbbf24" />
          <rect x="27" y="24" width="10" height="10" rx="1" fill="#fbbf24" />
          <rect x="30" y="27" width="4" height="5" fill="#451a03" />
        </>
      )}
    </svg>
  );
}

export function AchievementChestOverlay({
  pendingAchievement,
  playSound,
  onRedeem,
}: AchievementChestOverlayProps) {
  const [stage, setStage] = useState<ChestStage>("sitting");

  // Reset stage whenever a new achievement becomes active
  useEffect(() => {
    setStage("sitting");
  }, [pendingAchievement?.id]);

  if (!pendingAchievement) return null;

  const giverMeta = ACHIEVEMENT_GIVERS[pendingAchievement.giver];
  const promptText =
    pendingAchievement.giver === "developer"
      ? "Hey, you have unlocked an achievement! Want to see what it is? Take this."
      : giverMeta.promptLines[0];

  const handleOpenSmallChest = () => {
    playTickSound(playSound);
    setStage("centered");
  };

  const handleOpenBigChest = () => {
    if (stage !== "centered") return;
    playTickSound(playSound);
    setStage("shaking");
    window.setTimeout(() => {
      setStage("revealed");
    }, 750);
  };

  if (stage === "sitting") {
    return (
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-14 left-2 z-30 flex items-end gap-2 select-none sm:bottom-0 sm:left-5 sm:gap-3 lg:left-16"
      >
        {/* Giver character sitting patiently */}
        <div className="shrink-0 animate-in fade-in-0 slide-in-from-bottom-6 duration-500">
          <img
            src={giverMeta.characterSrc}
            alt={giverMeta.name}
            style={{ imageRendering: "pixelated" }}
            className="h-28 w-auto object-contain drop-shadow-[0_14px_26px_rgba(0,0,0,0.55)] sm:h-44 lg:h-52"
          />
        </div>

        {/* Lively small chest + speech bubble */}
        <div className="flex flex-col items-start gap-2 pb-2 sm:pb-5">
          <div className="relative max-w-[calc(100vw-9.5rem)] border-2 border-amber-400/50 bg-[#111114]/95 px-3 py-2 font-mono text-[11px] leading-relaxed text-zinc-100 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] backdrop-blur-md sm:max-w-[270px] sm:px-3.5 sm:py-2.5 sm:text-xs">
            <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-amber-400">
              {giverMeta.name}
            </span>
            <p className="text-white/95">{promptText}</p>
            <span
              aria-hidden="true"
              className="absolute -bottom-2 left-4 h-2 w-2 border-r-2 border-b-2 border-amber-400/50 bg-[#111114]"
            />
          </div>

          <button
            type="button"
            onClick={handleOpenSmallChest}
            aria-label="Open unlocked achievement chest"
            title="Click to open your achievement chest!"
            className="pointer-events-auto group relative flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-2.5 py-1.5 backdrop-blur-md transition-transform duration-200 hover:scale-105 active:scale-95"
          >
            <PixelChestSvg className="animate-chest-bob size-11 drop-shadow-[0_4px_12px_rgba(245,158,11,0.45)] sm:size-13" />
            <span className="pr-1 font-mono text-[11px] font-semibold text-amber-300">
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
      className="fixed inset-0 z-70 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md animate-in fade-in-0 duration-300"
    >
      <div className="flex w-full max-w-md flex-col items-center gap-5 rounded-3xl border border-amber-500/30 bg-[#121216]/95 p-6 text-center shadow-[0_30px_90px_rgba(0,0,0,0.85)] sm:p-8">
        {stage !== "revealed" ? (
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-amber-300">
              <Sparkles className="size-3.5" />
              You Unlocked an Achievement!
            </span>

            <button
              type="button"
              onClick={handleOpenBigChest}
              aria-label="Shake and open chest"
              className="group relative flex items-center justify-center rounded-3xl p-4 focus:outline-none"
            >
              <div className="pointer-events-none absolute inset-0 rounded-full bg-amber-400/15 blur-2xl transition-opacity group-hover:opacity-100" />
              <PixelChestSvg
                className={cn(
                  "relative size-36 transition-transform duration-300 sm:size-44",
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
          <div className="animate-in zoom-in-95 fade-in-0 flex w-full flex-col items-center gap-4 duration-300">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-amber-300">
              <Sparkles className="size-3.5" />
              Achievement Unlocked
            </span>

            {/* Achievement Icon + Open Chest */}
            <div className="relative flex flex-col items-center">
              <div className="pointer-events-none absolute top-0 size-32 rounded-full bg-amber-400/20 blur-2xl" />
              <img
                src={pendingAchievement.iconSrc}
                alt={pendingAchievement.title}
                style={{ imageRendering: "pixelated" }}
                className="relative z-10 size-28 object-contain drop-shadow-[0_12px_28px_rgba(251,191,36,0.4)] sm:size-32"
              />
              <PixelChestSvg open className="-mt-5 size-20 opacity-85" />
            </div>

            <div className="flex flex-col gap-1">
              <h3 className="font-heading text-3xl font-normal text-white">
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
                  playTickSound(playSound);
                  onRedeem(pendingAchievement.id, false);
                }}
                className="flex-1"
              >
                Claim
              </Button>
              <Button
                type="button"
                onClick={() => {
                  playTickSound(playSound);
                  onRedeem(pendingAchievement.id, true);
                }}
                className="flex-1 font-semibold"
              >
                Add to Profile Card
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
