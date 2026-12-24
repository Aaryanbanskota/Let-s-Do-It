import { ArrowLeft, ArrowRight, Compass } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface RouteSuggestion {
  path: string;
  label: string;
}

const KNOWN_ROUTES: RouteSuggestion[] = [
  { path: "/", label: "Home" },
  { path: "/dashboard", label: "Dashboard" },
  { path: "/focusmode", label: "Focus Mode" },
  { path: "/subjects", label: "Subjects" },
  { path: "/analytics", label: "Analytics" },
  { path: "/plan", label: "Exam Plan" },
  { path: "/engram", label: "Engram" },
  { path: "/docs", label: "Documentation" },
  { path: "/updatelogs", label: "Update Logs" },
  { path: "/how-to-use", label: "How to Use" },
  { path: "/privacy", label: "Privacy Policy" },
  { path: "/terms", label: "Terms of Service" },
];

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

function findBestSuggestion(attemptedPath: string): RouteSuggestion | null {
  const clean = attemptedPath.toLowerCase().replace(/^\/+|\/+$/g, "");
  if (!clean) return null;

  let best: RouteSuggestion | null = null;
  let bestScore = Infinity;

  for (const route of KNOWN_ROUTES) {
    const target = route.path.replace(/^\/+/, "");
    if (!target) continue;
    if (target.includes(clean) || clean.includes(target)) {
      return route;
    }
    const dist = levenshtein(clean, target);
    if (dist < bestScore) {
      bestScore = dist;
      best = route;
    }
  }

  return bestScore <= 4 ? best : null;
}

interface NotFoundPageProps {
  attemptedPath: string;
  onNavigatePath: (path: string) => void;
  onBackToLanding: () => void;
  onEnterWorkspace: () => void;
}

export function NotFoundPage({
  attemptedPath,
  onNavigatePath,
  onBackToLanding,
  onEnterWorkspace,
}: NotFoundPageProps) {
  const suggestion = findBestSuggestion(attemptedPath);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-6 text-foreground">
      <div
        className="pointer-events-none fixed inset-0 bg-cover bg-center opacity-35"
        style={{ backgroundImage: "url(/images/background-images/bg-night.jpg)" }}
      />
      <div className="pointer-events-none fixed inset-0 bg-black/75 backdrop-blur-sm" />

      <div className="relative z-10 flex w-full max-w-lg flex-col items-center gap-6 rounded-3xl border border-border/70 bg-card/90 p-8 text-center shadow-2xl backdrop-blur-2xl sm:p-10">
        <Badge
          variant="secondary"
          className="gap-1.5 font-mono text-xs uppercase tracking-widest"
        >
          <Compass className="size-3.5" />
          404
        </Badge>

        <h1 className="font-heading text-5xl font-normal tracking-tight sm:text-6xl">
          404 Not Found
        </h1>

        <p className="text-sm leading-relaxed text-muted-foreground">
          The page{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
            {attemptedPath}
          </code>{" "}
          does not exist.
        </p>

        {suggestion && (
          <div className="flex w-full flex-col items-center gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-5">
            <p className="text-sm text-foreground">
              Did you mean{" "}
              <code className="rounded bg-background/60 px-1.5 py-0.5 font-mono text-xs font-semibold text-primary">
                {suggestion.path}
              </code>{" "}
              ({suggestion.label})?
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => onNavigatePath(suggestion.path)}
              className="gap-2 rounded-full"
            >
              Go to {suggestion.label}
              <ArrowRight className="size-3.5" />
            </Button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onBackToLanding}
            className="gap-2 rounded-full"
          >
            <ArrowLeft className="size-4" />
            Back to Home
          </Button>
          <Button
            type="button"
            onClick={onEnterWorkspace}
            className="gap-2 rounded-full"
          >
            Open Workspace
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
