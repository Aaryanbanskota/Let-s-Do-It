export type AchievementGiver = "developer" | "king";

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
  giver: AchievementGiver;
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
    giver: "developer",
    isUnlocked: (s) => s.sessionsCount >= 1,
  },
  {
    id: "three-day-clover",
    title: "Three-Day Clover",
    description: "Maintain a 3-day study streak.",
    iconSrc: "/images/achivement/4-leaf-clover-01.png",
    giver: "developer",
    isUnlocked: (s) => s.streak >= 3,
  },
  {
    id: "ocean-ripple",
    title: "Ocean Ripple",
    description: "Study for 5 total hours.",
    iconSrc: "/images/achivement/see-wave-01.png",
    giver: "developer",
    isUnlocked: (s) => s.totalHoursSpent >= 5,
  },
  {
    id: "scholars-grimoire",
    title: "Scholar's Grimoire",
    description: "Complete 10 focus sessions.",
    iconSrc: "/images/achivement/skull-book-01.png",
    giver: "developer",
    isUnlocked: (s) => s.sessionsCount >= 10,
  },
  {
    id: "anchored-focus",
    title: "Anchored Focus",
    description: "Cross 15 hours of total study time.",
    iconSrc: "/images/achivement/anker-wing-01.png",
    giver: "developer",
    isUnlocked: (s) => s.totalHoursSpent >= 15,
  },

  // King's Achievements
  {
    id: "phoenix-streak",
    title: "Phoenix Streak",
    description: "Maintain a 7-day study streak.",
    iconSrc: "/images/achivement/fire-wing-01.png",
    giver: "king",
    isUnlocked: (s) => s.streak >= 7,
  },
  {
    id: "tidebinder",
    title: "Tidebinder",
    description: "Cross 20 hours of total study time.",
    iconSrc: "/images/achivement/see-tridend-hold-by-octupus-01.png",
    giver: "king",
    isUnlocked: (s) => s.totalHoursSpent >= 20,
  },
  {
    id: "obsidian-bloom",
    title: "Obsidian Bloom",
    description: "Maintain a 14-day study streak.",
    iconSrc: "/images/achivement/skull-withblack-flower-01.png",
    giver: "king",
    isUnlocked: (s) => s.streak >= 14,
  },
  {
    id: "crown-of-discipline",
    title: "Crown of Discipline",
    description: "Reach 50 hours of total study time.",
    iconSrc: "/images/achivement/king-crown-01.png",
    giver: "king",
    isUnlocked: (s) => s.totalHoursSpent >= 50,
  },
  {
    id: "demon-sovereign",
    title: "Demon Sovereign",
    description: "Maintain a 30-day study streak.",
    iconSrc: "/images/achivement/devil-crown-01.png",
    giver: "king",
    isUnlocked: (s) => s.streak >= 30,
  },
  {
    id: "void-ascendant",
    title: "Void Ascendant",
    description: "Reach 100 hours of total study time.",
    iconSrc: "/images/achivement/void-01.png",
    giver: "king",
    isUnlocked: (s) => s.totalHoursSpent >= 100,
  },
];

export function getUnlockedAchievements(
  stats: AchievementStatsInput
): AchievementDefinition[] {
  return ACHIEVEMENTS_CATALOG.filter((a) => a.isUnlocked(stats));
}
