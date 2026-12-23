# Architecture Overview

**Let's Do It** is a client-side React 19 + TypeScript single-page application bundled with Vite 8 and styled with Tailwind CSS v4.

## Core Hooks

| Hook | File | Responsibility |
| :--- | :--- | :--- |
| `useStudyStore` | `src/hooks/useStudyStore.ts` | Manages all persistent study state in `localStorage` (sessions, subjects, exam plans, engrams, quick notes, note history, to-dos, profile settings, penalty debt) and derives live statistics (`stats.byDate`, streaks, averages). Supports full JSON backup export/import. |
| `useFocusTimer` | `src/hooks/useFocusTimer.ts` | Drives Stopwatch, Countdown, and Pomodoro (`25/5`, `50/10`, `90/20`) timers with automatic break cycles, live `document.title` updates (`Focus [MM:SS]`), and completion callbacks. |
| `useFullscreenGuard` | `src/hooks/useFullscreenGuard.ts` | Monitors `document.fullscreenElement`, triggers the `FullscreenGate` overlay when fullscreen is exited, and coordinates with the `fullscreenEnforced` profile toggle. |
| `useTimeOfDay` | `src/hooks/useTimeOfDay.ts` | Supplies the adaptive visual theme state and background assets. |

## Routing & Navigation (`src/App.tsx`)

The application uses History API path routing (`window.history.pushState` + `popstate`) without external router overhead:

- Landing (`/`)
- Workspace views (`/dashboard`, `/focusmode`, `/analytics`, `/subjects`, `/examplan`, `/engram`)
- Standalone documentation & info pages (`/docs`, `/how-to-use`, `/privacy`, `/terms`, `/updatelogs`)
- Unknown paths fall back to `NotFoundPage` with fuzzy route matching (`"Did you mean?"`).

## Responsive Layout Strategy

- **Desktop (`lg+`)**: Left vertical dot navigation (`SideNav`), split Calendar + Focus Timer on `/dashboard`, side-by-side panels in `ExamPlanView` and `ProfileDialog`.
- **Mobile & Tablet Portrait (`< lg`)**: `SideNav` shifts to a floating bottom dock pill; `/dashboard` shows only the interactive Calendar; `ProfileDialog` stacks into a scrollable single-column sheet.
- **Mobile Landscape (`max-height: 500px` & `max-width: 1023px`)**: `SideNav` shifts to a compact left dot rail and `FocusView` scales down clock typography to prevent vertical clipping.

## Audio & Hardware Detection (`src/lib/sound.ts`)

- Synthesizes lightweight UI click/tick and completion cues via Web Audio API (respecting `profile.playSound`).
- Detects connected audio output devices (`navigator.mediaDevices.enumerateDevices`) and highlights the headphone icon in blue when headphones are active.
