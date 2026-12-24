import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Play,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { NumericStepper } from "@/components/ui/numeric-stepper";
import { cn } from "@/lib/utils";

interface OnboardingTutorialProps {
  open: boolean;
  targetHours: number;
  onChangeTargetHours: (hours: number) => void;
  onSkip: () => void;
  onChooseSubjects: () => void;
  onChooseStartNow: () => void;
}

interface TourStep {
  id: string;
  title: string;
  message: string;
  targetSelector?: string;
  arrowDirection?: "left" | "up" | "down" | "right";
  characterSrc: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: "welcome",
    title: "Welcome to Let's Do It",
    message:
      "Hey! I'm your study buddy. Let me give you a quick 30-second tour so you can lock in and start studying right away.",
    characterSrc: "/images/character/happy-bear-with-coffee.png",
  },
  {
    id: "sidebar",
    title: "Workspace Navigation",
    message:
      "Use this navigation rail to switch between Calendar, Analytics, Focus Mode, Subjects, Exam Plan, and Engram spaced repetition.",
    targetSelector: '[data-tour="sidebar"]',
    arrowDirection: "left",
    characterSrc: "/images/character/study-girl.png",
  },
  {
    id: "tools",
    title: "Quick Notes & To-Do",
    message:
      "Open Quick Notes (N) or To-Do (T) anytime from here. They float over your workspace and minimize into a compact notch.",
    targetSelector: '[data-tour="tools"]',
    arrowDirection: "up",
    characterSrc: "/images/character/coffee-character.png",
  },
  {
    id: "share",
    title: "Shareable Study Card",
    message:
      "Click Share to preview your Light or Dark Study Card, drag & drop your live study analytics, customize your avatar & banner, and download a PNG!",
    targetSelector: '[data-tour="share"]',
    arrowDirection: "up",
    characterSrc: "/images/character/focused-student.png",
  },
  {
    id: "goal",
    title: "Set Your Daily Study Goal",
    message:
      "How many hours do you want to study each day? Pick a daily goal below—you can always adjust it later.",
    characterSrc: "/images/character/frog-character.png",
  },
  {
    id: "start",
    title: "Ready to Begin?",
    message:
      "Your goal is locked in! Do you want to set up a subject & topic first, or jump straight into Focus Mode with Pomodoro running?",
    characterSrc: "/images/character/sword-dog.png",
  },
];

const GOAL_PRESETS = [2, 3, 4, 5, 6, 8];

