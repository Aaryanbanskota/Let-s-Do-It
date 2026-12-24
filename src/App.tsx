import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  AlertTriangle,
  Headphones,
  ListTodo,
  Share2,
  StickyNote,
  UserCircle2,
  Volume2,
  VolumeX,
} from "lucide-react";

import { DevAchievementsPage } from "@/components/DevAchievementsPage";
import { FullscreenGate } from "@/components/FullscreenGate";
import { InfoPage, type InfoPageKind } from "@/components/InfoPage";
import { LandingPage } from "@/components/LandingPage";
import { NotFoundPage } from "@/components/NotFoundPage";
import {
  type DocSectionId,
  SectionDocPage,
} from "@/components/SectionDocPage";
import { UpdateLogsPage } from "@/components/UpdateLogsPage";
import { AchievementChestOverlay } from "@/components/workspace/AchievementChestOverlay";
import { AnalyticsView } from "@/components/workspace/AnalyticsView";
import { DashboardView } from "@/components/workspace/DashboardView";
import { EngramView } from "@/components/workspace/EngramView";
import { ExamPlanView } from "@/components/workspace/ExamPlanView";
import { FloatingWorkspaceTool } from "@/components/workspace/FloatingWorkspaceTool";
import { FocusView } from "@/components/workspace/FocusView";
import { MotivationalCharacter } from "@/components/workspace/MotivationalCharacter";
import { OnboardingTutorial } from "@/components/workspace/OnboardingTutorial";
import { P2PLoginModal } from "@/components/workspace/P2PLoginModal";
import { ProfileDialog } from "@/components/workspace/ProfileDialog";
import { SeasonalOverlay } from "@/components/workspace/SeasonalOverlay";
import { SessionCompleteOverlay } from "@/components/workspace/SessionCompleteOverlay";
import { ShareStreakDialog } from "@/components/workspace/ShareStreakDialog";
import { SideNav } from "@/components/workspace/SideNav";
import { StoryView } from "@/components/workspace/StoryView";
import { SubjectsView } from "@/components/workspace/SubjectsView";
import { type TimerMode, useFocusTimer } from "@/hooks/useFocusTimer";
import { useFullscreenGuard } from "@/hooks/useFullscreenGuard";
import {
  calculatePenaltyMinutes,
  useStudyStore,
} from "@/hooks/useStudyStore";
import { useTimeOfDay } from "@/hooks/useTimeOfDay";
import {
  type AmbientMode,
  playPenaltySound,
  playTickSound,
  setAmbientSound,
} from "@/lib/sound";
import { getUnlockedAchievements } from "@/lib/achievements";
import {
  parseQrPayload,
  type QrConnectTarget,
} from "@/lib/p2pProfileSync";
import { cn } from "@/lib/utils";
import type { AppPage } from "@/types/app";

type AppView =
  | "landing"
  | "docs"
  | "updates"
  | "info"
  | "workspace"
  | "dev-ac"
  | "404";

function parseRoute(pathname: string): {
  view: AppView;
  page?: AppPage;
  infoKind?: InfoPageKind;
} {
  const clean = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  if (clean === "/") return { view: "landing" };
  if (clean === "/dashboard" || clean === "/calendar") {
    return { view: "workspace", page: "dashboard" };
  }
  if (clean === "/focusmode" || clean === "/focus") {
    return { view: "workspace", page: "focus" };
  }
  if (clean === "/subjects") {
    return { view: "workspace", page: "subjects" };
  }
  if (clean === "/analytics") {
    return { view: "workspace", page: "analytics" };
  }
  if (clean === "/plan" || clean === "/examplan") {
    return { view: "workspace", page: "plan" };
  }
  if (clean === "/engram") {
    return { view: "workspace", page: "engram" };
  }
  if (clean === "/story" || clean === "/storypage") {
    return { view: "workspace", page: "story" };
  }
  if (clean === "/docs" || clean === "/documentation") {
    return { view: "docs" };
  }
  if (clean === "/updatelogs" || clean === "/updates") {
    return { view: "updates" };
  }
  if (clean === "/how-to-use") {
    return { view: "info", infoKind: "how-to-use" };
  }
  if (clean === "/privacy" || clean === "/privacy-policy") {
    return { view: "info", infoKind: "privacy" };
  }
  if (clean === "/terms" || clean === "/terms-of-service") {
    return { view: "info", infoKind: "terms" };
  }
  if (clean === "/import") {
    return { view: "workspace", page: "dashboard" };
  }
  if (clean === "/ac") {
    return { view: "dev-ac" };
  }
  return { view: "404" };
}

