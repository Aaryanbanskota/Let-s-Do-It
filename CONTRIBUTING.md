# Contributing to Let's Do It

Thank you for your interest in contributing to **Let's Do It**!

## Development Workflow

1. **Fork & Clone** the repository:
   ```bash
   git clone https://github.com/<your-username>/Let-s-Do-It.git
   cd Let-s-Do-It
   npm install
   ```
2. **Create a feature or fix branch** from `main`:
   ```bash
   git checkout -b fix/your-change-summary
   ```
3. **Run the dev server** and test across desktop, mobile portrait, and mobile landscape viewports:
   ```bash
   npm run dev
   ```
4. **Verify before committing**:
   ```bash
   npm run lint
   npm run build
   ```
   Both commands must exit with `0` errors.

## Guidelines

- **Preserve the visual design**: Maintain the Night Mode glassmorphic palette, typography, and spacing conventions unless a design change is explicitly requested.
- **Keep components focused**: Place workspace views under `src/components/workspace/` and shared UI primitives under `src/components/ui/`.
- **Local-first**: Avoid introducing mandatory external backend calls or tracking scripts; all user data should persist cleanly in `localStorage` and remain exportable via the JSON backup schema.
- **No hardcoded fake metrics**: Every stat, streak, or chart must derive from actual `useStudyStore` state.

## Pull Requests

- Use the provided [Pull Request Template](.github/PULL_REQUEST_TEMPLATE.md).
- Include screenshots or screen recordings for UI/responsive changes.
