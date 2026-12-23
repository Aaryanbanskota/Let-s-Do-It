import { Eye, EyeOff } from "lucide-react";

import { cn } from "@/lib/utils";
import type { AppPage, SidebarLabelMode } from "@/types/app";

interface SideNavProps {
  activePage: AppPage;
  onSelectPage: (page: AppPage) => void;
  labelMode: SidebarLabelMode;
  onToggleLabelMode: () => void;
}

const NAV_ITEMS: { id: AppPage; label: string }[] = [
  { id: "dashboard", label: "Calendar" },
  { id: "analytics", label: "Analytics" },
  { id: "focus", label: "Focus Mode" },
  { id: "subjects", label: "Subjects" },
  { id: "plan", label: "Exam Plan" },
  { id: "engram", label: "Engram" },
];

/**
 * Dot sidebar with text labels next to each dot.
 * Supports "always" (show without hover) and "hover" (show on hover) modes.
 */
export function SideNav({
  activePage,
  onSelectPage,
  labelMode,
  onToggleLabelMode,
}: SideNavProps) {
  const alwaysShow = labelMode === "always";

  return (
    <aside
      aria-label="Mode switcher"
      className="fixed left-5 top-1/2 z-30 flex -translate-y-1/2 flex-col items-start gap-3"
    >
      {NAV_ITEMS.map((item) => {
        const isActive = activePage === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectPage(item.id)}
            aria-label={item.label}
            className="group flex items-center gap-3 py-1 focus:outline-none"
          >
            <span
              className={cn(
                "block shrink-0 rounded-full transition-all duration-300",
                isActive
                  ? "size-3 bg-primary shadow-[0_0_12px_rgba(255,255,255,0.75)] scale-110"
                  : "size-2 bg-foreground/45 group-hover:size-2.5 group-hover:bg-foreground/90"
              )}
            />
            <span
              className={cn(
                "whitespace-nowrap font-mono text-[11px] uppercase tracking-widest transition-all duration-300",
                alwaysShow
                  ? isActive
                    ? "translate-x-0 opacity-100 font-semibold text-foreground"
                    : "translate-x-0 opacity-70 text-muted-foreground group-hover:opacity-100 group-hover:text-foreground"
                  : isActive
                    ? "pointer-events-none translate-x-0 opacity-0 group-hover:opacity-100 font-semibold text-foreground"
                    : "pointer-events-none -translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-95 text-muted-foreground"
              )}
            >
              {item.label}
            </span>
          </button>
        );
      })}

      <button
        type="button"
        onClick={onToggleLabelMode}
        title={
          alwaysShow
            ? "Labels: Always visible (click to show on hover)"
            : "Labels: Show on hover (click to always show)"
        }
        className="mt-2 flex items-center gap-2 py-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground/70 transition-colors hover:text-foreground"
      >
        {alwaysShow ? (
          <Eye className="size-3.5" />
        ) : (
          <EyeOff className="size-3.5" />
        )}
        {alwaysShow && <span>Labels</span>}
      </button>
    </aside>
  );
}
