export type SeasonalEventId = "christmas" | "dashain" | "halloween";

export interface SeasonalDecoration {
  src: string;
  alt: string;
  slot: "bottom-right" | "bottom-right-inner";
}

export interface SeasonalEventMeta {
  id: SeasonalEventId;
  label: string;
  windowLabel: string;
  characters: string[];
  decorations: SeasonalDecoration[];
  quotes: string[];
}

export const REGULAR_CHARACTERS: string[] = [
  "/images/character/banana-character.png",
  "/images/character/cheerful-dog.png",
  "/images/character/chill-student.png",
  "/images/character/coffee-character.png",
  "/images/character/developer-student.png",
  "/images/character/focused-student.png",
  "/images/character/frog-character.png",
  "/images/character/frog-warrior.png",
  "/images/character/happy-bear-with-coffee.png",
  "/images/character/serious-student.png",
  "/images/character/study-girl.png",
  "/images/character/sword-dog.png",
];

export const SEASONAL_EVENTS: Record<SeasonalEventId, SeasonalEventMeta> = {
  christmas: {
    id: "christmas",
    label: "Christmas Event",
    windowLabel: "Dec 15 – Jan 2",
    // Speaking characters that pop up with motivational quotes
    characters: ["/images/character/christmas-santa.png"],
    // Ambient corner decorations
    decorations: [
      {
        src: "/images/character/christmas-tree-with-gifts.png",
        alt: "Christmas tree with gifts",
        slot: "bottom-right",
      },
      {
        src: "/images/character/christmas-snowman.png",
        alt: "Snowman decoration",
        slot: "bottom-right-inner",
      },
    ],
    quotes: [
      "Ho ho ho! Stay focused—your hard work is the best gift to your future self.",
      "Snow is falling, but your study streak is staying warm!",
      "Wrap up one more Pomodoro before you celebrate!",
      "Even Santa checks his list twice—review your topics today.",
      "Cozy focus now, bright holidays ahead. Keep going!",
    ],
  },
  dashain: {
    id: "dashain",
    label: "Dashain Event",
    windowLabel: "Mid-Oct (Ashwin Lunar)",
    characters: ["/images/character/dashain-student.png"],
    decorations: [
      {
        src: "/images/character/dashain-celebration-combo.png",
        alt: "Dashain celebration",
        slot: "bottom-right",
      },
    ],
    quotes: [
      "Happy Dashain! May this festival bring clarity, strength, and focus.",
      "Take a moment to celebrate, then conquer one solid study block!",
      "Blessings for your goals—keep building steady momentum this Dashain.",
      "High spirits and sharp focus! You've got this.",
    ],
  },
  halloween: {
    id: "halloween",
    label: "Halloween Event",
    windowLabel: "Oct 25 – Nov 3",
    characters: [
      "/images/character/halloween-ghost-with-fire.png",
      "/images/character/halloween-zombie.png",
      "/images/character/halloween-orc.png",
    ],
    decorations: [
      {
        src: "/images/character/halloween-pumpkin-bat-skull.png",
        alt: "Halloween pumpkin decoration",
        slot: "bottom-right",
      },
      {
        src: "/images/character/halloween-skull.png",
        alt: "Halloween skull decoration",
        slot: "bottom-right-inner",
      },
    ],
    quotes: [
      "Don't let procrastination haunt you—start a focus block!",
      "Scary good focus! One more session before midnight.",
      "No tricks, just pure study treats. Keep locking in!",
      "Even zombies don't quit—finish your daily target!",
    ],
  },
};

// Dashain (Ghatasthapana to Kojagrat Purnima) approximate Gregorian windows by year
const DASHAIN_WINDOWS: Record<
  number,
  { start: [number, number]; end: [number, number] }
> = {
  2025: { start: [8, 22], end: [9, 6] }, // Sep 22 – Oct 6
  2026: { start: [9, 11], end: [9, 24] }, // Oct 11 – Oct 24
  2027: { start: [9, 1], end: [9, 15] }, // Oct 1 – Oct 15
  2028: { start: [8, 19], end: [9, 3] }, // Sep 19 – Oct 3
  2029: { start: [9, 8], end: [9, 22] }, // Oct 8 – Oct 22
  2030: { start: [8, 27], end: [9, 11] }, // Sep 27 – Oct 11
};

function isWithinMonthDayRange(
  month: number,
  day: number,
  start: [number, number],
  end: [number, number]
): boolean {
  const val = month * 100 + day;
  const s = start[0] * 100 + start[1];
  const e = end[0] * 100 + end[1];
  return val >= s && val <= e;
}

/**
 * Returns the currently active seasonal event for the given date, or null if none.
 * - Christmas: Dec 15 – Jan 2
 * - Dashain: Lunar Ashwin window (Oct 11 – Oct 24 in 2026)
 * - Halloween: Oct 25 – Nov 3
 */
export function getActiveSeasonalEvent(
  date: Date = new Date()
): SeasonalEventId | null {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0-indexed
  const day = date.getDate();

  // Christmas: Dec 15 – Jan 2
  if ((month === 11 && day >= 15) || (month === 0 && day <= 2)) {
    return "christmas";
  }

  // Dashain
  const dashainWin = DASHAIN_WINDOWS[year] ?? {
    start: [9, 10] as [number, number],
    end: [9, 22] as [number, number],
  };
  if (isWithinMonthDayRange(month, day, dashainWin.start, dashainWin.end)) {
    return "dashain";
  }

  // Halloween: Oct 25 – Nov 3
  if ((month === 9 && day >= 25) || (month === 10 && day <= 3)) {
    return "halloween";
  }

  return null;
}
