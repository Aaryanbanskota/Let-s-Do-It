<div align="center">

<img src="public/lets-logo-black.png" alt="Let's Do It Logo" width="64" />

# Let's Do It

### **Stop Planning. Start Doing.**

A distraction-free, fullscreen-enforced study tracker and deep-work workspace built to turn intention into measurable daily execution.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.1-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

[Preview](#-preview) · [Features](#-features) · [Routes & Shortcuts](#-routes--keyboard-shortcuts) · [Getting Started](#-getting-started) · [Documentation](#-documentation) · [Contributing](CONTRIBUTING.md)

</div>

---

## 🖼️ Preview

<div align="center">
  <img src="docs/screenshots/share-card.png" alt="Let's Do It Shareable Study Card" width="380" />
  <br />
  <sub><b>Shareable Study Profile Card</b> — Dark &amp; Light modes, custom avatar &amp; banner, drag-and-drop read-only analytics, and 2x PNG export.</sub>
</div>

---

## Philosophy

Most productivity apps reward you for organizing—folders, tags, color-coded templates—before you do a single minute of real work. **Let's Do It** strips away the escape hatches:

- **Fullscreen Lock-In**: Optional strict fullscreen enforcement pauses active timers on exit and logs a proportional make-up debt penalty.
- **Tab-Blur Guard**: Detects `window.blur` (such as switching windows) while a timer is running and pauses automatically.
- **Zero-Flash Dark Experience (Night-Only Mode)**: We used to have Day/Night adaptation, but right now the app runs in Night-Only Mode with an instant dark preloader that waits for fonts and background assets before revealing the workspace.
- **Database-Free P2P QR Sync**: Transfer your entire profile and study history between devices across any network or region over WebRTC (`peerjs`), protected by a one-time 128-bit QR token and mutual Accept/Reject approval prompts.
- **Local-First & Private**: Zero accounts required. Everything lives in your browser's `localStorage` with instant `.json` backup export/import and P2P QR sync.

---

## ✨ Features

| Area | Capabilities |
| :--- | :--- |
| **Interactive Onboarding** | First-time visitors receive a guided spotlight tour with directional arrows, daily study goal setup (`1–16h`), and a one-click choice to add a Subject & Topic or start a Pomodoro session immediately. |
| **Interactive Calendar** | Monthly calendar view with daily logged minutes, click-to-log hours/minutes, study type selector, inline subject creation, and past-day protection. |
| **Focus Mode** | Spacious timer stage with Stopwatch, Countdown, and one-click Pomodoro presets (`25/5`, `50/10`, `90/20`), automatic break transitions, live browser tab timer (`Focus [MM:SS]`), and post-session 1–5 focus quality rating. |
| **Shareable Study Card** | Customize a **Dark** or **Light** Study Profile Card with your own avatar, banner, name, and bio. Drag and drop live **read-only** analytics (`Today`, `Total Studied`, `Day Streak`, `Daily Avg`, `Daily Target`, `Sessions`, `Subjects Studied`) and export as a crisp 2x PNG. |
| **P2P QR Profile Sync** | Tap **Share → QR** to generate a token-protected QR code (`${origin}/import?peer=...&token=...`). Scan with your phone's default camera or **Profile → Import Profile** (`jsqr`). Both devices confirm with mutual Accept/Reject prompts (showing device name & location) before syncing over WebRTC. |
| **Seasonal Events & Snow** | Automatic **Christmas** (`Dec 15 – Jan 2`), **Dashain** (Lunar Ashwin), and **Halloween** (`Oct 25 – Nov 3`) events with falling snow that settles on round icons and collects at the bottom, shake-to-clear (button, mouse wiggle, phone shake, or tab switch), hidden corner decoration Easter eggs, and a Settings toggle. |
| **Pixel Study Buddies** | Preloaded pixel-art characters appear in the workspace on refresh and at rare intervals with motivational study quotes in a pixel speech bubble. |
| **Analytics** | Total hours, daily average, weekly growth, streak counter, Monthly Trends chart, and Annual Activity heatmap. |
| **Subjects & Topics** | Create subjects with custom weekly hour targets, nested topics, and one-click Study launch. |
| **Exam Plan** | Set exam deadlines, exclude days you cannot study, assign subjects with target hours, and track daily required pace. |
| **Engram** | Category-based spaced-repetition tracker (`START`, `+1 DAY`, `+1 WEEK`, `+1 MONTH`, `+3 MONTHS`) for long-term retention. |
| **Quick Notes & To-Do Notch** | Unified floating window that morphs into a draggable Dynamic Island-style notch (touch-supported on mobile), complete with subject-filtered note history. |
| **Audio & Backgrounds** | Ambient focus soundscapes with automatic headphone detection, plus built-in (`public/images/background-images/`) and custom image, GIF, or video backgrounds with zoom/fit and video audio controls. |
| **Mobile, Tablet & Landscape** | Fully responsive across desktop, mobile portrait, and mobile landscape with a bottom dock / compact rail and dedicated mobile views. |

---

## 🧭 Routes & Keyboard Shortcuts

### Direct URL Routes

| Route | Destination |
| :--- | :--- |
| `/` | Landing page (GSAP + Lenis scroll-triggered showcase) |
| `/dashboard` | Calendar & Quick Focus split view (Calendar-only on mobile/tablet) |
| `/focusmode` | Spacious Focus Mode timer |
| `/analytics` | Overview, Monthly Trends & Annual Heatmap |
| `/subjects` | Subject list, topics & weekly goal progress |
| `/examplan` | Exam planning & deadline pace tracker |
| `/engram` | Engram spaced-repetition tracker |
| `/import` | Direct P2P QR login & profile import handler |
| `/docs` | Sticky-sidebar Documentation with live search |
| `/how-to-use`, `/privacy`, `/terms`, `/updatelogs` | Dedicated guide, legal, and changelog pages |

Unknown paths render a **404 Not Found** page with fuzzy-matched `"Did you mean?"` route suggestions.

### Workspace Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Space` | Start / Pause the active Focus timer |
| `N` | Toggle floating Quick Notes |
| `T` | Toggle floating To-Do list |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** `20+`
- **npm** `10+`

### Installation & Local Development

```bash
# 1. Clone the repository
git clone https://github.com/Aaryanbanskota/Let-s-Do-It.git
cd Let-s-Do-It

# 2. Install dependencies
npm install

# 3. Start the Vite development server
npm run dev
```

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Vite dev server (`http://localhost:5173`) |
| `npm run build` | Type-check (`tsc -b`) and build production bundle into `dist/` |
| `npm run lint` | Run `oxlint` across the codebase |
| `npm run preview` | Preview the production build locally |

---

## 📁 Project Structure

```text
├── .github/                 # CI workflow, issue templates, and PR template
├── docs/                    # Architecture, feature guide, deployment docs, and screenshots
├── public/
│   ├── images/
│   │   ├── background-images/ # Built-in workspace & banner backgrounds
│   │   └── character/       # Transparent pixel-art motivational study buddies
│   ├── lets-logo-black.png
│   ├── lets-logo-white.png
│   └── ...                  # Favicons, sitemap.xml, robots.txt
├── src/
│   ├── components/
│   │   ├── ui/              # Reusable shadcn/ui & Base UI primitives
│   │   ├── workspace/       # Dashboard, Focus, Analytics, Subjects, Exam Plan, Engram,
│   │   │                    # ShareProfileCard, ShareStreakDialog, P2PLoginModal, QrScannerBox,
│   │   │                    # OnboardingTutorial, MotivationalCharacter, SeasonalOverlay, ProfileDialog
│   │   ├── LandingPage.tsx  # Animated landing experience
│   │   ├── Navbar.tsx       # Responsive top navigation bar
│   │   ├── FullscreenGate.tsx
│   │   ├── SectionDocPage.tsx
│   │   ├── InfoPage.tsx
│   │   ├── UpdateLogsPage.tsx
│   │   └── NotFoundPage.tsx
│   ├── data/                # Landing page copy & research references
│   ├── hooks/               # useStudyStore, useFocusTimer, useFullscreenGuard, useTimeOfDay
│   ├── lib/                 # Web Audio sound synthesis, seasonalEvents, p2pProfileSync & utils
│   ├── types/               # TypeScript domain models
│   └── App.tsx              # Root router, preloader dismissal, shortcuts & workspace shell
├── index.html               # Dark preloader & root mount
├── netlify.toml             # Netlify SPA build & redirect configuration
└── package.json
```

---

## 📚 Documentation

- [Architecture & State Management](docs/ARCHITECTURE.md)
- [Features & User Guide](docs/FEATURES.md)
- [Deployment & SEO Guide](docs/DEPLOYMENT.md)
- [Contributing Guidelines](CONTRIBUTING.md)

---

## 🤝 Contributing

Contributions, bug reports, and feature ideas are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

Copyright (c) 2026 **Aaryan Banskota**
