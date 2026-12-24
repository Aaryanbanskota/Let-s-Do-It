export interface ProblemItem {
  number: string;
  title: string;
  description: string;
  cost: string;
}

export interface SolutionPillar {
  step: string;
  title: string;
  subtitle: string;
  description: string;
  metric: string;
}

export interface ResearchCitation {
  researcher: string;
  year: string;
  concept: string;
  finding: string;
  application: string;
}

export interface CaseStudy {
  id: string;
  persona: string;
  goal: string;
  before: string;
  after: string;
  headlineMetric: string;
  metricLabel: string;
  summary: string;
  duration: string;
}

export interface ReviewItem {
  name: string;
  initials: string;
  role: string;
  streak: string;
  quote: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const PROBLEM_ITEMS: ProblemItem[] = [
  {
    number: "01",
    title: "The Planning Trap",
    description:
      "Color-coded Notion boards, 14-tab study schedules, and endless productivity videos feel like progress. Your brain releases the reward before you open a single textbook.",
    cost: "Hours lost organizing instead of executing",
  },
  {
    number: "02",
    title: "Browser Tab Fragmentation",
    description:
      "Every visible tab, bookmark bar, and notification badge is an open exit ramp. One quick check of a message shatters deep study for the next twenty minutes.",
    cost: "Fragmented attention & shallow retention",
  },
  {
    number: "03",
    title: "Broken Promises to Yourself",
    description:
      "When you plan 6 hours and do 40 minutes, you don't just lose time—you erode self-trust. Discipline dies quietly in the gap between intention and action.",
    cost: "Guilt loop & declining consistency",
  },
];

export const SOLUTION_PILLARS: SolutionPillar[] = [
  {
    step: "01",
    title: "Fullscreen Lock-In",
    subtitle: "Zero exit ramps",
    description:
      "The moment you enter Let's Do It, the browser locks into fullscreen. Exit once, and everything pauses behind a focus gate until you commit again.",
    metric: "100% single-window immersion",
  },
  {
    step: "02",
    title: "Execution-First Study Tracking",
    subtitle: "Log blocks, not wishlists",
    description:
      "No bloated calendars or 30-field task forms. Pick one concrete study block, start the clock, and record real output completed.",
    metric: "Under 5 seconds to start a block",
  },
  {
    step: "03",
    title: "Identity Discipline Ledger",
    subtitle: "Keep the promise",
    description:
      "Every finished block compounds your daily discipline score. You don't track vague goals—you build undeniable proof of who you are becoming.",
    metric: "Daily promises kept, tracked",
  },
  {
    step: "04",
    title: "Shareable Study Cards & Buddies",
    subtitle: "Show real proof",
    description:
      "Customize a Light or Dark Study Card with your avatar, banner, and drag-and-drop read-only stats—and stay encouraged by pixel study buddies as you work.",
    metric: "Export 2x PNG · Local-first",
  },
];

export const RESEARCH_CITATIONS: ResearchCitation[] = [
  {
    researcher: "Peter Gollwitzer",
    year: "1999",
    concept: "Implementation Intentions",
    finding:
      "Goal intentions ('I want to study') fail far more often than concrete execution triggers ('When X happens, I do Y immediately').",
    application:
      "Let's Do It removes vague planning and forces a single immediate action block.",
  },
  {
    researcher: "Sophie Leroy",
    year: "2009",
    concept: "Attention Residue",
    finding:
      "Switching from Task A to Task B leaves cognitive residue behind, measurably degrading performance on the new task.",
    application:
      "Mandatory fullscreen eliminates visible tabs and parallel micro-switches.",
  },
  {
    researcher: "Gloria Mark et al.",
    year: "2008",
    concept: "Interruption Recovery Cost",
    finding:
      "After an external or self-inflicted interruption, workers take an average of 23 minutes and 15 seconds to return to the original depth.",
    application:
      "Exiting fullscreen immediately halts the workspace, making interruptions deliberate and rare.",
  },
  {
    researcher: "James Clear & BJ Fogg",
    year: "2018",
    concept: "Identity-Based Habits",
    finding:
      "Lasting discipline comes from casting small, undeniable votes for a new identity rather than chasing motivation spikes.",
    application:
      "Every completed study block is logged as a kept promise to your future self.",
  },
];

export const CASE_STUDIES: CaseStudy[] = [
  {
    id: "med-boards",
    persona: "Aarav S. — Medical Licensing Candidate",
    goal: "USMLE Step 1 Intensive (8 Weeks)",
    before: "2.1 hrs real study / 5 hrs 'planning'",
    after: "6.4 hrs tracked deep study / day",
    headlineMetric: "+205%",
    metricLabel: "Deep study output",
    duration: "8 weeks",
    summary:
      "Replaced three separate planning apps with fullscreen-locked 90-minute study blocks. Eliminated mid-session tab drifting and finished 2,400 practice questions ahead of schedule.",
  },
  {
    id: "swe-prep",
    persona: "Maya K. — Final-Year CS Student",
    goal: "Systems & Algorithms Interview Prep",
    before: "Inconsistent 2-day streaks, constant context switching",
    after: "42 consecutive days of 3+ hour blocks",
    headlineMetric: "42 Days",
    metricLabel: "Unbroken streak",
    duration: "6 weeks",
    summary:
      "Used Night Mode after evening classes. Having the fullscreen gate trigger every time she reached for Esc broke her habit of checking social feeds between problems.",
  },
  {
    id: "cfa-prep",
    persona: "Daniel R. — Financial Analyst",
    goal: "CFA Level II (Working Full-Time)",
    before: "Exhausted after work, 0.5 hrs/night",
    after: "2.5 hrs locked study before 8 AM & after 8 PM",
    headlineMetric: "310 hrs",
    metricLabel: "Verified focus logged",
    duration: "14 weeks",
    summary:
      "The Day/Night transition anchored his morning and evening routines. Tracking kept promises rather than 'to-do lists' rebuilt his confidence going into exam day.",
  },
];

export const REVIEWS: ReviewItem[] = [
  {
    name: "Rohan Mehta",
    initials: "RM",
    role: "CS Undergrad & Builder",
    streak: "34-day streak",
    quote:
      "I used to spend Sunday nights perfecting my Notion dashboard and still fail by Wednesday. The fullscreen lock felt strict for five minutes—then I realized I just studied three hours straight.",
  },
  {
    name: "Elena Vance",
    initials: "EV",
    role: "Law School 2L",
    streak: "51-day streak",
    quote:
      "When you're in Night Mode at 11 PM with the skyline behind your work, it feels like a quiet pact with yourself. No tabs, no noise, just reading cases.",
  },
  {
    name: "Tariq Al-Mansoor",
    initials: "TA",
    role: "Backend Engineer",
    streak: "27-day streak",
    quote:
      "That moment when you instinctively press Esc to check something and the lock box stops you—that single friction point saved me dozens of hours this month.",
  },
  {
    name: "Sophia Chen",
    initials: "SC",
    role: "Pre-Med Senior",
    streak: "63-day streak",
    quote:
      "Stop planning and start doing isn't just a slogan here. The whole page pushes you out of fantasy productivity and into real reps.",
  },
  {
    name: "Lucas Meyer",
    initials: "LM",
    role: "Architecture Thesis",
    streak: "19-day streak",
    quote:
      "The Day and Night shift matches my studio hours. It feels calm, deliberate, and completely free of the gamified confetti other apps throw at you.",
  },
  {
    name: "Nadia Patel",
    initials: "NP",
    role: "Data Science Grad",
    streak: "45-day streak",
    quote:
      "I stopped lying to myself about how many hours I actually studied. Seeing real completed blocks stack up changed how I view my own discipline.",
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "why-fullscreen",
    question: "Why does Let's Do It require fullscreen mode at all times?",
    answer:
      "Because half-attention is the enemy of discipline. Open browser tabs, desktop notifications, and split-screen distractions create constant attention residue. Fullscreen creates a physical and mental boundary: while you are here, you are only doing the work.",
  },
  {
    id: "exit-fullscreen",
    question: "What happens if I press Esc or exit fullscreen?",
    answer:
      "Everything pauses immediately and a focus-lock overlay appears asking you to return to fullscreen. Nothing is lost, but you cannot browse or interact with the site until you recommit to fullscreen.",
  },
  {
    id: "day-night",
    question: "How does the Day and Night background adaptation work?",
    answer:
      "We used to have day and night adaptation, but because of some problems, we only have night-only mode right now. You can still upload or select custom daylight/night backgrounds in Profile → Themes & Background, and switch between Light and Dark themes on your Shareable Study Card.",
  },
  {
    id: "qr-sync",
    question: "How do I move my profile to another device without an account?",
    answer:
      "Click Share → QR icon to generate a token-protected Peer-to-Peer QR code. Scan it with your phone's camera or from Profile → Import Profile. Both devices confirm with mutual Accept/Reject prompts before transferring your data directly via WebRTC—no database required.",
  },
  {
    id: "different-from-notion",
    question: "How is this different from Notion, Todoist, or a calendar?",
    answer:
      "Planning tools reward you for organizing tasks. Let's Do It only rewards execution. We don't give you nested folders or endless templates—we give you a locked environment to track study blocks and keep promises to yourself.",
  },
  {
    id: "who-is-it-for",
    question: "Who is Let's Do It built for?",
    answer:
      "Students preparing for high-stakes exams, self-taught developers, researchers, and anyone tired of breaking promises to themselves who wants a strict, distraction-free study & discipline system.",
  },
  {
    id: "what-next",
    question: "What is live right now and what comes next?",
    answer:
      "Everything is live: Fullscreen Focus Mode (Pomodoro, Countdown, Stopwatch), Interactive Calendar, Analytics & Heatmaps, Subjects & Topics, Exam Planner, Engram Spaced Repetition, Quick Notes & To-Do Notch, Shareable Study Cards with drag-and-drop metrics, P2P QR Profile Sync, Interactive Onboarding, Pixel Study Buddies, and Seasonal Events.",
  },
];
