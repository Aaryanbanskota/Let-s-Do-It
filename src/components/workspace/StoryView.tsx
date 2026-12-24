import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";

import {
  playChestOpenFanfare,
  playTickSound,
  playVoidCrackSound,
} from "@/lib/sound";
import { cn } from "@/lib/utils";

interface StoryViewProps {
  playSound: boolean;
}

interface StoryActor {
  name: string;
  role: string;
  src: string;
  side: "left" | "right" | "center";
}

interface StoryChapter {
  id: string;
  numeral: string;
  title: string;
  era: string;
  speaker: string;
  speakerSrc: string;
  dialogue: string;
  narration: string;
  backdropClass: string;
  centerpiece?: {
    src: string;
    label: string;
    tag?: string;
    isCrownTransform?: boolean;
  };
  actors: StoryActor[];
  relics?: { src: string; name: string }[];
}

const CHAPTERS: StoryChapter[] = [
  {
    id: "ch-1",
    numeral: "I",
    title: "The Fall of the Obsidian Throne",
    era: "Age of Ash · Year 0",
    speaker: "The Chronicler",
    speakerSrc: "/images/character/developer-student.png",
    dialogue:
      "Long before clocks or screens existed, the Demon King ruled from the Obsidian Throne. When the mortal alliance shattered his reign, his Demon Sovereign Crown lost its power and was sealed away in secret.",
    narration:
      "The throne stood empty in the northern wastes, its black stone cold—yet the dormant crown whispered beneath the earth.",
    backdropClass:
      "from-zinc-950/90 via-stone-900/70 to-zinc-950/95 border-white/15",
    centerpiece: {
      src: "/images/story/throne-01.png",
      label: "The Fallen Obsidian Throne",
      tag: "Ancient Relic",
    },
    actors: [
      {
        name: "The Chronicler",
        role: "Keeper of Scrolls",
        src: "/images/character/developer-student.png",
        side: "left",
      },
      {
        name: "The King",
        role: "Sovereign of Discipline",
        src: "/images/character/king-01.png",
        side: "right",
      },
    ],
    relics: [
      { src: "/images/achivement/devil-crown-01.png", name: "Dormant Demon Crown" },
      { src: "/images/achivement/king-crown-01.png", name: "Crown of Discipline" },
    ],
  },
  {
    id: "ch-2",
    numeral: "II",
    title: "Council of the Citadel",
    era: "First Vigil · Citadel of Light",
    speaker: "The Holy Queen",
    speakerSrc: "/images/story/holy-queen-01.png",
    dialogue:
      "The Demon Sovereign Crown may sleep, yet darkness never forgets its master. Summon the knights, the scholars, and the townsfolk—every relic of the realm must stand guard.",
    narration:
      "Beside the Holy Pope, the Mortal King rallied Frog Warrior and Bladehound while the Citadel scholars studied the ancient wards.",
    backdropClass:
      "from-amber-950/40 via-zinc-950/80 to-indigo-950/50 border-amber-400/25",
    centerpiece: {
      src: "/images/story/holy-queen-01.png",
      label: "Holy Queen & Grand Sanctum",
      tag: "Alliance",
    },
    actors: [
      {
        name: "The Holy Pope",
        role: "Grand Cleric",
        src: "/images/story/holi-pop-01.png",
        side: "left",
      },
      {
        name: "Sir Ribbit",
        role: "Frog Warrior",
        src: "/images/character/frog-warrior.png",
        side: "left",
      },
      {
        name: "Bladehound",
        role: "Loyal Squire",
        src: "/images/character/sword-dog.png",
        side: "right",
      },
      {
        name: "The Scholars",
        role: "Citadel Keepers",
        src: "/images/character/study-girl.png",
        side: "right",
      },
    ],
    relics: [
      { src: "/images/achivement/anker-wing-01.png", name: "Anchored Crest" },
      { src: "/images/achivement/fire-wing-01.png", name: "Phoenix Wings" },
    ],
  },
  {
    id: "ch-3",
    numeral: "III",
    title: "The Demon Queen's March",
    era: "The Eclipse Night",
    speaker: "The Demon Queen",
    speakerSrc: "/images/story/demon-queen-01.png",
    dialogue:
      "You hid his crown in stone and silence, mortals. Now my weavers and embers will tear every seal apart until the Sovereign awakens!",
    narration:
      "From the shadowed caves crawled the Skull Weaver, Ironjaw the Orc, Ember Wisp, Bonekeeper, and the Risen Sentinel.",
    backdropClass:
      "from-rose-950/60 via-zinc-950/85 to-purple-950/60 border-rose-500/30",
    centerpiece: {
      src: "/images/story/demon-queen-01.png",
      label: "The Demon Queen",
      tag: "Abyssal Host",
    },
    actors: [
      {
        name: "Skull Weaver",
        role: "Abyssal Scout",
        src: "/images/story/spider-with-skull-01.png",
        side: "left",
      },
      {
        name: "Ironjaw",
        role: "Orc Vanguard",
        src: "/images/character/halloween-orc.png",
        side: "left",
      },
      {
        name: "Ember Wisp",
        role: "Flame Phantom",
        src: "/images/character/halloween-ghost-with-fire.png",
        side: "right",
      },
      {
        name: "Bonekeeper & Sentinel",
        role: "Undying Guard",
        src: "/images/character/halloween-zombie.png",
        side: "right",
      },
    ],
    relics: [
      { src: "/images/achivement/skull-book-01.png", name: "Forbidden Grimoire" },
      { src: "/images/achivement/skull-withblack-flower-01.png", name: "Obsidian Bloom" },
    ],
  },
  {
    id: "ch-4",
    numeral: "IV",
    title: "Pilgrimage of the Old Companions",
    era: "The Long Watch",
    speaker: "Sir Ribbit",
    speakerSrc: "/images/character/frog-warrior.png",
    dialogue:
      "Even the quietest villages sent their bravest souls! With warm brew, steady focus, and steel in hand, we hold the pass until dawn.",
    narration:
      "Across frost and lantern-lit roads, the Serious Scholar, Focused Apprentice, Chill Bard, Cheerful Hound, Marsh Frog, Golden Banana Sprite, and Hearth Bear carried provisions to the front.",
    backdropClass:
      "from-emerald-950/40 via-zinc-950/85 to-sky-950/45 border-emerald-400/25",
    centerpiece: {
      src: "/images/achivement/see-tridend-hold-by-octupus-01.png",
      label: "Trident of the Deep Pass",
      tag: "Old Realm Ward",
    },
    actors: [
      {
        name: "Focused & Serious Scholars",
        role: "Night Watch",
        src: "/images/character/focused-student.png",
        side: "left",
      },
      {
        name: "Hearth Bear & Brewmaster",
        role: "Provisioners",
        src: "/images/character/happy-bear-with-coffee.png",
        side: "left",
      },
      {
        name: "Cheerful Hound & Marsh Frog",
        role: "Scouts",
        src: "/images/character/cheerful-dog.png",
        side: "right",
      },
      {
        name: "Golden Sprite & Chill Bard",
        role: "Morale Keepers",
        src: "/images/character/banana-character.png",
        side: "right",
      },
    ],
    relics: [
      { src: "/images/character/serious-student.png", name: "Serious Scholar" },
      { src: "/images/character/chill-student.png", name: "Chill Bard" },
      { src: "/images/character/coffee-character.png", name: "Brewmaster" },
      { src: "/images/character/frog-character.png", name: "Marsh Frog" },
    ],
  },
  {
    id: "ch-5",
    numeral: "V",
    title: "The Crimson V-Seal Fractures",
    era: "Midnight of the Red Star",
    speaker: "Bonekeeper",
    speakerSrc: "/images/character/halloween-skull.png",
    dialogue:
      "Look upon the altar! The Crimson V-Sigil has ignited—the dormant crown is drinking the seal itself!",
    narration:
      "A burning crimson V-crest tore open above the dormant Demon Sovereign Crown, resonating with the Void Relic.",
    backdropClass:
      "from-red-950/70 via-zinc-950/90 to-black border-red-500/40",
    centerpiece: {
      src: "/images/story/red-v-shape-01.png",
      label: "The Crimson V-Seal",
      tag: "Seal Breaking",
    },
    actors: [
      {
        name: "Bonekeeper",
        role: "Oracle of Ash",
        src: "/images/character/halloween-skull.png",
        side: "left",
      },
      {
        name: "The Holy Pope",
        role: "Warden of Light",
        src: "/images/story/holi-pop-01.png",
        side: "right",
      },
    ],
    relics: [
      { src: "/images/achivement/devil-crown-01.png", name: "Dormant Crown" },
      { src: "/images/achivement/void-01.png", name: "Void Relic" },
    ],
  },
  {
    id: "ch-6",
    numeral: "VI",
    title: "Rebirth: Demon Sovereign Real Crown",
    era: "The Undefined Hour",
    speaker: "The Demon Queen",
    speakerSrc: "/images/story/demon-queen-01.png",
    dialogue:
      "Behold! The powerless relic is gone—reborn in crimson fire as the Demon Sovereign Real Crown! Its power cannot be measured... Extreme 2 · Undefined!",
    narration:
      "Before the stunned realm, the faded Demon Sovereign Crown shed its gray shell and blazed into the Red Crown—forging a brand-new tier beyond Extreme.",
    backdropClass:
      "from-red-950/85 via-rose-950/60 to-zinc-950 border-red-500/60",
    centerpiece: {
      src: "/images/story/red-crown-01.png",
      label: "Demon Sovereign Real Crown",
      tag: "EXTREME 2 · UNDEFINED",
      isCrownTransform: true,
    },
    actors: [
      {
        name: "The Demon Queen",
        role: "Herald of the Crown",
        src: "/images/story/demon-queen-01.png",
        side: "left",
      },
      {
        name: "The King",
        role: "Challenger",
        src: "/images/character/king-01.png",
        side: "right",
      },
    ],
    relics: [
      { src: "/images/achivement/devil-crown-01.png", name: "Before: Dormant Crown" },
      { src: "/images/story/red-v-shape-01.png", name: "Catalyst: Crimson Seal" },
      { src: "/images/story/red-crown-01.png", name: "After: Real Crown (Extreme 2)" },
    ],
  },
  {
    id: "ch-7",
    numeral: "VII",
    title: "The Unfinished Vigil",
    era: "Dawn of the Scholar",
    speaker: "The Holy Queen",
    speakerSrc: "/images/story/holy-queen-01.png",
    dialogue:
      "The Demon Sovereign Real Crown now awaits one worthy of mastering it—not through conquest, but through unbroken daily discipline. Will you claim the Extreme 2 crown?",
    narration:
      "And so the King, the Holy Queen, the Knights, and even the Demon Queen watch in silence as a new scholar steps toward the Focus Chamber.",
    backdropClass:
      "from-indigo-950/55 via-zinc-950/85 to-red-950/40 border-white/20",
    centerpiece: {
      src: "/images/story/red-crown-01.png",
      label: "Extreme 2 · Awaits Its Master",
      tag: "Legend Continues",
    },
    actors: [
      {
        name: "The Holy Queen",
        role: "Guardian",
        src: "/images/story/holy-queen-01.png",
        side: "left",
      },
      {
        name: "The Chronicler",
        role: "Scribe",
        src: "/images/character/developer-student.png",
        side: "left",
      },
      {
        name: "Sir Ribbit",
        role: "Knight",
        src: "/images/character/frog-warrior.png",
        side: "right",
      },
      {
        name: "Bladehound",
        role: "Squire",
        src: "/images/character/sword-dog.png",
        side: "right",
      },
    ],
    relics: [
      { src: "/images/achivement/king-crown-01.png", name: "Crown of Discipline" },
      { src: "/images/story/red-crown-01.png", name: "Real Crown · Extreme 2" },
    ],
  },
];

