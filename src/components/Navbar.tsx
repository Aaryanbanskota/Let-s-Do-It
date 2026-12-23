import { useState } from "react";
import { Menu, X } from "lucide-react";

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
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 border-b border-border/40 bg-background/70 backdrop-blur-xl">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6"
      >
        <a
          href="#hero"
          className="flex shrink-0 items-center gap-2 text-sm font-semibold tracking-tight text-foreground sm:gap-2.5"
        >
          <img
            src="/lets-logo-black.png"
            alt="Let's Do It"
            className="h-6 w-auto object-contain sm:h-7"
          />
          <span className="whitespace-nowrap">Let&apos;s Do It</span>
        </a>

        {/* Desktop Links */}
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

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            size="sm"
            onClick={onStartDoing}
            className="px-4 text-xs font-semibold"
          >
            Start Doing
          </Button>

          {/* Mobile / Tablet Three-Bar Menu Button */}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            className="rounded-lg border border-border/50 bg-background/40 p-2 text-foreground transition-colors hover:bg-muted md:hidden"
          >
            {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile / Tablet Dropdown Menu */}
      {menuOpen && (
        <div className="animate-in fade-in-0 slide-in-from-top-2 border-t border-border/40 bg-background/95 px-6 py-4 backdrop-blur-xl duration-200 md:hidden">
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="py-1.5 text-xs font-medium uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenDocs();
              }}
              className="py-1.5 text-left text-xs font-medium uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
            >
              Documentation
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
