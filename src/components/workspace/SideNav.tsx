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
  { id: "story", label: "Story" },
];

/**
 * Responsive dot sidebar:
 * - Desktop (lg+): vertical left dot rail with labels
 * - Mobile/Tablet Portrait: floating bottom dock pill
 * - Mobile Landscape (max-h-500px): compact left dot rail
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
      data-tour="sidebar"
      aria-label="Mode switcher"
      className={cn(
        "fixed z-30 flex transition-all duration-300",
        // Desktop vertical rail
        "lg:left-5 lg:top-1/2 lg:-translate-y-1/2 lg:translate-x-0 lg:bottom-auto lg:flex-col lg:items-start lg:gap-3 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none",
        // Mobile / Tablet bottom dock (portrait)
        "bottom-3 left-1/2 -translate-x-1/2 flex-row items-center gap-4 rounded-full border border-white/15 bg-zinc-950/90 px-4 py-2.5 shadow-2xl backdrop-blur-xl max-w-[calc(100vw-1.5rem)] overflow-x-auto",
        // Mobile Landscape: shift back to compact left dot rail
        "[@media(max-height:500px)_and_(max-width:1023px)]:bottom-auto [@media(max-height:500px)_and_(max-width:1023px)]:left-3 [@media(max-height:500px)_and_(max-width:1023px)]:top-1/2 [@media(max-height:500px)_and_(max-width:1023px)]:-translate-y-1/2 [@media(max-height:500px)_and_(max-width:1023px)]:translate-x-0 [@media(max-height:500px)_and_(max-width:1023px)]:flex-col [@media(max-height:500px)_and_(max-width:1023px)]:gap-2.5 [@media(max-height:500px)_and_(max-width:1023px)]:rounded-2xl [@media(max-height:500px)_and_(max-width:1023px)]:px-2.5 [@media(max-height:500px)_and_(max-width:1023px)]:py-3"
      )}
    >
      {NAV_ITEMS.map((item) => {
        const isActive = activePage === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectPage(item.id)}
            aria-label={item.label}
            className="group relative flex shrink-0 items-center gap-2 py-1 focus:outline-none lg:gap-3"
          >
            <span
              data-snow-round
              className={cn(
                "relative block shrink-0 rounded-full transition-all duration-300",
                isActive
                  ? "size-2.5 bg-primary shadow-[0_0_12px_rgba(255,255,255,0.75)] scale-110 lg:size-3"
                  : "size-2 bg-foreground/45 group-hover:size-2.5 group-hover:bg-foreground/90"
              )}
            />
            <span
              className={cn(
                "whitespace-nowrap font-mono text-[10px] uppercase tracking-widest transition-all duration-300 lg:text-[11px]",
                // On mobile/tablet portrait show active label or compact labels; on desktop follow alwaysShow
                "lg:block",
                alwaysShow
                  ? isActive
                    ? "translate-x-0 opacity-100 font-semibold text-foreground"
                    : "hidden sm:inline translate-x-0 opacity-70 text-muted-foreground group-hover:opacity-100 group-hover:text-foreground"
                  : isActive
                    ? "lg:pointer-events-none lg:translate-x-0 lg:opacity-0 lg:group-hover:opacity-100 font-semibold text-foreground"
                    : "hidden lg:inline lg:pointer-events-none lg:-translate-x-2 lg:opacity-0 lg:group-hover:translate-x-0 lg:group-hover:opacity-95 text-muted-foreground"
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
        className="mt-0 hidden items-center gap-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground/70 transition-colors hover:text-foreground lg:mt-2 lg:flex"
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
