import { ArrowLeft, ArrowRight, Compass } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface NotFoundPageProps {
  attemptedPath: string;
  onBackToLanding: () => void;
  onEnterWorkspace: () => void;
}

export function NotFoundPage({
  attemptedPath,
  onBackToLanding,
  onEnterWorkspace,
}: NotFoundPageProps) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-6 text-foreground">
      <div
        className="pointer-events-none fixed inset-0 bg-cover bg-center opacity-35"
        style={{ backgroundImage: "url(/images/bg-night.jpg)" }}
      />
      <div className="pointer-events-none fixed inset-0 bg-black/70 backdrop-blur-sm" />

      <div className="relative z-10 flex w-full max-w-lg flex-col items-center gap-6 rounded-3xl border border-border/70 bg-card/90 p-8 text-center shadow-2xl backdrop-blur-2xl sm:p-10">
        <Badge
          variant="secondary"
          className="gap-1.5 font-mono text-xs uppercase tracking-widest"
        >
          <Compass className="size-3.5" />
          Error 404
        </Badge>

        <h1 className="font-heading text-5xl font-normal tracking-tight sm:text-6xl">
          404 — You have been lost.
        </h1>

        <p className="text-sm leading-relaxed text-muted-foreground">
          The page{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
            {attemptedPath}
          </code>{" "}
          does not exist. Return home or jump straight into your focus workspace.
        </p>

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
