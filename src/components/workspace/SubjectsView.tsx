import { useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumericStepper } from "@/components/ui/numeric-stepper";
import { Progress } from "@/components/ui/progress";
import { formatMinutesAsHoursMins } from "@/hooks/useStudyStore";
import type { SubjectItem } from "@/types/app";

interface SubjectsViewProps {
  subjects: SubjectItem[];
  autoOpenAdd?: boolean;
  onAddSubject: (name: string, color?: string, weeklyGoalMinutes?: number) => void;
  onAddTopic: (subjectId: string, topicName: string) => void;
  onUpdateWeeklyGoal: (subjectId: string, weeklyGoalMinutes: number) => void;
  onStudySubject: (subjectId: string) => void;
  onDeleteSubject: (id: string) => void;
}

const SUBJECT_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#06b6d4",
];

/**
 * Subjects view: user chooses whether and how many hours to set as a Weekly Goal (no auto-5h).
 */
export function SubjectsView({
  subjects,
  autoOpenAdd = false,
  onAddSubject,
  onAddTopic,
  onUpdateWeeklyGoal,
  onStudySubject,
  onDeleteSubject,
}: SubjectsViewProps) {
  const [search, setSearch] = useState("");
  const [addingSubject, setAddingSubject] = useState(autoOpenAdd);
  const [subjectName, setSubjectName] = useState("");
  const [subjectColor, setSubjectColor] = useState(SUBJECT_COLORS[0]);
  const [goalHoursDraft, setGoalHoursDraft] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [addingTopicFor, setAddingTopicFor] = useState<string | null>(null);
  const [topicDraft, setTopicDraft] = useState("");

  const filtered = subjects.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleSaveSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim()) return;
    onAddSubject(subjectName, subjectColor, goalHoursDraft * 60);
    setSubjectName("");
    setSubjectColor(SUBJECT_COLORS[0]);
    setGoalHoursDraft(0);
    setAddingSubject(false);
  };

  const handleSaveTopic = (e: React.FormEvent, subjectId: string) => {
    e.preventDefault();
    if (!topicDraft.trim()) return;
    onAddTopic(subjectId, topicDraft);
    setTopicDraft("");
    setAddingTopicFor(null);
  };

  return (
    <div className="flex h-full w-full flex-col gap-5 overflow-y-auto px-3 py-4 sm:px-8">
      {addingSubject && (
        <form
          onSubmit={handleSaveSubject}
          className="animate-in fade-in-0 slide-in-from-top-2 duration-200 flex flex-wrap items-center gap-3 rounded-xl border border-border/60 bg-background/70 p-2.5 backdrop-blur-md"
        >
          <div className="flex items-center gap-2 pl-1">
            <BookOpen className="size-4 shrink-0" style={{ color: subjectColor }} />
            <Input
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="Subject name"
              autoFocus
              className="h-9 min-w-40 flex-1 border-0 bg-transparent focus-visible:ring-0"
            />
          </div>
          <div className="flex items-center gap-1.5" role="group" aria-label="Subject color">
            {SUBJECT_COLORS.map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => setSubjectColor(col)}
                aria-label={`Select color ${col}`}
                className={`size-4 rounded-full transition-transform ${
                  subjectColor === col
                    ? "scale-125 ring-2 ring-white/80 ring-offset-1 ring-offset-background"
                    : "opacity-65 hover:opacity-100"
                }`}
                style={{ backgroundColor: col }}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-muted-foreground">
              Weekly goal (optional):
            </span>
            <NumericStepper
              value={goalHoursDraft}
              min={0}
              max={60}
              suffix="h"
              onChange={setGoalHoursDraft}
              className="h-8"
              inputClassName="w-8 text-xs"
            />
          </div>
          <Button
            type="submit"
            size="icon"
            variant="secondary"
            aria-label="Save subject"
            className="size-8"
          >
            <Check className="size-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => {
              setAddingSubject(false);
              setSubjectName("");
              setGoalHoursDraft(0);
            }}
            aria-label="Cancel"
            className="size-8"
          >
            <X className="size-4" />
          </Button>
        </form>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setAddingSubject(true)}
          className="gap-1.5 rounded-full border-border/60 bg-background/50 px-4 backdrop-blur-sm"
        >
          <Plus className="size-3.5" />
          <span>Add Subject</span>
        </Button>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subjects..."
            className="h-9 rounded-full border-border/60 bg-background/50 pl-9 text-xs backdrop-blur-sm"
          />
        </div>
      </div>

      {subjects.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center text-muted-foreground">
          <p className="text-sm">No subjects added yet.</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setAddingSubject(true)}
            className="gap-1.5 rounded-full"
          >
            <Plus className="size-3.5" />
            Add Your First Subject
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-4 [@media(orientation:landscape)_and_(max-width:1023px)]:grid-cols-2">
          {filtered.map((sub) => {
            const isExpanded = expandedId === sub.id;
            const goalMins = sub.weeklyGoalMinutes || 0;
            const goalPercent =
              goalMins > 0
                ? Math.min(100, Math.round((sub.minutesStudied / goalMins) * 100))
                : 0;

            return (
              <div
                key={sub.id}
                className="flex flex-col rounded-xl border border-border/60 bg-background/55 backdrop-blur-md transition-colors hover:border-border"
              >
                <div className="group flex items-center justify-between px-4 py-3">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : sub.id)
                    }
                    className="flex flex-1 items-center gap-2.5 text-left"
                  >
                    {isExpanded ? (
                      <ChevronDown className="size-3.5 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="size-3.5 text-muted-foreground" />
                    )}
                    <span
                      className="flex size-6 shrink-0 items-center justify-center rounded-md border border-white/10"
                      style={{ backgroundColor: `${sub.color || "#3b82f6"}22` }}
                    >
                      <BookOpen
                        className="size-3.5"
                        style={{ color: sub.color || "#3b82f6" }}
                      />
                    </span>
                    <span className="truncate text-sm font-medium">{sub.name}</span>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {formatMinutesAsHoursMins(sub.minutesStudied)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteSubject(sub.id)}
                    aria-label={`Delete ${sub.name}`}
                    className="opacity-0 transition-opacity group-hover:opacity-100 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>

                {/* Show Weekly Goal Bar only if user set a goal */}
                {goalMins > 0 && (
                  <div className="px-4 pb-3">
                    <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                      <span>Goal: {formatMinutesAsHoursMins(goalMins)}</span>
                      <span>{goalPercent}%</span>
                    </div>
                    <Progress value={goalPercent} className="h-1.5" />
                  </div>
                )}

                {isExpanded && (
                  <div className="flex flex-col gap-3 border-t border-border/50 px-4 py-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Weekly goal</span>
                      <NumericStepper
                        value={Math.round(goalMins / 60)}
                        min={0}
                        max={60}
                        suffix="h"
                        onChange={(hrs) => onUpdateWeeklyGoal(sub.id, hrs * 60)}
                        className="h-7"
                        inputClassName="w-7 text-[11px]"
                      />
                    </div>

                    {(sub.topics ?? []).map((t) => (
                      <div
                        key={t.id}
                        className="pl-2 text-xs text-muted-foreground"
                      >
                        • {t.name}
                      </div>
                    ))}

                    {addingTopicFor === sub.id ? (
                      <form
                        onSubmit={(e) => handleSaveTopic(e, sub.id)}
                        className="flex items-center gap-1.5"
                      >
                        <Input
                          value={topicDraft}
                          onChange={(e) => setTopicDraft(e.target.value)}
                          placeholder="Topic name..."
                          autoFocus
                          className="h-7 text-xs"
                        />
                        <Button type="submit" size="icon" className="size-7">
                          <Check className="size-3" />
                        </Button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAddingTopicFor(sub.id)}
                        className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <Plus className="size-3" />
                        <span>Add Topic</span>
                      </button>
                    )}

                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => onStudySubject(sub.id)}
                      className="mt-1 h-7 gap-1.5 text-xs"
                    >
                      <Play className="size-3" />
                      Study This Subject
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
