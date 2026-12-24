import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface UpdateLogsPageProps {
  onBackToLanding: () => void;
  onEnterWorkspace: () => void;
}

const CHANGELOG = [
  {
    version: "v1.6.0",
    date: "Dec 24, 2026",
    title: "Peer-to-Peer QR Profile Sync & Seasonal Events",
    items: [
      "Added database-free Peer-to-Peer QR Profile Sync via WebRTC: press Share → QR icon on one device and scan with your phone camera (/import) or Profile → Import Profile on another.",
      "Added mutual-consent two-way security: 128-bit one-time QR session token, device name & location approval prompt on the sharing device, and standalone P2PLoginModal confirmation with the full Profile Card on the receiving device.",
      "Added Christmas (Dec 15 – Jan 2), Dashain (Lunar Ashwin), and Halloween (Oct 25 – Nov 3) seasonal events with falling snow that drifts onto round icons and collects at the bottom, shake-to-clear (button, mouse wiggle, phone shake, or tab switch), hidden corner decoration Easter eggs, and a Settings toggle under Profile → Preferences.",
      "Updated Landing Page & Docs to clarify Night-Only Mode right now (replacing legacy Day/Night auto-switching).",
    ],
  },
  {
    version: "v1.5.0",
    date: "Dec 24, 2026",
    title: "Shareable Study Card, Interactive Onboarding & Pixel Study Buddies",
    items: [
      "Replaced the Share dialog with a customizable Study Profile Card supporting both Dark and Light modes, custom avatar & banner, editable name & bio, read-only study analytics, drag-and-drop card layout, and 2x PNG export.",
      "Added an interactive first-time Onboarding Tutorial with spotlight highlights, directional arrows, daily study goal setup, and one-click launch into Subjects or Pomodoro Focus Mode.",
      "Added pixel-art Motivational Study Buddies that appear in the workspace on refresh and at rare intervals with preloaded images and pixel speech bubbles.",
      "Expanded Focus Mode spacing and typography, and added a zero-flash dark loading screen that waits for fonts and background assets before revealing the workspace.",
    ],
  },
  {
    version: "v1.4.0",
    date: "Dec 24, 2026",
    title: "Direct URL Shortcuts, 404 Page & Update Logs",
    items: [
      "Added direct URL routing: /focusmode, /subjects, /dashboard, /analytics, /plan, /engram, /docs, and /updatelogs.",
      "Added a custom 404 page for unknown routes with quick recovery links.",
      "Locked Cloud Account switching behind a coming-soon notice until authentication is added.",
    ],
  },
  {
    version: "v1.3.0",
    date: "Dec 23, 2026",
    title: "Night Mode Lock, Compact Tab Timer & Custom Backgrounds",
    items: [
      "Locked UI to Night Mode and updated Focus Mode layout.",
      "Improved browser tab timer to show compact live countdown: Focus [MM:SS].",
      "Added General settings tab, optional Fullscreen enforcement toggle, background image/GIF/video uploader with zoom & fit, and mobile-style Video Audio controls.",
    ],
  },
  {
    version: "v1.2.0",
    date: "Dec 23, 2026",
    title: "Deep-Work Presets, Dynamic Island Notch & Interconnected Planner",
    items: [
      "Added 25/5, 50/10, and 90/20 Deep-Work Pomodoro presets with automatic break countdowns.",
      "Added 1–5 post-session focus rating, Session Complete! confirmation, and downloadable .png Focus Receipts.",
      "Unified Quick Notes & To-Do into a draggable floating window that minimizes into an iPhone-style notch, plus saved notes history.",
      "Added continuous-scroll Documentation with sticky sidebar and live search, plus interactive Monthly Trends hover chart.",
    ],
  },
  {
    version: "v1.1.0",
    date: "Dec 23, 2026",
    title: "Workspace Launch: Calendar, Analytics, Subjects, Exam Plan & Engram",
    items: [
      "Built the collapsible Study Calendar with locked past days and Day Log modal.",
      "Added Focus Mode (Pomodoro, Countdown, Stopwatch) with proportional fullscreen-exit penalties.",
      "Added Subjects, Exam Plan with off-days calculation, Engram spaced repetition, Web Audio sounds, and .json backup export/import.",
    ],
  },
  {
    version: "v1.0.0",
    date: "Dec 23, 2026",
    title: "Landing Page & Fullscreen Gatekeeper",
    items: [
      "Launched the Let's Do It landing page with GSAP + Lenis rising-page scroll animations, behavioral research citations, case studies, reviews, and FAQ.",
      "Implemented the Fullscreen Gatekeeper for distraction-free concentration.",
    ],
  },
];

export function UpdateLogsPage({
  onBackToLanding,
  onEnterWorkspace,
}: UpdateLogsPageProps) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/50 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-6 py-3.5">
          <button
            type="button"
            onClick={onBackToLanding}
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight transition-opacity hover:opacity-80"
          >
            <img
              src="/lets-logo-black.png"
              alt="Let's Do It"
              className="h-6 w-auto object-contain"
            />
            <span>Let&apos;s Do It</span>
          </button>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBackToLanding}
              className="gap-1.5 text-xs"
            >
              <ArrowLeft className="size-3.5" />
              Home
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={onEnterWorkspace}
              className="gap-1.5 text-xs font-semibold"
            >
              Open Workspace
              <ArrowRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-12">
        <div className="flex flex-col gap-3">
          <Badge
            variant="outline"
            className="w-fit gap-1.5 font-mono text-xs uppercase tracking-widest"
          >
            <Sparkles className="size-3.5" />
            Changelog
          </Badge>
          <h1 className="font-heading text-4xl font-normal tracking-tight sm:text-6xl">
            Update Logs
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Every improvement, feature, and fix shipped to Let&apos;s Do It.
          </p>
        </div>

        <Separator className="my-10" />

        <div className="flex flex-col gap-8">
          {CHANGELOG.map((release) => (
            <article
              key={release.version}
              className="rounded-2xl border border-border/60 bg-card/60 p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="secondary" className="font-mono text-xs">
                  {release.version}
                </Badge>
                <span className="font-mono text-xs text-muted-foreground">
                  {release.date}
                </span>
              </div>

              <h2 className="mt-3 font-heading text-2xl font-normal sm:text-3xl">
                {release.title}
              </h2>

              <ul className="mt-4 flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
                {release.items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
