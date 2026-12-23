# Features & User Guide

## 1. Fullscreen Lock & Accountability

- **Fullscreen Enforcement**: Enabled by default in the workspace. Exiting fullscreen during an active timer pauses the session and records a proportional make-up penalty (`+Xm debt`). You can toggle fullscreen enforcement under **Profile → General**.
- **Tab-Blur Guard**: If the browser window loses focus (`window.blur`) while a timer is running, the timer pauses automatically and displays a dismissible warning in the top bar.

## 2. Focus Mode

- **Modes**: Switch between **Stopwatch**, **Countdown**, and **Pomodoro** (`25/5`, `50/10`, `90/20`).
- **Live Tab Timer**: While a focus or break session runs, the browser tab title updates live (`Focus [MM:SS]` / `Break [MM:SS]`).
- **Session Complete Overlay**: Review studied duration, assign or create a subject, rate focus quality (`1–5`), and record the session to your calendar and analytics.

## 3. Calendar, Subjects, Exam Plan & Engram

- **Calendar (`/dashboard`)**: Click today or any future date to log manual study minutes, choose a study type, attach a note, or create a new subject inline. Past days are locked to preserve historical integrity.
- **Subjects (`/subjects`)**: Manage subjects, set custom weekly hour targets, and track weekly progress bars.
- **Exam Plan (`/examplan`)**: Create exam plans with start/deadline dates, days you cannot study, and per-subject hour allocations.
- **Engram (`/engram`)**: Organize study categories and track Day-1 / spaced-repetition progress.

## 4. Floating Quick Notes & To-Do Notch

- Open via the top bar icons or keyboard shortcuts (`N` for Quick Notes, `T` for To-Do).
- Drag the header bar anywhere on desktop or mobile touchscreens (`touch-action: none` with pointer capture).
- Minimize into a compact Dynamic Island-style notch showing active counts and quick tab switching.

## 5. Profile, Custom Backgrounds & Backup

- **Custom Backgrounds**: Choose from built-in library images (`/images/...`) or upload your own image, GIF, or video. Configure `cover`/`contain` fit, zoom level, and video audio volume/mute from the top bar.
- **Local Backup**: Export your entire workspace state to a `.json` file under **Profile → Data & Backup** and import it on any other device or browser.
