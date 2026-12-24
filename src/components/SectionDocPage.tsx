import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  Search,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  CASE_STUDIES,
  FAQ_ITEMS,
  PROBLEM_ITEMS,
  RESEARCH_CITATIONS,
  REVIEWS,
  SOLUTION_PILLARS,
} from "@/data/landingContent";
import type { TimeMode } from "@/hooks/useTimeOfDay";
import { cn } from "@/lib/utils";

export type DocSectionId =
  | "problem"
  | "system"
  | "research"
  | "proof"
  | "reviews"
  | "faq"
  | "workspace";

interface SectionDocPageProps {
  sectionId: DocSectionId;
  mode: TimeMode;
  onSelectSection: (id: DocSectionId) => void;
  onBackToLanding: () => void;
  onEnterWorkspace: () => void;
}

const NAV_ORDER: { id: DocSectionId; num: string; label: string }[] = [
  { id: "problem", num: "01", label: "The Problem" },
  { id: "system", num: "02", label: "The System" },
  { id: "research", num: "03", label: "Research & Science" },
  { id: "proof", num: "04", label: "Case Studies" },
  { id: "reviews", num: "05", label: "Reviews" },
  { id: "faq", num: "06", label: "Common Questions" },
  { id: "workspace", num: "07", label: "Workspace Guide" },
];

