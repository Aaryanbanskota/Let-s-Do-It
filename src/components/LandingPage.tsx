import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flame,
  Layers,
  Quote,
  Sparkles,
  Target,
} from "lucide-react";

import type { InfoPageKind } from "@/components/InfoPage";
import type { DocSectionId } from "@/components/SectionDocPage";
import { Navbar } from "@/components/Navbar";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  CASE_STUDIES,
  FAQ_ITEMS,
  PROBLEM_ITEMS,
  RESEARCH_CITATIONS,
  REVIEWS,
  SOLUTION_PILLARS,
} from "@/data/landingContent";
import type { TimeMode, TimePreference } from "@/hooks/useTimeOfDay";

gsap.registerPlugin(ScrollTrigger);

type LegalDoc = "how-to-use" | "privacy" | "terms" | null;

interface LandingPageProps {
  mode: TimeMode;
  preference: TimePreference;
  backgroundImage: string;
  isFullscreen: boolean;
  onCyclePreference: () => void;
  onEnterWorkspace: () => void;
  onOpenDoc: (section: DocSectionId) => void;
  onOpenUpdates: () => void;
  onOpenInfo: (kind: InfoPageKind) => void;
}

export function LandingPage({
  mode,
  preference,
  backgroundImage,
  isFullscreen,
  onCyclePreference,
  onEnterWorkspace,
  onOpenDoc,
  onOpenUpdates,
  onOpenInfo,
}: LandingPageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [legalDoc, setLegalDoc] = useState<LegalDoc>(null);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tickerFn);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!lenisRef.current) return;
    if (isFullscreen) {
      lenisRef.current.start();
    } else {
      lenisRef.current.stop();
    }
  }, [isFullscreen]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from("[data-hero-stagger]", {
        y: 36,
        opacity: 0,
        duration: 0.9,
        stagger: 0.12,
        ease: "power3.out",
        clearProps: "transform",
      });

      gsap.to("[data-hero-bg]", {
        yPercent: 18,
        ease: "none",
        scrollTrigger: {
          trigger: "#hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      const risingPages = gsap.utils.toArray<HTMLElement>("[data-rising-page]");
      risingPages.forEach((page) => {
        gsap.from(page, {
          y: 90,
          scale: 0.97,
          opacity: 0.35,
          duration: 0.95,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: page,
            start: "top 88%",
            end: "top 35%",
            toggleActions: "play none none reverse",
          },
        });

        const items = page.querySelectorAll("[data-stagger-item]");
        if (items.length > 0) {
          gsap.from(items, {
            y: 32,
            opacity: 0,
            duration: 0.7,
            stagger: 0.1,
            ease: "power2.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: page,
              start: "top 78%",
              toggleActions: "play none none reverse",
            },
          });
        }
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="relative min-h-screen bg-background text-foreground">
      <Navbar
        mode={mode}
        preference={preference}
        onCyclePreference={onCyclePreference}
        onStartDoing={onEnterWorkspace}
        onOpenDocs={() => onOpenDoc("problem")}
      />

      {/* 1. HERO SECTION */}
      <section
        id="hero"
        className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 pt-24 pb-16 sm:px-8"
      >
        <div
          data-hero-bg
          className="absolute inset-0 -top-12 -bottom-12 bg-cover bg-center transition-all duration-1000"
          style={{ backgroundImage: `url(${backgroundImage})` }}
        />
        <div
          className={
            mode === "night"
              ? "absolute inset-0 bg-gradient-to-b from-black/75 via-black/60 to-background"
              : "absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-900/50 to-background"
          }
        />

        <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center text-center text-white">
          <h1
            data-hero-stagger
            className="font-heading text-6xl font-normal leading-[0.95] tracking-tight sm:text-8xl lg:text-[7.5rem]"
          >
            Stop planning.
            <br />
            <span className="italic text-white/90">Start doing.</span>
          </h1>

          <p
            data-hero-stagger
            className="mt-7 max-w-2xl text-lg leading-relaxed text-white/85 sm:text-xl"
          >
            Track your study, build unbreakable discipline, and become the person
            you promised to be.
          </p>

          <div
            data-hero-stagger
            className="mt-10 flex flex-wrap items-center justify-center gap-4"
          >
            <Button
              size="lg"
              onClick={onEnterWorkspace}
              className="h-12 rounded-full bg-white px-8 text-base font-semibold text-slate-950 shadow-xl hover:bg-white/90"
            >
              Enter Dashboard &amp; Start Doing
              <ArrowRight data-icon="inline-end" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => lenisRef.current?.scrollTo("#problem")}
              className="h-12 rounded-full border-white/30 bg-white/10 px-8 text-base text-white backdrop-blur-md hover:bg-white/20 hover:text-white"
            >
              See Why It Works
            </Button>
          </div>

          <a
            data-hero-stagger
            href="#problem"
            className="mt-16 inline-flex flex-col items-center gap-2 font-mono text-xs uppercase tracking-widest text-white/70 transition-colors hover:text-white"
          >
            <span>Scroll to rise</span>
            <ArrowDown className="size-4 animate-bounce" />
          </a>
        </div>
      </section>

      {/* 2. THE PROBLEM WE SOLVE */}
      <section
        id="problem"
        data-rising-page
        className="relative z-10 -mt-10 rounded-t-[2rem] border-t border-border/70 bg-background px-4 py-24 shadow-[0_-24px_80px_-20px_rgba(0,0,0,0.28)] sm:rounded-t-[3rem] sm:px-8 lg:py-32"
      >
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <Badge variant="outline" className="mb-4 font-mono text-xs uppercase tracking-widest">
                The Problem We Solve
              </Badge>
              <h2 className="font-heading text-4xl font-normal tracking-tight sm:text-6xl">
                Planning feels like progress.
                <span className="text-muted-foreground"> It isn&apos;t.</span>
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              Most study apps give you more ways to organize your procrastination.
              We strip away everything except execution.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {PROBLEM_ITEMS.map((item) => (
              <Card
                key={item.number}
                data-stagger-item
                className="flex flex-col justify-between border-border/80 bg-card/80 transition-colors hover:border-foreground/30"
              >
                <CardHeader className="flex flex-col gap-3">
                  <span className="font-mono text-xs font-semibold tracking-widest text-muted-foreground">
                    PROBLEM {item.number}
                  </span>
                  <CardTitle className="font-heading text-3xl font-normal">
                    {item.title}
                  </CardTitle>
                  <CardDescription className="text-sm leading-relaxed sm:text-base">
                    {item.description}
                  </CardDescription>
                </CardHeader>
                <CardFooter className="border-t border-border/60 pt-4">
                  <span className="font-mono text-xs text-destructive">
                    Cost: {item.cost}
                  </span>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 3. HOW WE SOLVE IT + DAY/NIGHT VISUAL PROOF */}
      <section
        id="system"
        data-rising-page
        className="relative z-20 -mt-8 rounded-t-[2rem] border-t border-border/70 bg-secondary/40 px-4 py-24 shadow-[0_-24px_80px_-20px_rgba(0,0,0,0.22)] backdrop-blur-xl sm:rounded-t-[3rem] sm:px-8 lg:py-32"
      >
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <Badge variant="outline" className="mb-4 font-mono text-xs uppercase tracking-widest">
              How We Solve It
            </Badge>
            <h2 className="font-heading text-4xl font-normal tracking-tight sm:text-6xl">
              An environment that refuses to let you drift.
            </h2>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {SOLUTION_PILLARS.map((pillar) => (
              <Card
                key={pillar.step}
                data-stagger-item
                className="flex flex-col justify-between bg-card"
              >
                <CardHeader className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="font-mono text-xs">
                      {pillar.step}
                    </Badge>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      {pillar.subtitle}
                    </span>
                  </div>
                  <CardTitle className="pt-2 text-xl font-semibold tracking-tight">
                    {pillar.title}
                  </CardTitle>
                  <CardDescription className="text-sm leading-relaxed">
                    {pillar.description}
                  </CardDescription>
                </CardHeader>
                <CardFooter className="border-t border-border/60 pt-4">
                  <span className="flex items-center gap-2 font-mono text-xs text-foreground">
                    <CheckCircle2 className="size-3.5 text-primary" />
                    {pillar.metric}
                  </span>
                </CardFooter>
              </Card>
            ))}
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-2">
            <Card data-stagger-item className="overflow-hidden border-border/80 bg-card p-0">
              <div className="relative h-64 w-full overflow-hidden">
                <img
                  src="/images/background-images/bg-day.jpg"
                  alt="Daytime city street focus environment"
                  className="h-full w-full object-cover opacity-75 transition-transform duration-700 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-2 text-white">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-widest text-white/75">
                      Legacy Day Theme
                    </p>
                    <h3 className="font-heading text-2xl">Daylight Clarity</h3>
                  </div>
                  <Badge variant="outline" className="border-white/30 bg-black/50 text-white">
                    Night-Only Right Now
                  </Badge>
                </div>
              </div>
              <CardContent className="p-5 text-sm text-muted-foreground">
                We used to have day and night adaptation, but because of some
                problems, we only have night-only mode right now. You can still
                pick any custom background or generate Light &amp; Dark Share
                Cards anytime.
              </CardContent>
            </Card>

            <Card data-stagger-item className="overflow-hidden border-border/80 bg-card p-0">
              <div className="relative h-64 w-full overflow-hidden">
                <img
                  src="/images/background-images/bg-night.jpg"
                  alt="Nighttime rooftop skyline focus environment"
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-2 text-white">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-widest text-white/75">
                      Always Active
                    </p>
                    <h3 className="font-heading text-2xl">Nocturnal Lock-In</h3>
                  </div>
                  <Badge variant="secondary">Night-Only Mode</Badge>
                </div>
              </div>
              <CardContent className="p-5 text-sm text-muted-foreground">
                Low-glare nocturnal surfaces that protect your eyes and keep your
                headspace quiet—paired with seasonal atmosphere, pixel study
                buddies, and zero-flash dark loading.
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* 4. THE RESEARCH BEHIND IT */}
      <section
        id="research"
        data-rising-page
        className="relative z-30 -mt-8 rounded-t-[2rem] border-t border-border/70 bg-background px-4 py-24 shadow-[0_-24px_80px_-20px_rgba(0,0,0,0.25)] sm:rounded-t-[3rem] sm:px-8 lg:py-32"
      >
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <Badge variant="outline" className="mb-4 gap-1.5 font-mono text-xs uppercase tracking-widest">
                <BookOpen className="size-3.5" />
                Backed By Behavioral Science
              </Badge>
              <h2 className="font-heading text-4xl font-normal tracking-tight sm:text-6xl">
                Built on cognitive science, not hype.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              Every constraint in Let&apos;s Do It maps directly to peer-reviewed
              research on attention, habit formation, and execution.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-2">
            {RESEARCH_CITATIONS.map((study) => (
              <Card key={study.concept} data-stagger-item className="bg-card/90">
                <CardHeader className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary" className="font-mono text-xs">
                      {study.researcher} ({study.year})
                    </Badge>
                    <Layers className="size-4 text-muted-foreground" />
                  </div>
                  <CardTitle className="font-heading text-3xl font-normal">
                    {study.concept}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-4 text-sm leading-relaxed">
                  <p className="text-muted-foreground">{study.finding}</p>
                  <Separator />
                  <p className="font-medium text-foreground">
                    <span className="font-mono text-xs uppercase tracking-wider text-primary">
                      How we apply it:{" "}
                    </span>
                    {study.application}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 5. CASE STUDIES & PROOF */}
      <section
        id="proof"
        data-rising-page
        className="relative z-40 -mt-8 rounded-t-[2rem] border-t border-border/70 bg-secondary/40 px-4 py-24 shadow-[0_-24px_80px_-20px_rgba(0,0,0,0.25)] backdrop-blur-xl sm:rounded-t-[3rem] sm:px-8 lg:py-32"
      >
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <Badge variant="outline" className="mb-4 gap-1.5 font-mono text-xs uppercase tracking-widest">
              <Target className="size-3.5" />
              Case Studies &amp; Proof
            </Badge>
            <h2 className="font-heading text-4xl font-normal tracking-tight sm:text-6xl">
              Real hours logged. Real promises kept.
            </h2>
          </div>

          <div className="mt-14 grid gap-6 lg:grid-cols-3">
            {CASE_STUDIES.map((cs) => (
              <Card
                key={cs.id}
                data-stagger-item
                className="flex flex-col justify-between bg-card"
              >
                <CardHeader className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="font-mono text-xs">
                      {cs.duration}
                    </Badge>
                    <Flame className="size-4 text-primary" />
                  </div>
                  <div className="pt-1">
                    <p className="font-heading text-5xl font-normal tracking-tight text-foreground">
                      {cs.headlineMetric}
                    </p>
                    <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                      {cs.metricLabel}
                    </p>
                  </div>
                  <Separator />
                  <CardTitle className="text-lg font-semibold">
                    {cs.persona}
                  </CardTitle>
                  <CardDescription className="font-mono text-xs">
                    {cs.goal}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex flex-col gap-3 text-sm">
                  <div className="rounded-lg border border-border/70 bg-muted/50 p-3">
                    <p className="text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">Before:</span>{" "}
                      {cs.before}
                    </p>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      <span className="font-semibold text-primary">After:</span>{" "}
                      {cs.after}
                    </p>
                  </div>
                  <p className="leading-relaxed text-muted-foreground">
                    {cs.summary}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 6. REVIEWS */}
      <section
        id="reviews"
        data-rising-page
        className="relative z-40 -mt-8 rounded-t-[2rem] border-t border-border/70 bg-background px-4 py-24 shadow-[0_-24px_80px_-20px_rgba(0,0,0,0.25)] sm:rounded-t-[3rem] sm:px-8 lg:py-32"
      >
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <Badge variant="outline" className="mb-4 font-mono text-xs uppercase tracking-widest">
              Reviews
            </Badge>
            <h2 className="font-heading text-4xl font-normal tracking-tight sm:text-6xl">
              From chronic planners to daily finishers.
            </h2>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {REVIEWS.map((review) => (
              <Card
                key={review.name}
                data-stagger-item
                className="flex flex-col justify-between bg-card/90"
              >
                <CardHeader className="flex flex-row items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarFallback className="font-mono text-xs font-semibold">
                        {review.initials}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-sm font-semibold">
                        {review.name}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {review.role}
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    {review.streak}
                  </Badge>
                </CardHeader>

                <CardContent className="flex flex-col gap-3 pt-0">
                  <Quote className="size-4 text-muted-foreground/60" />
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    &ldquo;{review.quote}&rdquo;
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FREQUENTLY ASKED QUESTIONS (Full Section, Stacked Questions) */}
      <section
        id="faq"
        data-rising-page
        className="relative z-40 -mt-8 rounded-t-[2rem] border-t border-border/70 bg-secondary/40 px-4 py-24 shadow-[0_-24px_80px_-20px_rgba(0,0,0,0.25)] backdrop-blur-xl sm:rounded-t-[3rem] sm:px-8 lg:py-32"
      >
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <Badge variant="outline" className="mb-4 font-mono text-xs uppercase tracking-widest">
              Frequently Asked Questions
            </Badge>
            <h2 className="font-heading text-4xl font-normal tracking-tight sm:text-6xl">
              Common Questions.
            </h2>
            <p className="mt-4 text-sm text-muted-foreground sm:text-base">
              Simple answers about how Let&apos;s Do It works and why it stays strict.
            </p>
          </div>

          <Card data-stagger-item className="mt-12 bg-card px-6 py-2">
            <Accordion className="w-full">
              {FAQ_ITEMS.map((item) => (
                <AccordionItem key={item.id} value={item.id}>
                  <AccordionTrigger className="py-4 text-left text-base font-medium">
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 text-sm leading-relaxed text-muted-foreground">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Card>
        </div>
      </section>

      {/* 8. FINAL ACTION CTA + SEO SITEMAP FOOTER */}
      <section
        id="cta"
        data-rising-page
        className="relative z-40 -mt-8 overflow-hidden rounded-t-[2rem] border-t border-border/70 bg-background px-4 pt-28 pb-16 shadow-[0_-24px_80px_-20px_rgba(0,0,0,0.3)] sm:rounded-t-[3rem] sm:px-8 lg:pt-32"
      >
        <div className="mx-auto flex max-w-6xl flex-col items-center text-center">
          <Badge variant="outline" className="mb-6 gap-1.5 font-mono text-xs uppercase tracking-widest">
            <Sparkles className="size-3.5" />
            Your Next Move
          </Badge>

          <h2 className="max-w-3xl font-heading text-5xl font-normal leading-tight tracking-tight sm:text-7xl">
            Become the person you promised to be.
          </h2>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Stop planning tomorrow&apos;s version of yourself. Enter the
            workspace, lock in, and build discipline one block at a time.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Button
              size="lg"
              onClick={onEnterWorkspace}
              className="h-13 rounded-full px-10 text-base font-semibold shadow-lg"
            >
              Launch Dashboard &amp; Start Doing
              <ArrowRight data-icon="inline-end" />
            </Button>
          </div>

          <Separator className="my-16" />

          {/* SEO Sitemap Footer */}
          <footer className="w-full text-left">
            <nav
              aria-label="Footer sitemap"
              className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div className="flex flex-col gap-3">
                <span className="font-heading text-2xl text-foreground">
                  Let&apos;s Do It
                </span>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Stop planning and start doing. Fullscreen-enforced study
                  tracking, exam planning, and spaced-repetition discipline.
                </p>
                <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  {mode === "day" ? "Day Mode" : "Night Mode"} · Fullscreen Focus
                </span>
              </div>

              <div className="flex flex-col gap-2.5 text-xs">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-foreground">
                  Sitemap
                </span>
                <a href="#hero" className="text-muted-foreground hover:text-foreground">
                  Home
                </a>
                <a href="#problem" className="text-muted-foreground hover:text-foreground">
                  The Problem We Solve
                </a>
                <a href="#system" className="text-muted-foreground hover:text-foreground">
                  How It Works
                </a>
                <a href="#research" className="text-muted-foreground hover:text-foreground">
                  Behavioral Research
                </a>
                <a href="#proof" className="text-muted-foreground hover:text-foreground">
                  Case Studies
                </a>
                <a href="#reviews" className="text-muted-foreground hover:text-foreground">
                  Student Reviews
                </a>
                <a href="#faq" className="text-muted-foreground hover:text-foreground">
                  Common Questions
                </a>
              </div>

              <div className="flex flex-col gap-2.5 text-xs">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-foreground">
                  Workspace Tools
                </span>
                <button
                  type="button"
                  onClick={onEnterWorkspace}
                  className="text-left text-muted-foreground hover:text-foreground"
                >
                  Study Calendar &amp; Timer
                </button>
                <button
                  type="button"
                  onClick={onEnterWorkspace}
                  className="text-left text-muted-foreground hover:text-foreground"
                >
                  Focus Mode (Pomodoro &amp; Stopwatch)
                </button>
                <button
                  type="button"
                  onClick={onEnterWorkspace}
                  className="text-left text-muted-foreground hover:text-foreground"
                >
                  Exam Planner &amp; Subjects
                </button>
                <button
                  type="button"
                  onClick={onEnterWorkspace}
                  className="text-left text-muted-foreground hover:text-foreground"
                >
                  Engram Revision Tracker
                </button>
              </div>

              <div className="flex flex-col gap-2.5 text-xs">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-foreground">
                  Guide &amp; Legal
                </span>
                <button
                  type="button"
                  onClick={() => onOpenInfo("how-to-use")}
                  className="text-left text-muted-foreground hover:text-foreground"
                >
                  How to Use
                </button>
                <button
                  type="button"
                  onClick={() => onOpenInfo("privacy")}
                  className="text-left text-muted-foreground hover:text-foreground"
                >
                  Privacy Policy
                </button>
                <button
                  type="button"
                  onClick={() => onOpenInfo("terms")}
                  className="text-left text-muted-foreground hover:text-foreground"
                >
                  Terms of Service
                </button>
                <button
                  type="button"
                  onClick={onOpenUpdates}
                  className="text-left text-muted-foreground hover:text-foreground"
                >
                  Update Logs
                </button>
                <a
                  href="/sitemap.xml"
                  target="_blank"
                  rel="noreferrer"
                  className="text-left font-mono text-muted-foreground hover:text-foreground"
                >
                  sitemap.xml (AI &amp; SEO)
                </a>
              </div>
            </nav>

            <Separator className="my-8" />

            <div className="flex flex-col items-center justify-between gap-2 text-[11px] text-muted-foreground sm:flex-row">
              <span>© {new Date().getFullYear()} Let&apos;s Do It. All rights reserved.</span>
              <span>Built for undivided concentration.</span>
            </div>
          </footer>
        </div>
      </section>

      {/* Footer Info Dialog */}
      <Dialog open={legalDoc !== null} onOpenChange={(open) => !open && setLegalDoc(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl font-normal">
              {legalDoc === "how-to-use" && "How to Use Let's Do It"}
              {legalDoc === "privacy" && "Privacy Policy"}
              {legalDoc === "terms" && "Terms of Service"}
            </DialogTitle>
            <DialogDescription>
              {legalDoc === "how-to-use" &&
                "A quick guide to building unbreakable study discipline."}
              {legalDoc === "privacy" &&
                "How your study data, local profile, and optional cloud handle are handled."}
              {legalDoc === "terms" &&
                "Rules of the focus environment and accountability pledges."}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground">
            {legalDoc === "how-to-use" && (
              <>
                <p>
                  <strong className="text-foreground">1. Lock In:</strong> Enter
                  fullscreen to unlock the workspace. Exiting fullscreen during
                  an active timer triggers a proportional make-up penalty.
                </p>
                <p>
                  <strong className="text-foreground">2. Guided Setup &amp; Subjects:</strong>{" "}
                  Complete the quick onboarding tour to set your daily study goal,
                  then add your subjects or launch Pomodoro Focus Mode immediately.
                </p>
                <p>
                  <strong className="text-foreground">3. Share, Plan &amp; Engram:</strong>{" "}
                  Export Light or Dark Shareable Study Cards with drag-and-drop
                  analytics, map exam schedules under Plan, and run spaced recall in
                  Engram.
                </p>
              </>
            )}
            {legalDoc === "privacy" && (
              <>
                <p>
                  By default, your account is <strong className="text-foreground">Local</strong>.
                  All study sessions, subjects, exam plans, engrams, and quick
                  notes are stored locally in your browser&apos;s storage and never
                  leave your device.
                </p>
                <p>
                  If you choose to switch to a <strong className="text-foreground">Cloud Profile</strong>{" "}
                  in Profile → Data, only your chosen handle and streak summary
                  are made available for your shareable streak link.
                </p>
              </>
            )}
            {legalDoc === "terms" && (
              <>
                <p>
                  Let&apos;s Do It is a personal discipline and study tracking
                  environment. Fullscreen enforcement and focus penalties are
                  self-accountability mechanisms designed to protect your
                  attention.
                </p>
                <p>
                  You retain full ownership of all notes, plans, and study logs
                  created inside your workspace, and may reset or export your
                  local data at any time from your Profile settings.
                </p>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
