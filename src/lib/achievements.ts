export type AchievementGiver = "developer" | "king";

export type AchievementRarity =
  | "basic"
  | "normal"
  | "rare"
  | "very_rare"
  | "extreme"
  | "extreme_2"
  | "unobtainable";

export const RARITY_RANK: Record<AchievementRarity, number> = {
  unobtainable: 7,
  extreme_2: 6,
  extreme: 5,
  very_rare: 4,
  rare: 3,
  normal: 2,
  basic: 1,
};

export const RARITY_META: Record<
  AchievementRarity,
  { label: string; badgeClass: string }
> = {
  basic: {
    label: "Basic",
    badgeClass: "border-zinc-400/30 bg-zinc-500/15 text-zinc-300",
  },
  normal: {
    label: "Normal",
    badgeClass: "border-sky-400/35 bg-sky-500/15 text-sky-300",
  },
  rare: {
    label: "Rare",
    badgeClass: "border-violet-400/40 bg-violet-500/15 text-violet-300",
  },
  very_rare: {
    label: "Very Rare",
    badgeClass: "border-amber-400/45 bg-amber-500/15 text-amber-300",
  },
  extreme: {
    label: "Extreme",
    badgeClass: "border-rose-500/45 bg-rose-500/15 text-rose-300",
  },
  extreme_2: {
    label: "Extreme 2 · Undefined",
    badgeClass: "border-red-500/60 bg-red-600/20 text-red-300",
  },
  unobtainable: {
    label: "Unobtainable",
    badgeClass: "border-fuchsia-500/50 bg-fuchsia-500/20 text-fuchsia-300",
  },
};

export interface AchievementStatsInput {
  streak: number;
  totalHoursSpent: number;
  sessionsCount: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  iconSrc: string;
  iconScale?: number;
  giver: AchievementGiver;
  rarity: AchievementRarity;
  isUnlocked: (stats: AchievementStatsInput) => boolean;
}

export const ACHIEVEMENT_GIVERS: Record<
  AchievementGiver,
  { name: string; characterSrc: string; promptLines: string[] }
> = {
  developer: {
    name: "Developer Guy",
    characterSrc: "/images/character/developer-student.png",
    promptLines: [
      "Hey, you have unlocked an achievement! Want to see what it is? Take this.",
      "Hey, you earned this! Tap the chest to claim your achievement.",
    ],
  },
  king: {
    name: "The King",
    characterSrc: "/images/character/king-01.png",
    promptLines: [
      "Your royal discipline has earned a treasure. Open this chest!",
      "A true scholar's feat! Tap the chest to reveal your crown reward.",
    ],
  },
};

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  // Developer Guy's Achievements
  {
    id: "first-spark",
    title: "First Spark",
    description: "Complete your first study session.",
    iconSrc: "/images/achivement/fire-coin-01.png",
    iconScale: 1.0,
    giver: "developer",
    rarity: "basic",
    isUnlocked: (s) => s.sessionsCount >= 1,
  },
  {
    id: "three-day-clover",
    title: "Three-Day Clover",
    description: "Maintain a 3-day study streak.",
    iconSrc: "/images/achivement/4-leaf-clover-01.png",
    iconScale: 1.0,
    giver: "developer",
    rarity: "normal",
    isUnlocked: (s) => s.streak >= 3,
  },
  {
    id: "ocean-ripple",
    title: "Ocean Ripple",
    description: "Study for 5 total hours.",
    iconSrc: "/images/achivement/see-wave-01.png",
    iconScale: 1.2,
    giver: "developer",
    rarity: "normal",
    isUnlocked: (s) => s.totalHoursSpent >= 5,
  },
  {
    id: "scholars-grimoire",
    title: "Scholar's Grimoire",
    description: "Complete 10 focus sessions.",
    iconSrc: "/images/achivement/skull-book-01.png",
    iconScale: 1.35,
    giver: "developer",
    rarity: "rare",
    isUnlocked: (s) => s.sessionsCount >= 10,
  },
  {
    id: "anchored-focus",
    title: "Anchored Focus",
    description: "Cross 15 hours of total study time.",
    iconSrc: "/images/achivement/anker-wing-01.png",
    iconScale: 1.25,
    giver: "developer",
    rarity: "rare",
    isUnlocked: (s) => s.totalHoursSpent >= 15,
  },

  // King's Achievements
  {
    id: "phoenix-streak",
    title: "Phoenix Streak",
    description: "Maintain a 7-day study streak.",
    iconSrc: "/images/achivement/fire-wing-01.png",
    iconScale: 1.75,
    giver: "king",
    rarity: "rare",
    isUnlocked: (s) => s.streak >= 7,
  },
  {
    id: "tidebinder",
    title: "Tidebinder",
    description: "Cross 20 hours of total study time.",
    iconSrc: "/images/achivement/see-tridend-hold-by-octupus-01.png",
    iconScale: 1.45,
    giver: "king",
    rarity: "very_rare",
    isUnlocked: (s) => s.totalHoursSpent >= 20,
  },
  {
    id: "obsidian-bloom",
    title: "Obsidian Bloom",
    description: "Maintain a 14-day study streak.",
    iconSrc: "/images/achivement/skull-withblack-flower-01.png",
    iconScale: 1.35,
    giver: "king",
    rarity: "very_rare",
    isUnlocked: (s) => s.streak >= 14,
  },
  {
    id: "crown-of-discipline",
    title: "Crown of Discipline",
    description: "Reach 50 hours of total study time.",
    iconSrc: "/images/achivement/king-crown-01.png",
    iconScale: 1.45,
    giver: "king",
    rarity: "extreme",
    isUnlocked: (s) => s.totalHoursSpent >= 50,
  },
  {
    id: "monster-can",
    title: "Monster Can",
    description: "Complete 25 focus sessions — modern midnight fuel.",
    iconSrc: "/images/story/monster-can-01.png",
    iconScale: 1.35,
    giver: "developer",
    rarity: "very_rare",
    isUnlocked: (s) => s.sessionsCount >= 25,
  },
  {
    id: "demon-sovereign",
    title: "Demon Sovereign",
    description: "Maintain a 30-day study streak.",
    iconSrc: "/images/achivement/devil-crown-01.png",
    iconScale: 1.45,
    giver: "king",
    rarity: "extreme",
    isUnlocked: (s) => s.streak >= 30,
  },
  {
    id: "demon-sovereign-real",
    title: "Demon Sovereign Real Crown",
    description: "Awaken the dormant crown beyond Extreme limits (100+ hours).",
    iconSrc: "/images/story/red-crown-01.png",
    iconScale: 1.5,
    giver: "king",
    rarity: "extreme_2",
    isUnlocked: (s) => s.totalHoursSpent >= 100,
  },
  {
    id: "void-ascendant",
    title: "Void Ascendant",
    description: "Mythic relic beyond ordinary limits.",
    iconSrc: "/images/achivement/void-01.png",
    iconScale: 1.5,
    giver: "king",
    rarity: "unobtainable",
    isUnlocked: () => false,
  },
];

export function getUnlockedAchievements(
  stats: AchievementStatsInput,
  manualUnlockedIds: string[] = []
): AchievementDefinition[] {
  const manual = new Set(manualUnlockedIds);
  return ACHIEVEMENTS_CATALOG.filter(
    (a) => a.isUnlocked(stats) || manual.has(a.id)
  );
}
