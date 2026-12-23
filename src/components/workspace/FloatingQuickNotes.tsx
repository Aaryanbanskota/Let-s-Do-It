import { useEffect, useRef, useState } from "react";
import { GripHorizontal, Maximize2, Minus, X } from "lucide-react";

import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface FloatingQuickNotesProps {
  open: boolean;
  onClose: () => void;
  value: string;
  onChange: (val: string) => void;
}

/**
 * Draggable, minimizable floating Quick Notes window.
 * Users can drag it anywhere, minimize it to a compact bar, and keep it open while studying.
 */
export function FloatingQuickNotes({
  open,
  onClose,
  value,
  onChange,
}: FloatingQuickNotesProps) {
  const [minimized, setMinimized] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number }>(() => ({
    x: typeof window !== "undefined" ? Math.max(24, window.innerWidth - 380) : 400,
    y: typeof window !== "undefined" ? Math.max(80, window.innerHeight - 360) : 240,
  }));

  const draggingRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - draggingRef.current.startX;
      const dy = e.clientY - draggingRef.current.startY;
      const nextX = Math.min(
        window.innerWidth - 200,
        Math.max(12, draggingRef.current.origX + dx)
      );
      const nextY = Math.min(
        window.innerHeight - 56,
        Math.max(12, draggingRef.current.origY + dy)
      );
      setPos({ x: nextX, y: nextY });
    };

    const onUp = () => {
      draggingRef.current = null;
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  if (!open) return null;

  return (
    <div
      style={{ left: pos.x, top: pos.y }}
      className={cn(
        "fixed z-40 flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card/95 shadow-2xl backdrop-blur-xl transition-[width] duration-200",
        minimized ? "w-64" : "w-80 sm:w-96"
      )}
    >
      {/* Draggable Header Bar */}
      <div
        onPointerDown={(e) => {
          draggingRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            origX: pos.x,
            origY: pos.y,
          };
        }}
        className="flex cursor-grab items-center justify-between border-b border-border/50 bg-muted/40 px-3.5 py-2.5 select-none active:cursor-grabbing"
      >
        <div className="flex items-center gap-2 text-xs font-semibold">
          <GripHorizontal className="size-3.5 text-muted-foreground" />
          <span>Quick Notes</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            aria-label={minimized ? "Expand quick notes" : "Minimize quick notes"}
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {minimized ? (
              <Maximize2 className="size-3.5" />
            ) : (
              <Minus className="size-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick notes"
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>

      {!minimized && (
        <div className="p-3">
          <Textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Write a quick note, formula, or reminder..."
            className="min-h-44 resize-none border-0 bg-transparent p-1 text-sm focus-visible:ring-0"
          />
        </div>
      )}
    </div>
  );
}