/**
 * Interactive Old-Realm Chronicle ("Story Page") featuring all story characters,
 * old-world companions, and the transformation of the Demon Sovereign Crown into
 * the Extreme 2 Undefined Demon Sovereign Real Crown (strictly excluding modern items).
 */
export function StoryView({ playSound }: StoryViewProps) {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [crownAwakened, setCrownAwakened] = useState(false);

  const chapter = CHAPTERS[chapterIdx];

  useEffect(() => {
    if (!autoPlay) return;
    const id = window.setInterval(() => {
      setChapterIdx((prev) => {
        if (prev >= CHAPTERS.length - 1) {
          setAutoPlay(false);
          return prev;
        }
        return prev + 1;
      });
    }, 8500);
    return () => window.clearInterval(id);
  }, [autoPlay]);

  const goToChapter = (nextIdx: number) => {
    playTickSound(playSound);
    setChapterIdx(Math.max(0, Math.min(CHAPTERS.length - 1, nextIdx)));
    setCrownAwakened(false);
  };

  const handleAwakenCrown = () => {
    playVoidCrackSound(playSound);
    window.setTimeout(() => playChestOpenFanfare(playSound, true), 260);
    setCrownAwakened(true);
  };

  const leftActors = chapter.actors.filter((a) => a.side === "left");
  const rightActors = chapter.actors.filter((a) => a.side === "right");

  const centerpieceSrc =
    chapter.centerpiece?.isCrownTransform && !crownAwakened
      ? "/images/achivement/devil-crown-01.png"
      : chapter.centerpiece?.src;

  return (
    <div className="relative h-full w-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-3 py-4 pb-24 sm:px-6 lg:pb-8">
        {/* Header & Chapter Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-red-400/90">
              Old Realm Chronicle
            </p>
            <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">
              The Shattered Crown &amp; Crimson Awakening
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playTickSound(playSound);
                setAutoPlay((v) => !v);
              }}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[11px] transition-colors",
                autoPlay
                  ? "border-red-400/50 bg-red-500/20 text-red-200"
                  : "border-white/15 bg-white/5 text-muted-foreground hover:text-foreground"
              )}
            >
              {autoPlay ? <Pause className="size-3" /> : <Play className="size-3" />}
              <span>{autoPlay ? "Pause" : "Auto-Play"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAutoPlay(false);
                goToChapter(0);
              }}
              title="Restart story"
              className="rounded-full border border-white/15 bg-white/5 p-1.5 text-muted-foreground transition-colors hover:text-foreground"
            >
              <RotateCcw className="size-3.5" />
            </button>
          </div>
        </div>

        {/* Chapter Navigation Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CHAPTERS.map((ch, idx) => {
            const active = idx === chapterIdx;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => goToChapter(idx)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 font-mono text-[11px] transition-all",
                  active
                    ? "border-red-400/60 bg-red-500/20 text-white shadow-[0_0_12px_rgba(239,68,68,0.25)]"
                    : "border-white/10 bg-white/[0.04] text-muted-foreground hover:border-white/25 hover:text-foreground"
                )}
              >
                Ch. {ch.numeral}
              </button>
            );
          })}
        </div>

        {/* Main Theatrical Stage */}
        <div
          key={chapter.id}
          className={cn(
            "animate-in fade-in-0 relative flex flex-col justify-between gap-6 overflow-hidden rounded-2xl border bg-gradient-to-b p-5 backdrop-blur-xl duration-300 sm:p-7",
            chapter.backdropClass
          )}
        >
          {/* Chapter Title Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/55">
                Chapter {chapter.numeral} · {chapter.era}
              </span>
              <h2 className="mt-0.5 text-base font-semibold text-white sm:text-xl">
                {chapter.title}
              </h2>
            </div>

            {chapter.centerpiece?.tag && (
              <span
                className={cn(
                  "rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-widest",
                  chapter.centerpiece.tag.includes("EXTREME 2")
                    ? "border-red-500/70 bg-red-600/25 text-red-200 shadow-[0_0_16px_rgba(220,38,38,0.45)]"
                    : "border-white/15 bg-white/10 text-white/80"
                )}
              >
                {chapter.centerpiece.isCrownTransform && !crownAwakened
                  ? "Dormant · Power Lost"
                  : chapter.centerpiece.tag}
              </span>
            )}
          </div>

          {/* Actors & Centerpiece Stage */}
          <div className="grid grid-cols-1 items-center gap-6 py-2 md:grid-cols-[1fr_auto_1fr]">
            {/* Left Actors */}
            <div className="flex flex-wrap items-end justify-center gap-3 md:justify-start">
              {leftActors.map((actor) => (
                <div key={actor.name} className="flex flex-col items-center gap-1.5">
                  <img
                    src={actor.src}
                    alt={actor.name}
                    className="h-20 w-auto object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)] transition-transform duration-300 hover:scale-105 sm:h-24"
                  />
                  <span className="rounded bg-black/50 px-2 py-0.5 font-mono text-[10px] text-white/80">
                    {actor.name}
                  </span>
                </div>
              ))}
            </div>

            {/* Centerpiece Relic / Boss / Crown Transformation */}
            {chapter.centerpiece && centerpieceSrc && (
              <div className="flex flex-col items-center gap-3">
                <div
                  className={cn(
                    "relative flex size-36 items-center justify-center rounded-2xl border p-4 transition-all duration-500 sm:size-44",
                    chapter.centerpiece.isCrownTransform && crownAwakened
                      ? "border-red-500/70 bg-red-950/50 shadow-[0_0_45px_rgba(239,68,68,0.55)] scale-105"
                      : "border-white/15 bg-black/35"
                  )}
                >
                  <img
                    src={centerpieceSrc}
                    alt={chapter.centerpiece.label}
                    className={cn(
                      "max-h-28 w-auto object-contain drop-shadow-[0_8px_24px_rgba(0,0,0,0.8)] transition-all duration-500 sm:max-h-36",
                      chapter.centerpiece.isCrownTransform &&
                        !crownAwakened &&
                        "grayscale opacity-80"
                    )}
                  />
                </div>

                <p className="text-center font-mono text-xs text-white/85">
                  {chapter.centerpiece.isCrownTransform && !crownAwakened
                    ? "Demon Sovereign Crown (Dormant)"
                    : chapter.centerpiece.label}
                </p>

                {chapter.centerpiece.isCrownTransform && !crownAwakened && (
                  <button
                    type="button"
                    onClick={handleAwakenCrown}
                    className="flex items-center gap-2 rounded-full border border-red-400/60 bg-red-600/30 px-4 py-1.5 font-mono text-xs font-semibold text-red-100 shadow-[0_0_20px_rgba(220,38,38,0.4)] transition-all hover:scale-105 hover:bg-red-600/45"
                  >
                    <Crown className="size-3.5" />
                    <span>Awaken Real Crown</span>
                  </button>
                )}

                {chapter.centerpiece.isCrownTransform && crownAwakened && (
                  <div className="animate-in zoom-in-95 flex items-center gap-1.5 rounded-full border border-red-400/60 bg-red-500/20 px-3 py-1 font-mono text-[11px] font-semibold text-red-200">
                    <Sparkles className="size-3.5 text-red-300" />
                    <span>Converted to Extreme 2 · Undefined!</span>
                  </div>
                )}
              </div>
            )}

            {/* Right Actors */}
            <div className="flex flex-wrap items-end justify-center gap-3 md:justify-end">
              {rightActors.map((actor) => (
                <div key={actor.name} className="flex flex-col items-center gap-1.5">
                  <img
                    src={actor.src}
                    alt={actor.name}
                    className="h-20 w-auto object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)] transition-transform duration-300 hover:scale-105 sm:h-24"
                  />
                  <span className="rounded bg-black/50 px-2 py-0.5 font-mono text-[10px] text-white/80">
                    {actor.name}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* RPG Dialogue Box */}
          <div className="flex flex-col gap-3 rounded-xl border-2 border-white/25 bg-black/70 p-4 shadow-inner backdrop-blur-md">
            <div className="flex items-start gap-3.5">
              <img
                src={chapter.speakerSrc}
                alt={chapter.speaker}
                className="size-12 shrink-0 rounded-lg border border-white/15 bg-white/5 object-contain p-1 sm:size-14"
              />
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-red-300">
                  {chapter.speaker}
                </span>
                <p className="text-sm leading-relaxed text-white sm:text-base">
                  &ldquo;{chapter.dialogue}&rdquo;
                </p>
              </div>
            </div>

            <p className="border-t border-white/10 pt-2.5 text-xs italic text-white/65">
              {chapter.narration}
            </p>
          </div>

          {/* Chapter Controls + Relics Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(chapter.relics ?? []).map((rel) => (
                <div
                  key={rel.name}
                  className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/40 px-2.5 py-1"
                >
                  <img
                    src={rel.src}
                    alt={rel.name}
                    className="size-5 object-contain"
                  />
                  <span className="font-mono text-[10px] text-white/75">
                    {rel.name}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goToChapter(chapterIdx - 1)}
                disabled={chapterIdx === 0}
                className="flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 font-mono text-xs text-white/85 transition-colors hover:bg-white/15 disabled:opacity-30"
              >
                <ChevronLeft className="size-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                onClick={() => goToChapter(chapterIdx + 1)}
                disabled={chapterIdx === CHAPTERS.length - 1}
                className="flex items-center gap-1 rounded-full border border-red-400/45 bg-red-500/20 px-4 py-1.5 font-mono text-xs font-semibold text-white transition-colors hover:bg-red-500/35 disabled:opacity-30"
              >
                <span>Next</span>
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
