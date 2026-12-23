import { useState } from "react";
import { CheckCircle2, Circle, Flame, Pencil, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NumericStepper } from "@/components/ui/numeric-stepper";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDateKey } from "@/hooks/useStudyStore";
import type { ExamPlan, ExamPlanBlock, SubjectItem } from "@/types/app";

interface ExamPlanViewProps {
  plans: ExamPlan[];
  subjects: SubjectItem[];
  onCreatePlan: (
    title: string,
    startDate: string,
    examDate: string,
    offDays: number
  ) => void;
  onDeletePlan: (planId: string) => void;
  onCreateSubject: (name: string) => string | null;
  onAddBlock: (
    planId: string,
    block: Omit<ExamPlanBlock, "id" | "planId" | "completed">
  ) => void;
  onUpdateBlock: (
    planId: string,
    blockId: string,
    patch: Partial<Omit<ExamPlanBlock, "id" | "planId">>
  ) => void;
  onDeleteBlock: (planId: string, blockId: string) => void;
  onToggleBlock: (planId: string, blockId: string) => void;
}

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

/**
 * Exam Plan view: Create subjects inline, edit any block's subject/day/time,
 * or remove a block from the plan without deleting the subject itself.
 */
export function ExamPlanView({
  plans,
  subjects,
  onCreatePlan,
  onDeletePlan,
  onCreateSubject,
  onAddBlock,
  onUpdateBlock,
  onDeleteBlock,
  onToggleBlock,
}: ExamPlanViewProps) {
  const [activePlanId, setActivePlanId] = useState<string>(plans[0]?.id ?? "");
  const [planDialog, setPlanDialog] = useState(false);
  const [blockDialog, setBlockDialog] = useState(false);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);

  const todayStr = formatDateKey(new Date());
  const defaultDeadline = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return formatDateKey(d);
  })();

  const [planTitle, setPlanTitle] = useState("");
  const [startDate, setStartDate] = useState(todayStr);
  const [examDate, setExamDate] = useState(defaultDeadline);
  const [offDays, setOffDays] = useState(0);

  const [subjectId, setSubjectId] = useState<string>(subjects[0]?.id ?? "");
  const [creatingSub, setCreatingSub] = useState(false);
  const [newSubDraft, setNewSubDraft] = useState("");
  const [day, setDay] = useState("Monday");
  const [fromTime, setFromTime] = useState("09:00");
  const [toTime, setToTime] = useState("11:00");

  const selectedPlan =
    plans.find((p) => p.id === activePlanId) ?? plans[0] ?? null;

  const rawTotalDays = selectedPlan
    ? Math.max(
        1,
        Math.ceil(
          (new Date(selectedPlan.examDate).getTime() -
            new Date(selectedPlan.startDate).getTime()) /
            86_400_000
        )
      )
    : 0;
  const effectiveTotalDays = selectedPlan
    ? Math.max(1, rawTotalDays - selectedPlan.offDays)
    : 0;
  const daysLeft = selectedPlan
    ? Math.max(
        0,
        Math.ceil(
          (new Date(selectedPlan.examDate).getTime() - Date.now()) / 86_400_000
        ) - selectedPlan.offDays
      )
    : 0;
  const daysElapsed = selectedPlan
    ? Math.max(0, effectiveTotalDays - daysLeft)
    : 0;
  const timeUsedPercent =
    effectiveTotalDays > 0
      ? Math.min(100, Math.round((daysElapsed / effectiveTotalDays) * 100))
      : 0;

  const totalBlocks = selectedPlan?.blocks.length ?? 0;
  const doneBlocks = selectedPlan
    ? selectedPlan.blocks.filter((b) => b.completed).length
    : 0;
  const donePercent =
    totalBlocks > 0 ? Math.round((doneBlocks / totalBlocks) * 100) : 0;

  const getSubjectName = (id: string) =>
    subjects.find((s) => s.id === id)?.name ?? "Subject";

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planTitle.trim()) return;
    onCreatePlan(planTitle, startDate, examDate, offDays);
    setPlanTitle("");
    setOffDays(0);
    setPlanDialog(false);
  };

  const openAddBlock = () => {
    setEditingBlockId(null);
    setSubjectId(subjects[0]?.id ?? "");
    setDay("Monday");
    setFromTime("09:00");
    setToTime("11:00");
    setCreatingSub(false);
    setBlockDialog(true);
  };

  const openEditBlock = (block: ExamPlanBlock) => {
    setEditingBlockId(block.id);
    setSubjectId(block.subjectId);
    setDay(block.day);
    setFromTime(block.fromTime);
    setToTime(block.toTime);
    setCreatingSub(false);
    setBlockDialog(true);
  };

  const handleInlineCreateSubject = () => {
    if (!newSubDraft.trim()) return;
    const id = onCreateSubject(newSubDraft);
    if (id) setSubjectId(id);
    setNewSubDraft("");
    setCreatingSub(false);
  };

  const handleSaveBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan || !subjectId) return;
    if (editingBlockId) {
      onUpdateBlock(selectedPlan.id, editingBlockId, {
        subjectId,
        day,
        fromTime,
        toTime,
      });
    } else {
      onAddBlock(selectedPlan.id, { subjectId, day, fromTime, toTime });
    }
    setBlockDialog(false);
  };

  return (
    <div className="flex h-full w-full flex-col gap-5 overflow-y-auto px-3 py-4 sm:px-8">
      {/* Top Plan Selector Pills */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {plans.map((p) => (
            <Button
              key={p.id}
              type="button"
              size="sm"
              variant={p.id === selectedPlan?.id ? "secondary" : "ghost"}
              onClick={() => setActivePlanId(p.id)}
              className="rounded-full px-4 text-xs"
            >
              {p.title}
            </Button>
          ))}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setPlanDialog(true)}
            className="gap-1.5 rounded-full border-border/60 bg-background/50 px-3 text-xs"
          >
            <Plus className="size-3.5" />
            <span>New Plan</span>
          </Button>
        </div>

        {selectedPlan && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => onDeletePlan(selectedPlan.id)}
            aria-label="Delete plan"
            className="size-8 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>

      {!selectedPlan ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="text-sm text-muted-foreground">
            You haven&apos;t created an exam plan yet.
          </p>
          <Button
            type="button"
            onClick={() => setPlanDialog(true)}
            className="gap-1.5 rounded-full"
          >
            <Plus className="size-4" />
            Create Your First Plan
          </Button>
        </div>
      ) : (
        <div className="grid flex-1 gap-5 md:grid-cols-2 lg:grid-cols-[1fr_1.3fr_1fr]">
          {/* Left: Concentric Days Left Ring */}
          <div className="flex flex-col justify-between rounded-2xl border border-border/60 bg-background/55 p-6 backdrop-blur-md">
            <div className="relative mx-auto flex size-44 items-center justify-center">
              <svg className="size-44 -rotate-90" viewBox="0 0 160 160">
                <circle
                  cx="80"
                  cy="80"
                  r="66"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.14"
                  strokeWidth="8"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="66"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 66}
                  strokeDashoffset={
                    2 * Math.PI * 66 * (1 - donePercent / 100)
                  }
                  className="text-foreground transition-all duration-700"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="52"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.14"
                  strokeWidth="8"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="52"
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 52}
                  strokeDashoffset={
                    2 * Math.PI * 52 * (1 - timeUsedPercent / 100)
                  }
                />
              </svg>
              <div className="absolute text-center">
                <p className="text-3xl font-semibold tabular-nums">{daysLeft}</p>
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  Days Left
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 font-mono text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Done</span>
                <span>
                  {doneBlocks}/{totalBlocks} · {donePercent}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-blue-400">Time used</span>
                <span>
                  {daysElapsed}/{effectiveTotalDays} · {timeUsedPercent}%
                </span>
              </div>
              <div className="pt-2 text-center">
                <Badge variant="secondary" className="rounded-full text-[10px]">
                  {donePercent >= timeUsedPercent ? "On track" : "Keep pushing"}
                </Badge>
              </div>
            </div>
          </div>

          {/* Center: Scheduled Study Blocks with Edit & Delete */}
          <div className="flex flex-col justify-between rounded-2xl border border-dashed border-border/60 bg-background/40 p-6 backdrop-blur-md">
            {selectedPlan.blocks.length === 0 ? (
              <button
                type="button"
                onClick={openAddBlock}
                className="flex flex-1 flex-col items-center justify-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
              >
                <Plus className="size-6" />
                <span className="text-sm">Add what you need to get through.</span>
              </button>
            ) : (
              <div className="flex flex-1 flex-col justify-between gap-4">
                <div className="flex max-h-72 flex-col gap-2.5 overflow-y-auto">
                  {selectedPlan.blocks.map((block) => (
                    <div
                      key={block.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border/50 bg-card/70 px-4 py-3 transition-colors hover:bg-card"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleBlock(selectedPlan.id, block.id)}
                        className="flex flex-1 items-center gap-3 text-left"
                      >
                        {block.completed ? (
                          <CheckCircle2 className="size-4 shrink-0 text-primary" />
                        ) : (
                          <Circle className="size-4 shrink-0 text-muted-foreground" />
                        )}
                        <div>
                          <p
                            className={
                              block.completed
                                ? "text-sm font-medium line-through text-muted-foreground"
                                : "text-sm font-medium"
                            }
                          >
                            {getSubjectName(block.subjectId)}
                          </p>
                          <p className="font-mono text-[11px] text-muted-foreground">
                            {block.day} · {block.fromTime} – {block.toTime}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditBlock(block)}
                          aria-label="Edit block"
                          className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBlock(selectedPlan.id, block.id)}
                          aria-label="Remove from plan"
                          title="Remove from this exam plan"
                          className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={openAddBlock}
                  className="w-full gap-1.5"
                >
                  <Plus className="size-3.5" />
                  Assign Subject Block
                </Button>
              </div>
            )}
          </div>

          {/* Right: Last 7 Days + Mini Stats */}
          <div className="flex flex-col justify-between gap-4">
            <div className="flex flex-1 flex-col justify-between rounded-2xl border border-border/60 bg-background/55 p-5 backdrop-blur-md">
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs font-medium">Last 7 days</span>
                <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Flame className="size-3 text-primary" />
                  Finish blocks to build streak
                </span>
              </div>

              <div className="grid grid-cols-7 gap-2 pt-4">
                {["T", "F", "S", "S", "M", "T", "W"].map((d, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-2">
                    <div className="h-32 w-full rounded-md bg-white/10" />
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {d}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-border/60 bg-background/55 p-3.5 backdrop-blur-md">
                <p className="text-[11px] text-muted-foreground">Needed / day</p>
                <p className="mt-1 font-mono text-lg font-semibold">
                  {daysLeft > 0 && totalBlocks > doneBlocks
                    ? Math.ceil((totalBlocks - doneBlocks) / daysLeft)
                    : "—"}
                </p>
              </div>
              <div className="rounded-xl border border-border/60 bg-background/55 p-3.5 backdrop-blur-md">
                <p className="text-[11px] text-muted-foreground">Done</p>
                <p className="mt-1 font-mono text-lg font-semibold">
                  {doneBlocks}
                </p>
              </div>
              <div className="rounded-xl border border-border/60 bg-background/55 p-3.5 backdrop-blur-md">
                <p className="text-[11px] text-muted-foreground">Left</p>
                <p className="mt-1 font-mono text-lg font-semibold">
                  {totalBlocks - doneBlocks}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Plan Modal */}
      <Dialog open={planDialog} onOpenChange={setPlanDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">New plan</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreatePlan} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Goal
              </Label>
              <Input
                value={planTitle}
                onChange={(e) => setPlanTitle(e.target.value)}
                placeholder="e.g. Exam preparation"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  Start
                </Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  Deadline
                </Label>
                <Input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Days you cannot work
              </Label>
              <NumericStepper
                value={offDays}
                min={0}
                max={365}
                onChange={setOffDays}
                className="h-10"
                inputClassName="text-sm"
              />
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Night shifts, leave, and other days you cannot study are taken
                off the total so your daily target and days left stay accurate.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPlanDialog(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign / Edit Study Block Dialog (with inline Create Subject) */}
      <Dialog open={blockDialog} onOpenChange={setBlockDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">
              {editingBlockId ? "Edit Study Block" : "Assign Study Block"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveBlock} className="flex flex-col gap-3">
            <div className="flex flex-col gap-2">
              <Label className="text-xs text-muted-foreground">Subject</Label>
              <div className="flex items-center gap-2">
                <Select
                  value={subjectId}
                  onValueChange={(v) => v && setSubjectId(v)}
                >
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {subjects.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={() => setCreatingSub((v) => !v)}
                  title="Create new subject"
                >
                  <Plus className="size-4" />
                </Button>
              </div>

              {creatingSub && (
                <div className="flex items-center gap-2">
                  <Input
                    value={newSubDraft}
                    onChange={(e) => setNewSubDraft(e.target.value)}
                    placeholder="New subject name..."
                    className="h-8 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleInlineCreateSubject}
                  >
                    Create
                  </Button>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground">Day</Label>
              <Select value={day} onValueChange={(v) => v && setDay(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select day" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {DAYS.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <Label className="text-xs text-muted-foreground">From</Label>
                <Input
                  type="time"
                  value={fromTime}
                  onChange={(e) => setFromTime(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs text-muted-foreground">To</Label>
                <Input
                  type="time"
                  value={toTime}
                  onChange={(e) => setToTime(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            </div>

            <Button type="submit" disabled={!subjectId}>
              {editingBlockId ? "Update Block" : "Save Block"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