export function OnboardingTutorial({
  open,
  targetHours,
  onChangeTargetHours,
  onSkip,
  onChooseSubjects,
  onChooseStartNow,
}: OnboardingTutorialProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [isSwapping, setIsSwapping] = useState(false);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

  const step = TOUR_STEPS[stepIdx] ?? TOUR_STEPS[0];
  const isFirst = stepIdx === 0;
  const isGoalStep = step.id === "goal";
  const isFinalStep = step.id === "start";

  // Preload all tutorial character images on open so step transitions never collapse or flicker
  useEffect(() => {
    if (!open) return;
    for (const s of TOUR_STEPS) {
      const img = new Image();
      img.src = s.characterSrc;
      if (typeof img.decode === "function") {
        void img.decode().catch(() => {});
      }
    }
  }, [open]);

  const goToStep = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, nextIdx));
    if (clamped === stepIdx) return;
    setIsSwapping(true);
    window.setTimeout(() => {
      setStepIdx(clamped);
      requestAnimationFrame(() => {
        setIsSwapping(false);
      });
    }, 150);
  };

  useEffect(() => {
    if (!open || !step.targetSelector) {
      setTargetRect(null);
      return;
    }

    const updateRect = () => {
      const el = document.querySelector(step.targetSelector!);
      if (el) {
        setTargetRect(el.getBoundingClientRect());
      } else {
        setTargetRect(null);
      }
    };

    updateRect();
    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect, true);
    const timer = window.setTimeout(updateRect, 150);

    return () => {
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect, true);
      window.clearTimeout(timer);
    };
  }, [open, step.targetSelector, stepIdx]);

  if (!open) return null;

  const renderArrow = () => {
    if (!targetRect || !step.arrowDirection) return null;

    const dir = step.arrowDirection;
    const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;

    const clampX = (x: number) => Math.min(vw - 40, Math.max(12, x));
    const clampY = (y: number) => Math.min(vh - 40, Math.max(12, y));

    if (dir === "left") {
      const isBottomDock = targetRect.top > vh * 0.65;
      if (isBottomDock) {
        return (
          <div
            style={{
              position: "fixed",
              zIndex: 65,
              left: clampX(targetRect.left + targetRect.width / 2 - 14),
              top: clampY(targetRect.top - 42),
            }}
            className="pointer-events-none animate-bounce text-white drop-shadow-[0_2px_10px_rgba(255,255,255,0.6)]"
          >
            <ArrowDown className="size-7" />
          </div>
        );
      }
      return (
        <div
          style={{
            position: "fixed",
            zIndex: 65,
            left: clampX(targetRect.right + 12),
            top: clampY(targetRect.top + targetRect.height / 2 - 14),
          }}
          className="pointer-events-none animate-bounce text-white drop-shadow-[0_2px_10px_rgba(255,255,255,0.6)]"
        >
          <ArrowLeft className="size-7" />
        </div>
      );
    }

    if (dir === "up") {
      return (
        <div
          style={{
            position: "fixed",
            zIndex: 65,
            left: clampX(targetRect.left + targetRect.width / 2 - 14),
            top: clampY(targetRect.bottom + 10),
          }}
          className="pointer-events-none animate-bounce text-white drop-shadow-[0_2px_10px_rgba(255,255,255,0.6)]"
        >
          <ArrowUp className="size-7" />
        </div>
      );
    }

    if (dir === "right") {
      return (
        <div
          style={{
            position: "fixed",
            zIndex: 65,
            left: clampX(targetRect.left - 40),
            top: clampY(targetRect.top + targetRect.height / 2 - 14),
          }}
          className="pointer-events-none animate-bounce text-white drop-shadow-[0_2px_10px_rgba(255,255,255,0.6)]"
        >
          <ArrowRight className="size-7" />
        </div>
      );
    }

    return null;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workspace Onboarding Tutorial"
      className="fixed inset-0 z-60 flex items-end justify-center p-3 pb-4 sm:items-center sm:p-6"
    >
      {/* Backdrop + Optional Spotlight Cutout */}
      {targetRect ? (
        <div
          className="pointer-events-auto fixed rounded-2xl border-2 border-white/80 transition-all duration-300 ease-out"
          style={{
            top: Math.max(4, targetRect.top - 6),
            left: Math.max(4, targetRect.left - 6),
            width: targetRect.width + 12,
            height: targetRect.height + 12,
            boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.72)",
            zIndex: 61,
          }}
        />
      ) : (
        <div className="fixed inset-0 z-60 bg-black/75 backdrop-blur-xs transition-opacity duration-300" />
      )}

      {renderArrow()}

      {/* Character + Pixel Dialogue Card */}
      <div className="relative z-65 flex max-h-[90dvh] w-full max-w-xl flex-col items-center gap-2.5 overflow-y-auto sm:flex-row sm:items-end sm:gap-4 sm:overflow-visible">
        {/* Fixed-dimension container prevents height collapse/jump when swapping characters */}
        <div className="flex h-24 w-24 shrink-0 items-end justify-center sm:h-36 sm:w-36 md:h-40 md:w-40">
          <img
            src={step.characterSrc}
            alt="Guide character"
            style={{ imageRendering: "pixelated" }}
            className={cn(
              "max-h-full max-w-full object-contain drop-shadow-[0_14px_28px_rgba(0,0,0,0.65)] transition-all duration-200 ease-out",
              isSwapping ? "scale-95 opacity-0" : "scale-100 opacity-100"
            )}
          />
        </div>

        <div className="w-full border-2 border-white/25 bg-[#111114]/95 p-3.5 font-mono text-zinc-100 shadow-[6px_6px_0px_0px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-5">
          {/* Header: Step count + Skip button */}
          <div className="mb-2 flex items-center justify-between gap-2 sm:mb-2.5">
            <span className="text-[10px] uppercase tracking-widest text-white/50 sm:text-[11px]">
              Guide · {stepIdx + 1} / {TOUR_STEPS.length}
            </span>
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex items-center gap-1 rounded border border-white/15 px-2 py-0.5 text-[11px] text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <span>Skip</span>
              <X className="size-3" />
            </button>
          </div>

          <div
            className={cn(
              "transition-opacity duration-200 ease-out",
              isSwapping ? "opacity-0" : "opacity-100"
            )}
          >
            <h3 className="font-sans text-sm font-semibold tracking-tight text-white sm:text-lg">
              {step.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-white/80 sm:mt-1.5 sm:text-[13px]">
              {step.message}
            </p>

            {/* Daily Goal Picker */}
            {isGoalStep && (
              <div className="mt-3 flex flex-col gap-2.5 rounded-lg border border-white/10 bg-white/[0.03] p-2.5 sm:mt-4 sm:gap-3 sm:p-3">
                <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap">
                  {GOAL_PRESETS.map((hrs) => (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => onChangeTargetHours(hrs)}
                      className={cn(
                        "rounded-md border px-2 py-1.5 text-center text-[11px] transition-colors sm:px-2.5 sm:py-1 sm:text-xs",
                        targetHours === hrs
                          ? "border-white bg-white font-semibold text-zinc-950"
                          : "border-white/15 text-white/75 hover:bg-white/10 hover:text-white"
                      )}
                    >
                      {hrs}h / day
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-white/60">
                    Custom daily goal:
                  </span>
                  <NumericStepper
                    value={targetHours}
                    min={1}
                    max={16}
                    step={1}
                    suffix="h"
                    onChange={onChangeTargetHours}
                    className="h-8 border-white/15 bg-white/5"
                    inputClassName="text-xs text-white"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          {isFinalStep ? (
            <div className="mt-3.5 flex flex-col gap-2 sm:mt-4 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={onChooseSubjects}
                className="flex-1 gap-2 border-white/20 bg-white/5 font-sans text-xs text-white hover:bg-white/10"
              >
                <BookOpen className="size-3.5" />
                Add Subject &amp; Topic
              </Button>
              <Button
                type="button"
                onClick={onChooseStartNow}
                className="flex-1 gap-2 font-sans text-xs font-semibold"
              >
                <Play className="size-3.5" />
                Start Pomodoro Now
              </Button>
            </div>
          ) : (
            <div className="mt-3.5 flex items-center justify-between gap-2 sm:mt-4">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isFirst}
                onClick={() => goToStep(stepIdx - 1)}
                className="h-8 px-2.5 text-xs text-white/65 hover:text-white disabled:opacity-30"
              >
                Back
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => goToStep(stepIdx + 1)}
                className="h-8 px-4 font-sans text-xs font-semibold"
              >
                {isFirst ? "Let's Go" : "Next"}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
