import { useState } from "react";
import { Award, Check, ChevronDown, Coffee, Plus, Star, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { formatMinutesAsHoursMins } from "@/hooks/useStudyStore";
import { playTickSound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type { SubjectItem } from "@/types/app";

interface SessionCompleteOverlayProps {
  open: boolean;
  minutes: number;
  breakMinutes: number;
  initialSubjectId: string | null;
  subjects: SubjectItem[];
  playSound: boolean;
  onAddSubject: (name: string) => string | null;
  onConfirm: (
    subjectId: string | null,
    focusRating: number,
    startBreakAfter: boolean
  ) => void;
  onDiscard: () => void;
}

/**
 * "Session Complete!" overlay with 1-5 Focus Quality Rating, Subject dropdown,
 * optional automatic Break trigger, and Discard (X) / Record (Check).
 */
export function SessionCompleteOverlay({
  open,
  minutes,
  breakMinutes,
  initialSubjectId,
  subjects,
  playSound,
  onAddSubject,
  onConfirm,
  onDiscard,
}: SessionCompleteOverlayProps) {
  const [subjectId, setSubjectId] = useState<string | null>(initialSubjectId);
  const [rating, setRating] = useState<number>(4);
  const [menuOpen, setMenuOpen] = useState(false);
  const [addingNew, setAddingNew] = useState(false);
  const [newSubName, setNewSubName] = useState("");

  if (!open) return null;

  const activeLabel =
    subjects.find((s) => s.id === subjectId)?.name ?? "General Study";

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName.trim()) return;
    const createdId = onAddSubject(newSubName);
    if (createdId) setSubjectId(createdId);
    setNewSubName("");
    setAddingNew(false);
  };

  return (
    <div className="animate-in fade-in-0 fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-6 backdrop-blur-2xl duration-300">
      <div className="animate-in zoom-in-95 relative flex w-full max-w-md flex-col items-center gap-6 text-center duration-300">
        <div className="flex size-14 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
          <Award className="size-7" />
        </div>

        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold tracking-tight text-white">
            Session Complete!
          </h2>
          <p className="mt-2 font-mono text-4xl font-bold tracking-tight text-white">
            {formatMinutesAsHoursMins(minutes)}
          </p>
          <p className="text-xs text-white/60">studied</p>
        </div>

        {/* What did you study? */}
        <div className="relative flex w-full max-w-xs flex-col items-center gap-2">
          <span className="text-xs text-white/60">What did you study?</span>

          <button
            type="button"
            onClick={() => {
              playTickSound(playSound);
              setMenuOpen((o) => !o);
            }}
            className="flex h-11 w-full items-center justify-between rounded-full border border-white/20 bg-white/10 px-5 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-white/15"
          >
            <span className="mx-auto pl-4">{activeLabel}</span>
            <ChevronDown
              className={cn(
                "size-4 text-white/70 transition-transform duration-200",
                menuOpen && "rotate-180"
              )}
            />
          </button>

          {menuOpen && (
            <div className="animate-in fade-in-0 zoom-in-95 absolute top-20 z-30 w-full rounded-2xl border border-white/15 bg-zinc-950/95 p-2 text-left shadow-2xl backdrop-blur-xl duration-150">
              <div className="mb-1 flex items-center justify-between px-2 py-1">
                <span className="font-mono text-[10px] uppercase tracking-widest text-white/50">
                  Subjects
                </span>
                <button
                  type="button"
                  onClick={() => setAddingNew((v) => !v)}
                  className="rounded-full border border-white/20 p-1 text-white/80 hover:bg-white/10"
                  title="Add subject"
                >
                  <Plus className="size-3" />
                </button>
              </div>

              {addingNew && (
                <form onSubmit={handleQuickAdd} className="mb-2 flex gap-1.5 px-1">
                  <Input
                    value={newSubName}
                    onChange={(e) => setNewSubName(e.target.value)}
                    placeholder="New subject..."
                    autoFocus
                    className="h-8 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground"
                  >
                    Add
                  </button>
                </form>
              )}

              <div className="max-h-52 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => {
                    playTickSound(playSound);
                    setSubjectId(null);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-white transition-colors hover:bg-white/10"
                >
                  {subjectId === null ? (
                    <Check className="size-3.5 text-emerald-400" />
                  ) : (
                    <span className="size-3.5" />
                  )}
                  <span>General Study</span>
                </button>

                {subjects.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      playTickSound(playSound);
                      setSubjectId(s.id);
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-white transition-colors hover:bg-white/10"
                  >
                    {subjectId === s.id ? (
                      <Check className="size-3.5 text-emerald-400" />
                    ) : (
                      <span className="size-3.5" />
                    )}
                    <span>{s.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 1-5 Post-Session Focus Quality Rating */}
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs text-white/60">Rate your focus (1–5)</span>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  playTickSound(playSound);
                  setRating(n);
                }}
                aria-label={`Rate ${n} out of 5`}
                className={cn(
                  "flex size-9 items-center justify-center rounded-full border transition-all",
                  n <= rating
                    ? "border-amber-400/60 bg-amber-400/20 text-amber-300"
                    : "border-white/15 bg-white/5 text-white/40 hover:text-white/80"
                )}
              >
                <Star className="size-4 fill-current" />
              </button>
            ))}
          </div>
        </div>

        {/* Discard (X), Record (Check), and Record + Break */}
        <div className="mt-1 flex items-center gap-6">
          <button
            type="button"
            onClick={() => {
              playTickSound(playSound);
              onDiscard();
            }}
            aria-label="Discard session"
            title="Discard (Do not record)"
            className="rounded-full p-3 text-rose-400 transition-transform hover:scale-110 hover:bg-rose-500/15"
          >
            <X className="size-6" />
          </button>

          <button
            type="button"
            onClick={() => {
              playTickSound(playSound);
              onConfirm(subjectId, rating, false);
            }}
            aria-label="Record session"
            title="Record session"
            className="rounded-full p-3 text-emerald-400 transition-transform hover:scale-110 hover:bg-emerald-500/15"
          >
            <Check className="size-6" />
          </button>

          <button
            type="button"
            onClick={() => {
              playTickSound(playSound);
              onConfirm(subjectId, rating, true);
            }}
            title={`Record & Start ${breakMinutes}m Break`}
            className="flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 font-mono text-xs text-white transition-colors hover:bg-white/20"
          >
            <Coffee className="size-3.5 text-emerald-400" />
            <span>+{breakMinutes}m Break</span>
          </button>
        </div>
      </div>
    </div>
  );
}
