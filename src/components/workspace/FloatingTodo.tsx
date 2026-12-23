import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Circle,
  GripHorizontal,
  Maximize2,
  Minus,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { playTickSound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type { TodoItem } from "@/types/app";

interface FloatingTodoProps {
  open: boolean;
  onClose: () => void;
  todos: TodoItem[];
  playSound: boolean;
  onAddTodo: (text: string) => void;
  onToggleTodo: (id: string) => void;
  onDeleteTodo: (id: string) => void;
}

/**
 * Draggable, minimizable floating To-Do window.
 */
export function FloatingTodo({
  open,
  onClose,
  todos,
  playSound,
  onAddTodo,
  onToggleTodo,
  onDeleteTodo,
}: FloatingTodoProps) {
  const [minimized, setMinimized] = useState(false);
  const [draft, setDraft] = useState("");
  const [pos, setPos] = useState<{ x: number; y: number }>(() => ({
    x: typeof window !== "undefined" ? Math.max(24, window.innerWidth - 760) : 180,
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    playTickSound(playSound);
    onAddTodo(draft);
    setDraft("");
  };

  return (
    <div
      style={{ left: pos.x, top: pos.y }}
      className={cn(
        "fixed z-40 flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card/95 shadow-2xl backdrop-blur-xl transition-[width] duration-200",
        minimized ? "w-64" : "w-80 sm:w-96"
      )}
    >
      {/* Draggable Header */}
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
          <span>To-Do ({todos.filter((t) => !t.done).length})</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            aria-label={minimized ? "Expand to-do" : "Minimize to-do"}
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
            aria-label="Close to-do"
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>

      {!minimized && (
        <div className="flex flex-col gap-3 p-3.5">
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Add a task..."
              className="h-8 text-xs"
            />
            <button
              type="submit"
              aria-label="Add task"
              className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Plus className="size-3.5" />
            </button>
          </form>

          <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto">
            {todos.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                No tasks yet. Add one above.
              </p>
            ) : (
              todos.map((item) => (
                <div
                  key={item.id}
                  className="group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/50"
                >
                  <button
                    type="button"
                    onClick={() => {
                      playTickSound(playSound);
                      onToggleTodo(item.id);
                    }}
                    className="flex flex-1 items-center gap-2 text-left"
                  >
                    {item.done ? (
                      <CheckCircle2 className="size-4 shrink-0 text-primary" />
                    ) : (
                      <Circle className="size-4 shrink-0 text-muted-foreground" />
                    )}
                    <span
                      className={cn(
                        "text-xs",
                        item.done && "line-through text-muted-foreground"
                      )}
                    >
                      {item.text}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTodo(item.id)}
                    aria-label="Delete task"
                    className="opacity-0 transition-opacity group-hover:opacity-100 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
