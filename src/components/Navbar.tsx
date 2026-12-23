import { Button } from "@/components/ui/button";
import type { TimeMode, TimePreference } from "@/hooks/useTimeOfDay";

interface NavbarProps {
  mode: TimeMode;
  preference: TimePreference;
  onCyclePreference: () => void;
  onStartDoing: () => void;
  onOpenDocs: () => void;
}

const NAV_LINKS = [
  { label: "Problem", href: "#problem" },
  { label: "System", href: "#system" },
  { label: "Research", href: "#research" },
  { label: "FAQ", href: "#faq" },
];

export function Navbar({
  onStartDoing,
  onOpenDocs,
}: NavbarProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-40 border-b border-border/40 bg-background/70 backdrop-blur-xl">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-3.5"
      >
        <a
          href="#hero"
          className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-foreground"
        >
          <img
            src="/lets-logo-black.png"
            alt="Let's Do It"
            className="h-7 w-auto object-contain"
          />
          <span>Let&apos;s Do It</span>
        </a>

        <div className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-xs font-medium uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={onOpenDocs}
            className="text-xs font-medium uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
          >
            Documentation
          </button>
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            size="sm"
            onClick={onStartDoing}
            className="px-4 text-xs font-semibold"
          >
            Start Doing
          </Button>
        </div>
      </nav>
    </header>
  );
}