const PAGE_TO_PATH: Record<AppPage, string> = {
  dashboard: "/dashboard",
  analytics: "/analytics",
  focus: "/focusmode",
  subjects: "/subjects",
  plan: "/plan",
  engram: "/engram",
  story: "/story",
};

export function App() {
  const {
    mode,
    preference,
    cyclePreference,
    backgroundImage,
  } = useTimeOfDay();
  const { isFullscreen, hasExitedOnce, errorMessage, enterFullscreen } =
    useFullscreenGuard();
  const store = useStudyStore();

  const initialRoute = parseRoute(
    typeof window !== "undefined" ? window.location.pathname : "/"
  );

  const [view, setView] = useState<AppView>(initialRoute.view);
  const [docSection, setDocSection] = useState<DocSectionId>("problem");
  const [infoKind, setInfoKind] = useState<InfoPageKind>(
    initialRoute.infoKind ?? "how-to-use"
  );
  const [activePage, setActivePage] = useState<AppPage>(
    initialRoute.page ?? "dashboard"
  );
  const [attemptedPath, setAttemptedPath] = useState(
    typeof window !== "undefined" ? window.location.pathname : "/"
  );

  const navigateTo = (
    nextView: AppView,
    nextPage?: AppPage,
    nextInfoKind?: InfoPageKind
  ) => {
    setView(nextView);
    if (nextPage) setActivePage(nextPage);
    if (nextInfoKind) setInfoKind(nextInfoKind);
    if (typeof window !== "undefined") {
      const targetPath =
        nextView === "landing"
          ? "/"
          : nextView === "docs"
            ? "/docs"
            : nextView === "updates"
              ? "/updatelogs"
              : nextView === "info"
                ? `/${nextInfoKind ?? infoKind}`
                : nextView === "workspace"
                  ? PAGE_TO_PATH[nextPage ?? activePage]
                  : window.location.pathname;
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, "", targetPath);
      }
    }
  };

  const navigateByPath = (path: string) => {
    const parsed = parseRoute(path);
    if (typeof window !== "undefined") {
      window.history.pushState(null, "", path);
    }
    setView(parsed.view);
    if (parsed.page) setActivePage(parsed.page);
    if (parsed.infoKind) setInfoKind(parsed.infoKind);
    setAttemptedPath(path);
  };

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRoute(window.location.pathname);
      setView(parsed.view);
      if (parsed.page) setActivePage(parsed.page);
      if (parsed.infoKind) setInfoKind(parsed.infoKind);
      setAttemptedPath(window.location.pathname);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  const [pendingQrTarget, setPendingQrTarget] =
    useState<QrConnectTarget | null>(() => {
      if (typeof window === "undefined") return null;
      return parseQrPayload(window.location.href);
    });
  const [profileOpen, setProfileOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareInitialPanel, setShareInitialPanel] = useState<
    "none" | "edit" | "qr"
  >("none");
  const [toolOpen, setToolOpen] = useState(false);
  const [toolTab, setToolTab] = useState<"notes" | "todo">("notes");
  const [ambientMode, setAmbientMode] = useState<AmbientMode>("off");
  const [headphonesConnected, setHeadphonesConnected] = useState(false);
  const [videoAudioOpen, setVideoAudioOpen] = useState(false);
  const [videoMuted, setVideoMuted] = useState(true);
  const [videoVolume, setVideoVolume] = useState(70);
  const bgVideoRef = useRef<HTMLVideoElement>(null);
  const [windowBlurWarning, setWindowBlurWarning] = useState(false);
  const [exitedDuringTimer, setExitedDuringTimer] = useState(false);
  const [recentPenaltyNotice, setRecentPenaltyNotice] = useState<number | null>(null);

  const requireFullscreen = store.state.profile.requireFullscreen ?? true;
  const effectiveFullscreen =
    pendingQrTarget !== null ? true : requireFullscreen ? isFullscreen : true;
  const onboardingOpen =
    effectiveFullscreen &&
    !(store.state.profile.hasCompletedOnboarding ?? false);
  const customBg = store.state.profile.customBackground ?? null;

  const unlockedAchievements = getUnlockedAchievements(
    {
      streak: store.stats.streak,
      totalHoursSpent: store.stats.totalHoursSpent,
      sessionsCount: store.state.sessions.length,
    },
    store.state.profile.manualUnlockedAchievements ?? []
  );
  const redeemedSet = new Set(store.state.profile.redeemedAchievements ?? []);
  const unredeemedAchievements = unlockedAchievements.filter(
    (a) => !redeemedSet.has(a.id)
  );
  const pendingAchievement =
    unredeemedAchievements.find((a) => a.giver === "developer") ??
    unredeemedAchievements.find((a) => a.giver === "king") ??
    null;

  const [pendingSession, setPendingSession] = useState<{
    minutes: number;
    subjectId: string | null;
    mode: TimerMode;
  } | null>(null);
  const [autoOpenSubjectAdd, setAutoOpenSubjectAdd] = useState(false);

  // Smoothly dismiss the dark preloader only after fonts, window load, and active background image are ready
  useEffect(() => {
    const preloader = document.getElementById("app-preloader");
    if (!preloader) return;

    let dismissed = false;
    const hidePreloader = () => {
      if (dismissed) return;
      dismissed = true;
      preloader.classList.add("is-hidden");
      window.setTimeout(() => {
        preloader.remove();
      }, 500);
    };

    const startTime = performance.now();
    const waitForLoad =
      document.readyState === "complete"
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            window.addEventListener("load", () => resolve(), { once: true });
          });

    const waitForFonts =
      "fonts" in document ? document.fonts.ready : Promise.resolve();

    const bgSrc =
      customBg && customBg.kind !== "video" ? customBg.url : backgroundImage;
    const waitForBg = bgSrc
      ? new Promise<void>((resolve) => {
          const img = new Image();
          img.src = bgSrc;
          if (typeof img.decode === "function") {
            img.decode().then(resolve).catch(resolve);
          } else {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          }
        })
      : Promise.resolve();

    const safetyTimeout = window.setTimeout(hidePreloader, 2500);

    Promise.all([waitForLoad, waitForFonts, waitForBg]).then(() => {
      const elapsed = performance.now() - startTime;
      const minDisplay = Math.max(0, 480 - elapsed);
      window.setTimeout(() => {
        requestAnimationFrame(() => hidePreloader());
      }, minDisplay);
    });

    return () => {
      window.clearTimeout(safetyTimeout);
    };
  }, []);

  const timer = useFocusTimer({
    onRequestConfirmation: (minutes, subjectId, sessionMode) => {
      setPendingSession({ minutes, subjectId, mode: sessionMode });
    },
    playSound: store.state.profile.playSound,
  });

  // Auto-detect connected headphones (including USB Type-C, Bluetooth, and 3.5mm)
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) {
      return;
    }
    const checkDevices = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const audioOutputs = devices.filter((d) => d.kind === "audiooutput");
        const audioInputs = devices.filter((d) => d.kind === "audioinput");
        const hasKeywordMatch = devices.some((d) => {
          const label = d.label.toLowerCase();
          return (
            label.includes("headphone") ||
            label.includes("headset") ||
            label.includes("airpod") ||
            label.includes("earphone") ||
            label.includes("buds") ||
            label.includes("bluetooth") ||
            label.includes("wireless") ||
            label.includes("type-c") ||
            label.includes("type c") ||
            label.includes("usb") ||
            label.includes("dac") ||
            label.includes("analog") ||
            label.includes("external") ||
            label.includes("anc") ||
            label.includes("sony") ||
            label.includes("bose") ||
            label.includes("jbl") ||
            label.includes("beats")
          );
        });
        const hasExternalDevice =
          audioOutputs.length > 1 ||
          audioInputs.length > 1 ||
          [...audioOutputs, ...audioInputs].some(
            (d) =>
              d.deviceId !== "" &&
              d.deviceId !== "default" &&
              d.deviceId !== "communications"
          );
        setHeadphonesConnected(hasKeywordMatch || hasExternalDevice);
      } catch {
        // Permission or API unavailable
      }
    };
    void checkDevices();
    navigator.mediaDevices.addEventListener("devicechange", checkDevices);
    window.addEventListener("focus", checkDevices);
    const poll = window.setInterval(checkDevices, 3000);
    return () => {
      navigator.mediaDevices.removeEventListener("devicechange", checkDevices);
      window.removeEventListener("focus", checkDevices);
      window.clearInterval(poll);
    };
  }, []);

  // Idle / Tab-Blur Guard: pauses active timer if window loses focus (e.g., Alt+Tab)
  useEffect(() => {
    const onBlur = () => {
      if (
        (store.state.profile.pauseOnBlur ?? true) &&
        view === "workspace" &&
        isFullscreen &&
        timer.isRunning
      ) {
        timer.pause();
        setWindowBlurWarning(true);
      }
    };
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, [isFullscreen, store.state.profile.pauseOnBlur, timer, view]);

  // Sync browser tab title with compact live timer (e.g. "Focus [24:59]") so it never truncates
  useEffect(() => {
    if (timer.isRunning) {
      document.title = `${timer.isBreak ? "Break" : "Focus"} [${timer.formattedClock}]`;
    } else {
      document.title = "Let's Do It — Stop Planning. Start Doing.";
    }
    return () => {
      document.title = "Let's Do It — Stop Planning. Start Doing.";
    };
  }, [timer.formattedClock, timer.isBreak, timer.isRunning]);

  // Sync video volume & mute state
  useEffect(() => {
    if (!bgVideoRef.current) return;
    bgVideoRef.current.volume = videoVolume / 100;
    bgVideoRef.current.muted = videoMuted;
  }, [videoVolume, videoMuted, customBg]);

  // Exit fullscreen during active timer -> pause, apply penalty, AND add penalty minutes to active timer
  const prevFullscreenRef = useRef(effectiveFullscreen);
  useEffect(() => {
    if (!effectiveFullscreen) {
      setProfileOpen(false);
      setShareOpen(false);
      setToolOpen(false);
    }
    if (
      requireFullscreen &&
      prevFullscreenRef.current &&
      !effectiveFullscreen &&
      timer.isRunning
    ) {
      timer.pause();
      const willAddToClock = timer.timerMode !== "stopwatch" && !timer.isBreak;
      const addedMins = store.recordFullscreenPenalty(willAddToClock);
      if (addedMins > 0 && willAddToClock) {
        timer.addPenaltyMinutesToClock(addedMins);
        setRecentPenaltyNotice(addedMins);
      }
      playPenaltySound(store.state.profile.playSound);
      setExitedDuringTimer(true);
    } else if (effectiveFullscreen) {
      setExitedDuringTimer(false);
    }
    prevFullscreenRef.current = effectiveFullscreen;
  }, [effectiveFullscreen, requireFullscreen, store, timer]);

  useEffect(() => {
    if (recentPenaltyNotice === null) return;
    const id = window.setTimeout(() => setRecentPenaltyNotice(null), 5000);
    return () => window.clearTimeout(id);
  }, [recentPenaltyNotice]);

  useEffect(() => {
    setAmbientSound(ambientMode);
    return () => setAmbientSound("off");
  }, [ambientMode]);

  // Global keyboard shortcuts inside workspace
  useEffect(() => {
    if (view !== "workspace" || !effectiveFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        if (timer.isRunning) timer.pause();
        else timer.start();
      } else if (e.key.toLowerCase() === "f") {
        timer.finish();
      } else if (e.key.toLowerCase() === "n") {
        setToolTab("notes");
        setToolOpen((o) => !o);
      } else if (e.key.toLowerCase() === "t") {
        setToolTab("todo");
        setToolOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFullscreen, timer, view]);

  const pageWrapperRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (view !== "workspace" || !pageWrapperRef.current) return;
    gsap.fromTo(
      pageWrapperRef.current,
      { y: 14, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.4, ease: "power3.out", clearProps: "transform" }
    );
  }, [activePage, view]);

  const cycleAmbient = () => {
    playTickSound(store.state.profile.playSound);
    setAmbientMode((prev) =>
      prev === "off" ? "brown" : prev === "brown" ? "rain" : "off"
    );
  };

  const openTool = (tab: "notes" | "todo") => {
    playTickSound(store.state.profile.playSound);
    if (toolOpen && toolTab === tab) {
      setToolOpen(false);
    } else {
      setToolTab(tab);
      setToolOpen(true);
    }
  };

  const currentPenaltyMinutes =
    store.state.penalty.lastPenaltyMinutes ||
    calculatePenaltyMinutes(store.state.targetHours);

  const labelMode = store.state.profile.sidebarLabelMode ?? "always";

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <FullscreenGate
        isFullscreen={view === "dev-ac" || effectiveFullscreen}
        hasExitedOnce={hasExitedOnce}
        exitedDuringTimer={exitedDuringTimer}
        penaltyMinutes={currentPenaltyMinutes}
        targetHours={store.state.targetHours}
        errorMessage={errorMessage}
        onEnterFullscreen={enterFullscreen}
        mode={mode}
        backgroundImage={backgroundImage}
      />

      {view === "landing" ? (
        <LandingPage
          mode={mode}
          preference={preference}
          backgroundImage={backgroundImage}
          isFullscreen={effectiveFullscreen}
          onCyclePreference={cyclePreference}
          onEnterWorkspace={() => navigateTo("workspace", "dashboard")}
          onOpenDoc={(section) => {
            setDocSection(section);
            navigateTo("docs");
          }}
          onOpenUpdates={() => navigateTo("updates")}
          onOpenInfo={(kind) => navigateTo("info", undefined, kind)}
        />
      ) : view === "docs" ? (
        <SectionDocPage
          sectionId={docSection}
          mode={mode}
          onSelectSection={setDocSection}
          onBackToLanding={() => navigateTo("landing")}
          onEnterWorkspace={() => navigateTo("workspace", "dashboard")}
        />
      ) : view === "updates" ? (
        <UpdateLogsPage
          onBackToLanding={() => navigateTo("landing")}
          onEnterWorkspace={() => navigateTo("workspace", "dashboard")}
        />
      ) : view === "info" ? (
        <InfoPage
          kind={infoKind}
          onNavigateInfo={(kind) => navigateTo("info", undefined, kind)}
          onOpenUpdates={() => navigateTo("updates")}
          onBackToLanding={() => navigateTo("landing")}
          onEnterWorkspace={() => navigateTo("workspace", "dashboard")}
        />
      ) : view === "dev-ac" ? (
        <DevAchievementsPage
          profile={store.state.profile}
          onUpdateProfile={store.updateProfile}
          onOpenWorkspaceDashboard={() => navigateTo("workspace", "dashboard")}
          onOpenShareEdit={() => {
            setShareInitialPanel("edit");
            setShareOpen(true);
          }}
        />
      ) : view === "404" ? (
        <NotFoundPage
          attemptedPath={attemptedPath}
          onNavigatePath={navigateByPath}
          onBackToLanding={() => navigateTo("landing")}
          onEnterWorkspace={() => navigateTo("workspace", "dashboard")}
        />
      ) : (
        <div
          data-snow-shake-box
          className="relative flex h-dvh w-full flex-col overflow-hidden"
        >
          {/* Adaptive Day/Night or Custom Image/GIF/Video Background */}
          <div className="pointer-events-none fixed inset-0 overflow-hidden bg-background">
            {customBg?.kind === "video" ? (
              <video
                ref={bgVideoRef}
                src={customBg.url}
                autoPlay
                loop
                muted={videoMuted}
                playsInline
                style={{
                  objectFit: customBg.fit,
                  transform: `scale(${customBg.zoom / 100})`,
                }}
                className="h-full w-full transition-transform duration-300"
              />
            ) : (
              <img
                src={customBg ? customBg.url : backgroundImage}
                alt="Workspace background"
                style={{
                  objectFit: customBg ? customBg.fit : "cover",
                  transform: `scale(${(customBg?.zoom ?? 100) / 100})`,
                }}
                className="h-full w-full transition-transform duration-300"
              />
            )}
          </div>
          <div
            className={
              mode === "night"
                ? "pointer-events-none fixed inset-0 bg-black/65"
                : "pointer-events-none fixed inset-0 bg-background/70"
            }
          />

          {/* Top Bar */}
          <header className="relative z-20 flex items-center justify-between gap-2 px-3 pt-3 pb-2 sm:px-6 sm:pt-4">
            <button
              type="button"
              data-snow-surface
              onClick={() => navigateTo("landing")}
              className="relative flex shrink-0 items-center gap-2 text-left transition-opacity hover:opacity-80 sm:gap-2.5"
              title="Back to Landing Page"
            >
              <img
                src="/lets-logo-black.png"
                alt="Let's Do It"
                className="h-5 w-auto object-contain sm:h-6"
              />
              <span className="whitespace-nowrap font-heading text-sm tracking-tight sm:text-lg">
                Let&apos;s Do It
              </span>
            </button>

            <div className="flex min-w-0 items-center gap-1 sm:gap-2.5">
              {timer.isRunning && (
                <button
                  type="button"
                  onClick={() => {
                    playTickSound(store.state.profile.playSound);
                    setActivePage("focus");
                  }}
                  title="Timer running in background — click to open Focus Mode"
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2 py-1 font-mono text-[10px] font-semibold tabular-nums transition-colors sm:gap-2 sm:rounded-full sm:px-3 sm:text-xs",
                    timer.isBreak
                      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-400"
                      : "border-primary/40 bg-primary/15 text-primary"
                  )}
                >
                  <span
                    className={cn(
                      "size-2 animate-pulse rounded-full",
                      timer.isBreak ? "bg-emerald-400" : "bg-primary"
                    )}
                  />
                  <span>
                    {timer.isBreak ? "Break" : "Focus"} [{timer.formattedClock}]
                  </span>
                </button>
              )}

              {windowBlurWarning && (
                <button
                  type="button"
                  onClick={() => setWindowBlurWarning(false)}
                  className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-500/40 bg-amber-500/15 px-2 py-1 font-mono text-[10px] text-amber-300 sm:rounded-full sm:px-3 sm:text-[11px]"
                >
                  <AlertTriangle className="size-3" />
                  <span className="hidden sm:inline">Window Focus Lost · Paused (Dismiss)</span>
                  <span className="sm:hidden">Paused</span>
                </button>
              )}

              {store.settledPenaltyNotice !== null ? (
                <span className="animate-in fade-in-0 flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-amber-500/40 bg-amber-500/15 px-2 py-1 font-mono text-[10px] text-amber-300 sm:gap-1.5 sm:px-2.5 sm:text-[11px]">
                  <AlertTriangle className="size-3 shrink-0" />
                  -{store.settledPenaltyNotice}m penalty deducted
                </span>
              ) : recentPenaltyNotice !== null ? (
                <span className="animate-in fade-in-0 flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-destructive/40 bg-destructive/15 px-2 py-1 font-mono text-[10px] text-destructive sm:gap-1.5 sm:px-2.5 sm:text-[11px]">
                  <AlertTriangle className="size-3 shrink-0" />
                  +{recentPenaltyNotice}m penalty added
                </span>
              ) : (
                store.state.penalty.totalPenaltyDebtMinutes > 0 && (
                  <button
                    type="button"
                    onClick={() => store.clearPenaltyDebt()}
                    title="Penalty debt pending — study to settle or click to dismiss"
                    className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-destructive/40 bg-destructive/15 px-2 py-1 font-mono text-[10px] text-destructive transition-opacity hover:opacity-80 sm:gap-1.5 sm:px-2.5 sm:text-[11px]"
                  >
                    <AlertTriangle className="size-3 shrink-0" />
                    +{store.state.penalty.totalPenaltyDebtMinutes}m debt
                  </button>
                )
              )}

              {/* Headphone / Ambient Soundscape Toggle (Turns blue when headphones connected) */}
              <button
                type="button"
                data-snow-round
                onClick={cycleAmbient}
                title={
                  headphonesConnected
                    ? `Headphones connected · Ambient Sound: ${ambientMode}`
                    : `No headphones detected · Ambient Sound: ${ambientMode}`
                }
                className={cn(
                  "relative flex shrink-0 items-center gap-1.5 rounded-full px-1.5 py-1.5 font-mono text-[11px] uppercase transition-colors sm:px-2.5",
                  headphonesConnected
                    ? "border border-blue-400/40 bg-blue-500/20 text-blue-400"
                    : ambientMode !== "off"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:bg-white/10 hover:text-foreground"
                )}
              >
                <Headphones className="size-3.5" />
                {ambientMode !== "off" && <span className="hidden sm:inline">{ambientMode}</span>}
              </button>

              {/* Mobile-Style Video Audio Controls (when video background is active) */}
              {customBg?.kind === "video" && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      playTickSound(store.state.profile.playSound);
                      setVideoAudioOpen((o) => !o);
                    }}
                    title="Background Video Audio Controls"
                    className={cn(
                      "rounded-full p-2 transition-colors hover:bg-white/10",
                      !videoMuted
                        ? "text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {videoMuted || videoVolume === 0 ? (
                      <VolumeX className="size-4" />
                    ) : (
                      <Volume2 className="size-4" />
                    )}
                  </button>

                  {videoAudioOpen && (
                    <div className="animate-in fade-in-0 zoom-in-95 absolute right-0 top-11 z-40 flex w-48 flex-col gap-3 rounded-2xl border border-white/15 bg-zinc-950/95 p-4 text-white shadow-2xl backdrop-blur-2xl duration-150">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-white/60">
                          Video Audio
                        </span>
                        <span className="font-mono text-xs font-semibold">
                          {videoMuted ? "Muted" : `${videoVolume}%`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={videoMuted ? 0 : videoVolume}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setVideoVolume(v);
                          setVideoMuted(v === 0);
                        }}
                        className="w-full accent-primary"
                      />
                      <button
                        type="button"
                        onClick={() => setVideoMuted((m) => !m)}
                        className="rounded-xl bg-white/10 py-1.5 font-mono text-[11px] text-white transition-colors hover:bg-white/20"
                      >
                        {videoMuted ? "Unmute Video" : "Mute Video"}
                      </button>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                data-tour="share"
                data-snow-round
                onClick={() => {
                  playTickSound(store.state.profile.playSound);
                  setShareOpen(true);
                }}
                aria-label="Share Streak"
                title="Share Streak"
                className="relative shrink-0 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground sm:p-2"
              >
                <Share2 className="size-4" />
              </button>

              <div data-tour="tools" className="flex items-center gap-0.5 sm:gap-1">
                <button
                  type="button"
                  data-snow-round
                  onClick={() => openTool("notes")}
                  aria-label="Quick Notes (N)"
                  title="Quick Notes (N)"
                  className={cn(
                    "relative shrink-0 rounded-full p-1.5 transition-colors hover:bg-white/10 sm:p-2",
                    toolOpen && toolTab === "notes"
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <StickyNote className="size-4" />
                </button>

                <button
                  type="button"
                  data-snow-round
                  onClick={() => openTool("todo")}
                  aria-label="To-Do List (T)"
                  title="To-Do List (T)"
                  className={cn(
                    "relative shrink-0 rounded-full p-1.5 transition-colors hover:bg-white/10 sm:p-2",
                    toolOpen && toolTab === "todo"
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <ListTodo className="size-4" />
                </button>
              </div>

              <button
                type="button"
                data-snow-round
                onClick={() => {
                  playTickSound(store.state.profile.playSound);
                  setProfileOpen(true);
                }}
                aria-label="Profile & Settings"
                title={store.state.profile.name}
                className="relative rounded-full p-1.5 text-foreground/85 transition-colors hover:bg-white/10 hover:text-foreground"
              >
                <UserCircle2 className="size-6" />
              </button>
            </div>
          </header>

          {/* Dot Sidebar */}
          <SideNav
            activePage={activePage}
            onSelectPage={(page) => {
              playTickSound(store.state.profile.playSound);
              navigateTo("workspace", page);
            }}
            labelMode={labelMode}
            onToggleLabelMode={() => {
              playTickSound(store.state.profile.playSound);
              store.updateProfile({
                sidebarLabelMode: labelMode === "always" ? "hover" : "always",
              });
            }}
          />

          {/* Main Responsive Stage (scrollable on mobile/tablet, locked cleanly on desktop) */}
          <main
            className={cn(
              "relative z-10 flex-1 overflow-y-auto px-3 pb-20 transition-all duration-300 lg:overflow-hidden lg:pr-4 lg:pb-4 [@media(max-height:500px)_and_(max-width:1023px)]:pl-14 [@media(max-height:500px)_and_(max-width:1023px)]:pb-4",
              labelMode === "always" ? "lg:pl-36" : "lg:pl-14"
            )}
          >
            <div ref={pageWrapperRef} className="h-full w-full">
              {activePage === "dashboard" && (
                <DashboardView
                  byDate={store.stats.byDate}
                  todayKey={store.stats.todayKey}
                  clockStyle={store.state.profile.clockStyle}
                  playSound={store.state.profile.playSound}
                  subjects={store.state.subjects}
                  onCreateSubject={store.addSubject}
                  onSaveQuickNote={store.saveQuickNoteToHistory}
                  onLogDaySession={store.logStudySession}
                  timer={timer}
                />
              )}

              {activePage === "analytics" && (
                <AnalyticsView
                  stats={store.stats}
                  subjects={store.state.subjects}
                  sessions={store.state.sessions}
                  targetHours={store.state.targetHours}
                  playSound={store.state.profile.playSound}
                  onChangeTargetHours={store.setTargetHours}
                />
              )}

              {activePage === "focus" && (
                <FocusView
                  subjects={store.state.subjects}
                  clockStyle={store.state.profile.clockStyle}
                  playSound={store.state.profile.playSound}
                  timer={timer}
                />
              )}

              {activePage === "subjects" && (
                <SubjectsView
                  subjects={store.state.subjects}
                  autoOpenAdd={autoOpenSubjectAdd}
                  onAddSubject={store.addSubject}
                  onAddTopic={store.addSubjectTopic}
                  onUpdateWeeklyGoal={store.updateSubjectWeeklyGoal}
                  onStudySubject={(id) => {
                    timer.setSelectedSubjectId(id);
                    navigateTo("workspace", "focus");
                  }}
                  onDeleteSubject={store.deleteSubject}
                />
              )}

              {activePage === "plan" && (
                <ExamPlanView
                  plans={store.state.examPlans}
                  subjects={store.state.subjects}
                  onCreatePlan={store.createExamPlan}
                  onDeletePlan={store.deleteExamPlan}
                  onCreateSubject={store.addSubject}
                  onAddBlock={store.addExamPlanBlock}
                  onUpdateBlock={store.updateExamPlanBlock}
                  onDeleteBlock={store.deleteExamPlanBlock}
                  onToggleBlock={store.toggleExamBlock}
                />
              )}

              {activePage === "engram" && (
                <EngramView
                  categories={store.state.engramCategories}
                  engrams={store.state.engrams}
                  onAddCategory={store.addEngramCategory}
                  onAddEngram={store.addEngramEntry}
                  onAdvanceStage={store.advanceEngramStage}
                />
              )}

              {activePage === "story" && (
                <StoryView playSound={store.state.profile.playSound} />
              )}
            </div>
          </main>

          {/* Session Complete Confirmation Screen */}
          <SessionCompleteOverlay
            open={pendingSession !== null}
            minutes={pendingSession?.minutes ?? 0}
            breakMinutes={timer.breakMinutes}
            initialSubjectId={pendingSession?.subjectId ?? null}
            subjects={store.state.subjects}
            playSound={store.state.profile.playSound}
            onAddSubject={store.addSubject}
            onConfirm={(subjectId, focusRating, startBreakAfter) => {
              if (pendingSession) {
                store.logStudySession(
                  pendingSession.minutes,
                  subjectId,
                  pendingSession.mode,
                  undefined,
                  undefined,
                  undefined,
                  focusRating
                );
              }
              setPendingSession(null);
              if (startBreakAfter) {
                timer.startBreak();
              }
            }}
            onDiscard={() => setPendingSession(null)}
          />

          {/* Unified Draggable, Minimizable Quick Notes & To-Do Window */}
          <FloatingWorkspaceTool
            open={toolOpen}
            activeTab={toolTab}
            onChangeTab={setToolTab}
            onClose={() => setToolOpen(false)}
            quickNotes={store.state.quickNotes}
            onChangeQuickNotes={store.setQuickNotes}
            noteHistory={store.state.quickNoteHistory ?? []}
            onSaveNoteToHistory={store.saveQuickNoteToHistory}
            onDeleteNoteFromHistory={store.deleteQuickNoteFromHistory}
            subjects={store.state.subjects}
            todos={store.state.todos ?? []}
            playSound={store.state.profile.playSound}
            onAddTodo={store.addTodo}
            onToggleTodo={store.toggleTodo}
            onDeleteTodo={store.deleteTodo}
          />

          <ProfileDialog
            open={profileOpen}
            onOpenChange={setProfileOpen}
            onDetectedQr={(target) => {
              setProfileOpen(false);
              setPendingQrTarget(target);
            }}
            profile={store.state.profile}
            targetHours={store.state.targetHours}
            onChangeTargetHours={store.setTargetHours}
            onUpdateProfile={store.updateProfile}
            timePreference={preference}
            onSetTimePreference={() => {}}
            onResetData={store.resetAllData}
            onExportBackup={store.exportBackupJson}
            onImportBackup={store.importBackupJson}
          />

          <P2PLoginModal
            target={pendingQrTarget}
            playSound={store.state.profile.playSound}
            onImportBackup={store.importBackupJson}
            onClose={() => {
              setPendingQrTarget(null);
              if (window.location.pathname === "/import") {
                window.history.replaceState({}, "", "/dashboard");
              }
            }}
          />

          <ShareStreakDialog
            open={shareOpen}
            onOpenChange={(nextOpen) => {
              setShareOpen(nextOpen);
              if (!nextOpen) setShareInitialPanel("none");
            }}
            initialPanel={shareInitialPanel}
            profile={store.state.profile}
            onUpdateProfile={store.updateProfile}
            stats={store.stats}
            sessionsCount={store.state.sessions.length}
            subjects={store.state.subjects}
            onOpenProfileData={() => setProfileOpen(true)}
            onExportBackup={store.exportBackupJson}
          />

          <SeasonalOverlay
            enabled={store.state.profile.enableSeasonalEvents ?? true}
            activePage={activePage}
          />

          {!onboardingOpen && !pendingAchievement && (
            <MotivationalCharacter
              enableSeasonalEvents={
                store.state.profile.enableSeasonalEvents ?? true
              }
            />
          )}

          {!onboardingOpen && (
            <AchievementChestOverlay
              pendingAchievement={pendingAchievement}
              playSound={store.state.profile.playSound}
              onRedeem={(achievementId, addToCard, openShareAfter) => {
                const prevRedeemed =
                  store.state.profile.redeemedAchievements ?? [];
                const nextRedeemed = prevRedeemed.includes(achievementId)
                  ? prevRedeemed
                  : [...prevRedeemed, achievementId];

                const prevEquipped =
                  store.state.profile.equippedAchievements ?? [];
                const nextEquipped =
                  addToCard && !prevEquipped.includes(achievementId)
                    ? [...prevEquipped, achievementId].slice(0, 4)
                    : prevEquipped;

                store.updateProfile({
                  redeemedAchievements: nextRedeemed,
                  equippedAchievements: nextEquipped,
                });

                if (openShareAfter) {
                  setShareInitialPanel("edit");
                  setShareOpen(true);
                }
              }}
            />
          )}

          <OnboardingTutorial
            open={onboardingOpen}
            targetHours={store.state.targetHours}
            onChangeTargetHours={store.setTargetHours}
            onSkip={() =>
              store.updateProfile({ hasCompletedOnboarding: true })
            }
            onChooseSubjects={() => {
              store.updateProfile({ hasCompletedOnboarding: true });
              setAutoOpenSubjectAdd(true);
              navigateTo("workspace", "subjects");
            }}
            onChooseStartNow={() => {
              store.updateProfile({ hasCompletedOnboarding: true });
              navigateTo("workspace", "focus");
              timer.switchMode("pomodoro");
              window.setTimeout(() => {
                timer.start();
              }, 80);
            }}
          />
        </div>
      )}
    </div>
  );
}

export default App;