export function SectionDocPage({
  sectionId,
  mode,
  onSelectSection,
  onBackToLanding,
  onEnterWorkspace,
}: SectionDocPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeId, setActiveId] = useState<DocSectionId>(sectionId);

  // Scroll to initial section if opened from a specific link
  useEffect(() => {
    const el = document.getElementById(`doc-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [sectionId]);

  // Highlight active section in sticky sidebar as user scrolls
  useEffect(() => {
    const elements = NAV_ORDER.map((n) =>
      document.getElementById(`doc-${n.id}`)
    ).filter(Boolean) as HTMLElement[];

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id.replace("doc-", "") as DocSectionId;
            setActiveId(id);
          }
        }
      },
      { rootMargin: "-20% 0px -65% 0px", threshold: 0.05 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const q = searchQuery.trim().toLowerCase();

  const filteredProblems = useMemo(
    () =>
      q
        ? PROBLEM_ITEMS.filter(
            (i) =>
              i.title.toLowerCase().includes(q) ||
              i.description.toLowerCase().includes(q)
          )
        : PROBLEM_ITEMS,
    [q]
  );

  const filteredPillars = useMemo(
    () =>
      q
        ? SOLUTION_PILLARS.filter(
            (i) =>
              i.title.toLowerCase().includes(q) ||
              i.description.toLowerCase().includes(q)
          )
        : SOLUTION_PILLARS,
    [q]
  );

  const filteredResearch = useMemo(
    () =>
      q
        ? RESEARCH_CITATIONS.filter(
            (i) =>
              i.concept.toLowerCase().includes(q) ||
              i.researcher.toLowerCase().includes(q) ||
              i.finding.toLowerCase().includes(q)
          )
        : RESEARCH_CITATIONS,
    [q]
  );

  const filteredCases = useMemo(
    () =>
      q
        ? CASE_STUDIES.filter(
            (i) =>
              i.persona.toLowerCase().includes(q) ||
              i.goal.toLowerCase().includes(q) ||
              i.summary.toLowerCase().includes(q)
          )
        : CASE_STUDIES,
    [q]
  );

  const filteredReviews = useMemo(
    () =>
      q
        ? REVIEWS.filter(
            (i) =>
              i.name.toLowerCase().includes(q) ||
              i.quote.toLowerCase().includes(q) ||
              i.role.toLowerCase().includes(q)
          )
        : REVIEWS,
    [q]
  );

  const filteredFaq = useMemo(
    () =>
      q
        ? FAQ_ITEMS.filter(
            (i) =>
              i.question.toLowerCase().includes(q) ||
              i.answer.toLowerCase().includes(q)
          )
        : FAQ_ITEMS,
    [q]
  );

  const scrollToSection = (id: DocSectionId) => {
    setActiveId(id);
    onSelectSection(id);
    const el = document.getElementById(`doc-${id}`);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Sticky Top Header with Right-Side Search Bar */}
      <header className="sticky top-0 z-30 border-b border-border/50 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBackToLanding}
              className="flex items-center gap-2.5 text-sm font-semibold tracking-tight transition-opacity hover:opacity-80"
            >
              <img
                src={mode === "day" ? "/lets-logo-white.png" : "/lets-logo-black.png"}
                alt="Let's Do It"
                className="h-6 w-auto object-contain"
              />
              <span>Let&apos;s Do It</span>
            </button>
            <Badge
              variant="secondary"
              className="hidden gap-1.5 font-mono text-[11px] uppercase tracking-wider sm:inline-flex"
            >
              <BookOpen className="size-3" />
              Documentation
            </Badge>
          </div>

          <div className="flex flex-1 items-center justify-end gap-3">
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documentation..."
                className="h-8 pl-9 text-xs"
              />
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBackToLanding}
              className="gap-1.5 text-xs"
            >
              <ArrowLeft className="size-3.5" />
              <span className="hidden sm:inline">Back</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={onEnterWorkspace}
              className="gap-1.5 text-xs font-semibold"
            >
              <span className="hidden sm:inline">Open Workspace</span>
              <ArrowRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Two-Column Continuous Scroll Layout */}
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 lg:grid-cols-[240px_1fr] lg:gap-16">
        {/* Sticky Left Sidebar Navigation */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            Contents
          </p>
          <nav
            aria-label="Documentation sections"
            className="flex flex-row gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-1 lg:pb-0"
          >
            {NAV_ORDER.map((item) => {
              const active = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className={cn(
                    "flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm transition-colors",
                    active
                      ? "bg-muted font-medium text-foreground"
                      : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  )}
                >
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {item.num}
                  </span>
                  <span>{item.label}</span>
                  {active && (
                    <ChevronRight className="ml-auto hidden size-3.5 text-primary lg:block" />
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Continuous Scrollable Documentation Content */}
        <main className="flex min-w-0 max-w-3xl flex-col gap-16">
          {/* 01. THE PROBLEM */}
          <section id="doc-problem" className="scroll-mt-24">
            <span className="font-mono text-xs uppercase tracking-widest text-primary">
              01 · The Problem
            </span>
            <h1 className="mt-2 font-heading text-4xl font-normal tracking-tight sm:text-5xl">
              Why Planning Feels Like Progress
            </h1>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Understanding the Planning Fallacy, tab fragmentation, and how
              broken daily promises erode discipline.
            </p>
            <div className="mt-6 flex flex-col gap-5">
              {filteredProblems.map((item) => (
                <article
                  key={item.number}
                  className="rounded-2xl border border-border/60 bg-card/60 p-6"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono text-xs text-muted-foreground">
                      PROBLEM {item.number}
                    </span>
                    <span className="font-mono text-xs text-destructive">
                      {item.cost}
                    </span>
                  </div>
                  <h2 className="font-heading text-2xl font-normal">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <Separator />

          {/* 02. THE SYSTEM */}
          <section id="doc-system" className="scroll-mt-24">
            <span className="font-mono text-xs uppercase tracking-widest text-primary">
              02 · The System
            </span>
            <h2 className="mt-2 font-heading text-4xl font-normal tracking-tight">
              How Let&apos;s Do It Builds Discipline
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Fullscreen Lock-In, Execution-First Tracking, Identity Streaks, and
              Night-Only Mode &amp; Custom Backgrounds.
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {filteredPillars.map((p) => (
                <article
                  key={p.step}
                  className="flex flex-col justify-between rounded-2xl border border-border/60 bg-card/60 p-6"
                >
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <Badge variant="secondary" className="font-mono text-xs">
                        {p.step}
                      </Badge>
                      <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                        {p.subtitle}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold">{p.title}</h3>
                    <p className="mt-2 text-sm leading-7 text-muted-foreground">
                      {p.description}
                    </p>
                  </div>
                  <p className="mt-4 border-t border-border/50 pt-3 font-mono text-xs text-primary">
                    {p.metric}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <Separator />

          {/* 03. RESEARCH & SCIENCE */}
          <section id="doc-research" className="scroll-mt-24">
            <span className="font-mono text-xs uppercase tracking-widest text-primary">
              03 · Research &amp; Science
            </span>
            <h2 className="mt-2 font-heading text-4xl font-normal tracking-tight">
              The Research Behind Every Constraint
            </h2>
            <div className="mt-6 flex flex-col gap-5">
              {filteredResearch.map((r) => (
                <article
                  key={r.concept}
                  className="rounded-2xl border border-border/60 bg-card/60 p-6"
                >
                  <Badge variant="secondary" className="mb-3 font-mono text-xs">
                    {r.researcher} ({r.year})
                  </Badge>
                  <h3 className="font-heading text-2xl font-normal">
                    {r.concept}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">
                    <strong className="text-foreground">Finding: </strong>
                    {r.finding}
                  </p>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    <strong className="text-primary">Application: </strong>
                    {r.application}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <Separator />

          {/* 04. CASE STUDIES */}
          <section id="doc-proof" className="scroll-mt-24">
            <span className="font-mono text-xs uppercase tracking-widest text-primary">
              04 · Case Studies
            </span>
            <h2 className="mt-2 font-heading text-4xl font-normal tracking-tight">
              Measured Study Transformations
            </h2>
            <div className="mt-6 flex flex-col gap-5">
              {filteredCases.map((cs) => (
                <article
                  key={cs.id}
                  className="rounded-2xl border border-border/60 bg-card/60 p-6"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold">{cs.persona}</h3>
                    <Badge variant="secondary" className="font-mono text-xs">
                      {cs.headlineMetric} {cs.metricLabel}
                    </Badge>
                  </div>
                  <p className="font-mono text-xs text-muted-foreground">
                    {cs.goal} · {cs.duration}
                  </p>
                  <div className="my-4 rounded-xl border border-border/50 bg-muted/30 p-4 text-xs">
                    <p>
                      <strong>Before:</strong> {cs.before}
                    </p>
                    <p className="mt-1 text-primary">
                      <strong>After:</strong> {cs.after}
                    </p>
                  </div>
                  <p className="text-sm leading-7 text-muted-foreground">
                    {cs.summary}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <Separator />

          {/* 05. REVIEWS */}
          <section id="doc-reviews" className="scroll-mt-24">
            <span className="font-mono text-xs uppercase tracking-widest text-primary">
              05 · Reviews
            </span>
            <h2 className="mt-2 font-heading text-4xl font-normal tracking-tight">
              Stories From Daily Finishers
            </h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {filteredReviews.map((rev) => (
                <article
                  key={rev.name}
                  className="flex flex-col justify-between rounded-2xl border border-border/60 bg-card/60 p-6"
                >
                  <p className="text-sm leading-7 text-muted-foreground">
                    &ldquo;{rev.quote}&rdquo;
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-border/50 pt-3">
                    <div>
                      <p className="text-sm font-semibold">{rev.name}</p>
                      <p className="text-xs text-muted-foreground">{rev.role}</p>
                    </div>
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      {rev.streak}
                    </Badge>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <Separator />

          {/* 06. FAQ */}
          <section id="doc-faq" className="scroll-mt-24">
            <span className="font-mono text-xs uppercase tracking-widest text-primary">
              06 · Common Questions
            </span>
            <h2 className="mt-2 font-heading text-4xl font-normal tracking-tight">
              Frequently Asked Questions
            </h2>
            <div className="mt-6 flex flex-col gap-5">
              {filteredFaq.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-border/60 bg-card/60 p-6"
                >
                  <h3 className="text-base font-semibold">{item.question}</h3>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    {item.answer}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <Separator />

          {/* 07. WORKSPACE GUIDE (Up-to-Date Feature Reference) */}
          <section id="doc-workspace" className="scroll-mt-24 pb-16">
            <span className="font-mono text-xs uppercase tracking-widest text-primary">
              07 · Workspace Guide
            </span>
            <h2 className="mt-2 font-heading text-4xl font-normal tracking-tight">
              Complete Workspace &amp; Feature Reference
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Everything inside the Let&apos;s Do It workspace and how the tools
              connect together.
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {[
                {
                  title: "Calendar & Day Logging",
                  desc: "Half-screen calendar with locked past days. Click today or any future date to log hours/minutes via keyboard or steppers, pick a study mode, create or select a subject inline, and save a daily note.",
                },
                {
                  title: "Focus Mode & Deep-Work Presets",
                  desc: "Includes Pomodoro (25/5, 50/10, 90/20 presets + automatic break countdowns), Countdown, and Stopwatch. Finishing a block opens the Session Complete! confirmation with 1–5 focus rating.",
                },
                {
                  title: "Fullscreen & Blur Accountability",
                  desc: "Optional forceful fullscreen lock-in (can be toggled in Profile → General) with proportional penalty minutes added to active timers, plus automatic pause on window blur.",
                },
                {
                  title: "Subjects & Exam Plans",
                  desc: "Create subjects with optional weekly goal bars and topics. In Exam Plan, set your exam deadline and off-days, assign subject blocks, edit block times, or remove blocks from a plan.",
                },
                {
                  title: "Engram Spaced Repetition",
                  desc: "Organize revision sequences by category folders and track recall across START, +1 DAY, +1 WEEK, +1 MONTH, and +3 MONTHS.",
                },
                {
                  title: "Dynamic Island Quick Notes & To-Do",
                  desc: "Unified draggable floating window with Quick Notes (subject-tagged + saved history) and To-Do list. Minimizes into an iPhone-style notch pill.",
                },
                {
                  title: "Custom Backgrounds & Video Audio",
                  desc: "Pick from the built-in image library or upload your own image, animated GIF, or looping video with Fit/Zoom controls and a mobile-style Video Audio controller.",
                },
                {
                  title: "Audio, Backups & Receipts",
                  desc: "Auto-detects connected headphones (turning the icon blue), synthesizes Brown Noise / Soft Rain, exports/imports full .json backups, and downloads .png Focus Receipts.",
                },
              ].map((feat) => (
                <article
                  key={feat.title}
                  className="rounded-2xl border border-border/60 bg-card/60 p-6"
                >
                  <h3 className="text-base font-semibold">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    {feat.desc}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
