import { useEffect, useRef, useState } from "react";
import {
  BookmarkPlus,
  CheckCircle2,
  Circle,
  GripHorizontal,
  History,
  ListTodo,
  Maximize2,
  Minus,
  Plus,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { playTickSound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type { QuickNoteEntry, SubjectItem, TodoItem } from "@/types/app";

interface FloatingWorkspaceToolProps {
  open: boolean;
  activeTab: "notes" | "todo";
  onChangeTab: (tab: "notes" | "todo") => void;
  onClose: () => void;
  quickNotes: string;
  onChangeQuickNotes: (val: string) => void;
  noteHistory: QuickNoteEntry[];
  onSaveNoteToHistory: (content: string, subjectId: string | null) => void;
  onDeleteNoteFromHistory: (id: string) => void;
  subjects: SubjectItem[];
  todos: TodoItem[];
  playSound: boolean;
  onAddTodo: (text: string) => void;
  onToggleTodo: (id: string) => void;
  onDeleteTodo: (id: string) => void;
}

/**
 * Single unified container that smoothly morphs between expanded Quick Notes / To-Do card
 * and minimized iPhone Dynamic Island notch (300ms springy cubic-bezier, zero blink).
 */
export function FloatingWorkspaceTool({
  open,
  activeTab,
  onChangeTab,
  onClose,
  quickNotes,
  onChangeQuickNotes,
  noteHistory,
  onSaveNoteToHistory,
  onDeleteNoteFromHistory,
  subjects,
  todos,
  playSound,
  onAddTodo,
  onToggleTodo,
  onDeleteTodo,
}: FloatingWorkspaceToolProps) {
  const [minimized, setMinimized] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [noteSubjectId, setNoteSubjectId] = useState<string>("general");
  const [historyFilterSubject, setHistoryFilterSubject] = useState<string>("all");
  const [todoDraft, setTodoDraft] = useState("");

  const [pos, setPos] = useState<{ x: number; y: number }>(() => ({
    x: typeof window !== "undefined" ? Math.max(24, window.innerWidth - 430) : 400,
    y: typeof window !== "undefined" ? Math.max(80, window.innerHeight - 430) : 200,
  }));

  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current || e.pointerId !== draggingRef.current.pointerId) return;
      const dx = e.clientX - draggingRef.current.startX;
      const dy = e.clientY - draggingRef.current.startY;
      const boxW = containerRef.current?.offsetWidth ?? 260;
      const maxX = Math.max(12, window.innerWidth - boxW - 12);
      const maxY = Math.max(12, window.innerHeight - 56);
      const nextX = Math.min(maxX, Math.max(12, draggingRef.current.origX + dx));
      const nextY = Math.min(maxY, Math.max(12, draggingRef.current.origY + dy));
      setPos({ x: nextX, y: nextY });
    };

    const onUp = (e: PointerEvent) => {
      if (draggingRef.current && e.pointerId === draggingRef.current.pointerId) {
        draggingRef.current = null;
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  if (!open) return null;

  const pendingTodos = todos.filter((t) => !t.done).length;
  const getSubjectName = (id: string | null) =>
    subjects.find((s) => s.id === id)?.name ?? "General";

  const filteredHistory =
    historyFilterSubject === "all"
      ? noteHistory
      : noteHistory.filter(
          (n) => (n.subjectId ?? "general") === historyFilterSubject
        );

  const handleSaveNote = () => {
    if (!quickNotes.trim()) return;
    playTickSound(playSound);
    onSaveNoteToHistory(
      quickNotes,
      noteSubjectId === "general" ? null : noteSubjectId
    );
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!todoDraft.trim()) return;
    playTickSound(playSound);
    onAddTodo(todoDraft);
    setTodoDraft("");
  };

  return (
    <div
      ref={containerRef}
      style={{ left: pos.x, top: pos.y }}
      className={cn(
        "fixed z-40 flex flex-col overflow-hidden border border-white/15 bg-zinc-950/95 text-white shadow-[0_20px_70px_rgba(0,0,0,0.65)] backdrop-blur-2xl transition-[width,border-radius] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        minimized
          ? "w-[min(260px,calc(100vw-24px))] rounded-full"
          : "w-[min(390px,calc(100vw-24px))] rounded-3xl"
      )}
    >
      {/* Unified Draggable Header / Notch Bar */}
      <div
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingRef.current = {
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            origX: pos.x,
            origY: pos.y,
          };
        }}
        className={cn(
          "flex touch-none cursor-grab items-center justify-between select-none active:cursor-grabbing transition-[padding,height] duration-300",
          minimized ? "h-11 px-4" : "border-b border-white/10 px-4 py-3"
        )}
      >
        {minimized ? (
          <div className="flex items-center gap-2.5">
            {activeTab === "notes" ? (
              <StickyNote className="size-3.5 text-amber-400" />
            ) : (
              <ListTodo className="size-3.5 text-emerald-400" />
            )}
            <button
              type="button"
              onClick={() => {
                playTickSound(playSound);
                onChangeTab(activeTab === "notes" ? "todo" : "notes");
              }}
              className="font-mono text-[11px] font-medium tracking-wide text-white/90 hover:text-white"
            >
              {activeTab === "notes"
                ? `Notes · ${noteHistory.length} saved`
                : `To-Do · ${pendingTodos} open`}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <GripHorizontal className="size-3.5 text-white/40" />
            <div className="flex items-center gap-1 rounded-full bg-white/10 p-0.5">
              <button
                type="button"
                onClick={() => {
                  playTickSound(playSound);
                  onChangeTab("notes");
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-all duration-200",
                  activeTab === "notes"
                    ? "bg-white text-zinc-950 shadow-sm"
                    : "text-white/70 hover:text-white"
                )}
              >
                <StickyNote className="size-3" />
                <span>Quick Notes</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playTickSound(playSound);
                  onChangeTab("todo");
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-all duration-200",
                  activeTab === "todo"
                    ? "bg-white text-zinc-950 shadow-sm"
                    : "text-white/70 hover:text-white"
                )}
              >
                <ListTodo className="size-3" />
                <span>To-Do ({pendingTodos})</span>
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center gap-1">
          {!minimized && activeTab === "notes" && (
            <button
              type="button"
              onClick={() => {
                playTickSound(playSound);
                setShowHistory((h) => !h);
              }}
              title="Quick Notes History"
              className={cn(
                "rounded-full p-1.5 transition-colors hover:bg-white/10",
                showHistory ? "text-blue-400" : "text-white/65 hover:text-white"
              )}
            >
              <History className="size-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              playTickSound(playSound);
              setMinimized((m) => !m);
            }}
            aria-label={minimized ? "Expand window" : "Minimize to notch"}
            title={minimized ? "Expand" : "Minimize to notch"}
            className="rounded-full p-1.5 text-white/65 transition-colors hover:bg-white/10 hover:text-white"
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
            aria-label="Close"
            className="rounded-full p-1.5 text-white/65 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Smoothly Collapsible Body (grid-rows morph in 300ms) */}
      <div
        className={cn(
          "grid transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          minimized
            ? "grid-rows-[0fr] opacity-0"
            : "grid-rows-[1fr] opacity-100"
        )}
      >
        <div className="overflow-hidden">
          {activeTab === "notes" ? (
            <div
              key="tab-notes"
              className="animate-in fade-in-0 flex flex-col gap-3 p-4 duration-200"
            >
              {showHistory ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-white/60">
                      Saved Notes ({filteredHistory.length})
                    </span>
                    <Select
                      value={historyFilterSubject}
                      onValueChange={(v) => v && setHistoryFilterSubject(v)}
                    >
                      <SelectTrigger className="h-7 w-36 border-white/15 bg-white/5 text-[11px] text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="all">All Subjects</SelectItem>
                          <SelectItem value="general">General</SelectItem>
                          {subjects.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex max-h-56 flex-col gap-2 overflow-y-auto">
                    {filteredHistory.length === 0 ? (
                      <p className="py-6 text-center text-xs text-white/50">
                        No saved notes yet.
                      </p>
                    ) : (
                      filteredHistory.map((n) => (
                        <div
                          key={n.id}
                          className="group flex items-start justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 p-3"
                        >
                          <div className="min-w-0 flex-1">
                            <span className="font-mono text-[10px] text-blue-400">
                              {getSubjectName(n.subjectId)} ·{" "}
                              {new Date(n.createdAt).toLocaleDateString()}
                            </span>
                            <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-white/90">
                              {n.content}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteNoteFromHistory(n.id)}
                            className="opacity-0 transition-opacity group-hover:opacity-100 text-white/50 hover:text-rose-400"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <Select
                      value={noteSubjectId}
                      onValueChange={(v) => v && setNoteSubjectId(v)}
                    >
                      <SelectTrigger className="h-8 flex-1 border-white/15 bg-white/5 text-xs text-white">
                        <SelectValue placeholder="Tag subject" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="general">General Note</SelectItem>
                          {subjects.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>

                    <button
                      type="button"
                      onClick={handleSaveNote}
                      className="flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-zinc-950 transition-opacity hover:opacity-90"
                    >
                      <BookmarkPlus className="size-3.5" />
                      Save
                    </button>
                  </div>

                  <Textarea
                    value={quickNotes}
                    onChange={(e) => onChangeQuickNotes(e.target.value)}
                    placeholder="Write a quick note, formula, or reminder..."
                    className="min-h-40 resize-none rounded-2xl border-white/10 bg-white/5 p-3 text-sm text-white placeholder:text-white/40 focus-visible:ring-0"
                  />
                </>
              )}
            </div>
          ) : (
            <div
              key="tab-todo"
              className="animate-in fade-in-0 flex flex-col gap-3 p-4 duration-200"
            >
              <form onSubmit={handleAddTodo} className="flex items-center gap-2">
                <Input
                  value={todoDraft}
                  onChange={(e) => setTodoDraft(e.target.value)}
                  placeholder="Add a task..."
                  className="h-9 rounded-xl border-white/15 bg-white/5 text-xs text-white placeholder:text-white/40"
                />
                <button
                  type="submit"
                  aria-label="Add task"
                  className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-zinc-950 transition-opacity hover:opacity-90"
                >
                  <Plus className="size-4" />
                </button>
              </form>

              <div className="flex max-h-52 flex-col gap-1.5 overflow-y-auto">
                {todos.length === 0 ? (
                  <p className="py-5 text-center text-xs text-white/50">
                    No tasks yet. Add one above.
                  </p>
                ) : (
                  todos.map((item) => (
                    <div
                      key={item.id}
                      className="group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 transition-colors hover:bg-white/5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          playTickSound(playSound);
                          onToggleTodo(item.id);
                        }}
                        className="flex flex-1 items-center gap-2.5 text-left"
                      >
                        {item.done ? (
                          <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                        ) : (
                          <Circle className="size-4 shrink-0 text-white/40" />
                        )}
                        <span
                          className={cn(
                            "text-xs",
                            item.done
                              ? "line-through text-white/40"
                              : "text-white/90"
                          )}
                        >
                          {item.text}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTodo(item.id)}
                        aria-label="Delete task"
                        className="opacity-0 transition-opacity group-hover:opacity-100 text-white/40 hover:text-rose-400"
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
      </div>
    </div>
  );
}
