import { useState } from "react";
import { ArrowRight, RotateCcw, Sparkles, Trophy } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AchievementChestOverlay } from "@/components/workspace/AchievementChestOverlay";
import {
  ACHIEVEMENT_GIVERS,
  ACHIEVEMENTS_CATALOG,
  type AchievementDefinition,
  RARITY_META,
} from "@/lib/achievements";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/types/app";

interface DevAchievementsPageProps {
  profile: UserProfile;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onOpenWorkspaceDashboard: () => void;
  onOpenShareEdit: () => void;
}

export function DevAchievementsPage({
  profile,
  onUpdateProfile,
  onOpenWorkspaceDashboard,
  onOpenShareEdit,
}: DevAchievementsPageProps) {
  const [previewAchievement, setPreviewAchievement] =
    useState<AchievementDefinition | null>(null);

  const redeemed = profile.redeemedAchievements ?? [];
  const equipped = profile.equippedAchievements ?? [];
  const manualUnlocked = profile.manualUnlockedAchievements ?? [];

  const handleTriggerInDashboard = (ach: AchievementDefinition) => {
    const nextManual = manualUnlocked.includes(ach.id)
      ? manualUnlocked
      : [...manualUnlocked, ach.id];
    const nextRedeemed = redeemed.filter((id) => id !== ach.id);
    onUpdateProfile({
      manualUnlockedAchievements: nextManual,
      redeemedAchievements: nextRedeemed,
    });
    onOpenWorkspaceDashboard();
  };

  const handleTriggerHere = (ach: AchievementDefinition) => {
    const nextManual = manualUnlocked.includes(ach.id)
      ? manualUnlocked
      : [...manualUnlocked, ach.id];
    const nextRedeemed = redeemed.filter((id) => id !== ach.id);
    onUpdateProfile({
      manualUnlockedAchievements: nextManual,
      redeemedAchievements: nextRedeemed,
    });
    setPreviewAchievement(ach);
  };

  const handleToggleEquip = (achId: string) => {
    const nextRedeemed = redeemed.includes(achId)
      ? redeemed
      : [...redeemed, achId];
    const nextManual = manualUnlocked.includes(achId)
      ? manualUnlocked
      : [...manualUnlocked, achId];
    const nextEquipped = equipped.includes(achId)
      ? equipped.filter((id) => id !== achId)
      : [...equipped, achId].slice(0, 6);

    onUpdateProfile({
      manualUnlockedAchievements: nextManual,
      redeemedAchievements: nextRedeemed,
      equippedAchievements: nextEquipped,
    });
  };

  const handleResetAll = () => {
    setPreviewAchievement(null);
    onUpdateProfile({
      manualUnlockedAchievements: [],
      redeemedAchievements: [],
      equippedAchievements: [],
    });
  };

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-8 text-zinc-100 sm:px-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-zinc-900/70 p-5">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
              <Trophy className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-heading text-2xl font-normal">
                  Achievement Tester
                </h1>
                <Badge
                  variant="outline"
                  className="border-amber-500/40 font-mono text-[10px] text-amber-300"
                >
                  /ac · DEV
                </Badge>
              </div>
              <p className="text-xs text-zinc-400">
                Trigger any achievement chest here or send it to the workspace,
                inspect rarities, or equip icons to your Share Card.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleResetAll}
              className="gap-1.5 text-xs"
            >
              <RotateCcw className="size-3.5" />
              Reset All Achievements
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={onOpenWorkspaceDashboard}
              className="gap-1.5 text-xs"
            >
              Go to Workspace
              <ArrowRight className="size-3.5" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ACHIEVEMENTS_CATALOG.map((ach) => {
            const rarityMeta = RARITY_META[ach.rarity];
            const giverMeta = ACHIEVEMENT_GIVERS[ach.giver];
            const isRedeemed = redeemed.includes(ach.id);
            const isEquipped = equipped.includes(ach.id);

            return (
              <div
                key={ach.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-zinc-900/50 p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="flex size-16 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-zinc-950/80 p-2">
                    <img
                      src={ach.iconSrc}
                      alt={ach.title}
                      style={{ imageRendering: "pixelated" }}
                      className="size-12 object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 font-mono text-[9px] font-medium uppercase",
                          rarityMeta.badgeClass
                        )}
                      >
                        {rarityMeta.label}
                      </span>
                      <span className="font-mono text-[10px] text-zinc-400">
                        {giverMeta.name}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate text-sm font-semibold text-white">
                      {ach.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {ach.description}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleTriggerHere(ach)}
                    className="flex-1 gap-1 text-xs"
                  >
                    <Sparkles className="size-3" />
                    Test Chest
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleTriggerInDashboard(ach)}
                    className="text-xs"
                  >
                    In Dashboard
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={isEquipped ? "secondary" : "ghost"}
                    onClick={() => handleToggleEquip(ach.id)}
                    className="text-xs"
                  >
                    {isEquipped
                      ? "Equipped"
                      : isRedeemed
                        ? "Equip"
                        : "Unlock & Equip"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <AchievementChestOverlay
        pendingAchievement={previewAchievement}
        playSound={profile.playSound}
        onRedeem={(achievementId, addToCard, openShareAfter) => {
          const nextRedeemed = redeemed.includes(achievementId)
            ? redeemed
            : [...redeemed, achievementId];
          const nextEquipped =
            addToCard && !equipped.includes(achievementId)
              ? [...equipped, achievementId].slice(0, 6)
              : equipped;
          onUpdateProfile({
            redeemedAchievements: nextRedeemed,
            equippedAchievements: nextEquipped,
          });
          setPreviewAchievement(null);
          if (openShareAfter) {
            onOpenWorkspaceDashboard();
            window.setTimeout(() => onOpenShareEdit(), 80);
          }
        }}
      />
    </div>
  );
}
