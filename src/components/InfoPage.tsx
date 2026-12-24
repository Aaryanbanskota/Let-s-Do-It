import { ArrowLeft, ArrowRight, FileText, HelpCircle, Shield } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export type InfoPageKind = "how-to-use" | "privacy" | "terms";

interface InfoPageProps {
  kind: InfoPageKind;
  onNavigateInfo: (kind: InfoPageKind) => void;
  onOpenUpdates: () => void;
  onBackToLanding: () => void;
  onEnterWorkspace: () => void;
}

const INFO_CONTENT: Record<
  InfoPageKind,
  {
    badge: string;
    title: string;
    subtitle: string;
    sections: { heading: string; body: string }[];
  }
> = {
  "how-to-use": {
    badge: "Guide · How to Use",
    title: "How to Use Let's Do It",
    subtitle:
      "A step-by-step guide to building unbreakable study discipline without distraction.",
    sections: [
      {
        heading: "1. Enter Fullscreen Lock-In",
        body: "By default, Let's Do It requires fullscreen mode so browser tabs and notifications stay out of sight. Exiting fullscreen while a timer is active pauses your session and adds a proportional make-up penalty. You can toggle fullscreen enforcement anytime under Profile → General.",
      },
      {
        heading: "2. Complete Onboarding & Set Your Daily Goal",
        body: "First-time visitors are guided through an interactive workspace tour to set their daily study goal (1–16 hours) and choose whether to add a Subject & Topic first or jump straight into a Pomodoro session.",
      },
      {
        heading: "3. Run Focus Mode or Log on the Calendar",
        body: "Start a Pomodoro (25/5, 50/10, 90/20), Countdown, or Stopwatch block in /focusmode or /dashboard. When a block finishes, rate your focus (1–5) and record it. You can also click Today or any future date on the calendar to log study hours and daily notes.",
      },
      {
        heading: "4. Share Study Card & P2P QR Sync",
        body: "Click Share to customize a Light or Dark Study Card with your avatar, banner, editable bio, and drag-and-drop read-only analytics, then export it as a PNG. Tap the QR icon to transfer your full profile peer-to-peer to another device (scan with your phone camera or Profile → Import Profile) with two-way device approval.",
      },
      {
        heading: "5. Plan Exams, Engram & Seasonal Events",
        body: "Use /plan for exam deadlines and /engram for spaced-repetition cycles. Enjoy Christmas, Dashain, and Halloween seasonal effects and study buddies—or toggle them anytime under Profile → Preferences.",
      },
    ],
  },
  privacy: {
    badge: "Legal · Privacy Policy",
    title: "Privacy Policy",
    subtitle:
      "Your study data belongs to you and stays local on your device by default.",
    sections: [
      {
        heading: "Local-First Storage",
        body: "Let's Do It stores your study sessions, subjects, exam plans, engrams, quick notes, to-do tasks, Share Card layout, avatar/banner uploads, and preferences locally in your browser's localStorage. We do not sell, rent, or transmit your personal study logs to third-party trackers.",
      },
      {
        heading: "Device Backups (.json)",
        body: "From Profile → Data & Backup, you can export a complete .json backup file of your workspace at any time and import it on another laptop or browser.",
      },
      {
        heading: "Peer-to-Peer QR Transfer",
        body: "When you use Share → QR or Import Profile, your workspace data is transferred directly between your two devices over an encrypted WebRTC DataChannel protected by a one-time 128-bit session token and mutual Accept/Reject prompts—without storing your data in any database.",
      },
      {
        heading: "Audio & Media Permissions",
        body: "Headphone detection uses the browser's MediaDevices API solely to check whether external audio devices are connected and highlight the headphone indicator. Custom uploaded images, GIFs, and videos remain strictly in your local browser session.",
      },
    ],
  },
  terms: {
    badge: "Legal · Terms of Service",
    title: "Terms of Service",
    subtitle:
      "Clear rules for using the Let's Do It focus and study tracking environment.",
    sections: [
      {
        heading: "Personal Accountability Tools",
        body: "Let's Do It provides fullscreen lock-in, focus timers, blur-pause guards, and proportional penalty pledges as self-accountability tools. You are in control of enabling or disabling these constraints in your settings.",
      },
      {
        heading: "Verified Study Analytics Integrity",
        body: "On your Shareable Study Card, you may freely customize your display name, bio, avatar, banner, theme (Light or Dark), and analytics layout order. Recorded study times, streaks, session counts, and subject hours remain read-only so shared cards stay authentic.",
      },
      {
        heading: "Data Ownership",
        body: "You retain 100% ownership of all notes, exam plans, subjects, and logs you create inside the application. Because data is stored locally by default, please export periodic .json backups before clearing browser data.",
      },
      {
        heading: "Service Updates",
        body: "Features and routes may evolve over time. Every release is documented transparently on the /updatelogs page.",
      },
    ],
  },
};

export function InfoPage({
  kind,
  onNavigateInfo,
  onOpenUpdates,
  onBackToLanding,
  onEnterWorkspace,
}: InfoPageProps) {
  const data = INFO_CONTENT[kind];
  const Icon =
    kind === "how-to-use"
      ? HelpCircle
      : kind === "privacy"
        ? Shield
        : FileText;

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
        <div className="flex flex-wrap gap-2 pb-8">
          <Button
            type="button"
            size="sm"
            variant={kind === "how-to-use" ? "default" : "secondary"}
            onClick={() => onNavigateInfo("how-to-use")}
            className="rounded-full text-xs"
          >
            How to Use
          </Button>
          <Button
            type="button"
            size="sm"
            variant={kind === "privacy" ? "default" : "secondary"}
            onClick={() => onNavigateInfo("privacy")}
            className="rounded-full text-xs"
          >
            Privacy Policy
          </Button>
          <Button
            type="button"
            size="sm"
            variant={kind === "terms" ? "default" : "secondary"}
            onClick={() => onNavigateInfo("terms")}
            className="rounded-full text-xs"
          >
            Terms of Service
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onOpenUpdates}
            className="rounded-full text-xs"
          >
            Update Logs
          </Button>
        </div>

        <div className="flex flex-col gap-3">
          <Badge
            variant="outline"
            className="w-fit gap-1.5 font-mono text-xs uppercase tracking-widest"
          >
            <Icon className="size-3.5" />
            {data.badge}
          </Badge>
          <h1 className="font-heading text-4xl font-normal tracking-tight sm:text-6xl">
            {data.title}
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            {data.subtitle}
          </p>
        </div>

        <Separator className="my-10" />

        <div className="flex flex-col gap-6">
          {data.sections.map((sec) => (
            <article
              key={sec.heading}
              className="rounded-2xl border border-border/60 bg-card/60 p-6 sm:p-8"
            >
              <h2 className="font-heading text-2xl font-normal">{sec.heading}</h2>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                {sec.body}
              </p>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
