import { useState } from "react";
import {
  CheckCircle2,
  Circle,
  FolderOpen,
  FolderPlus,
  List,
  Plus,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDateKey } from "@/hooks/useStudyStore";
import { cn } from "@/lib/utils";
import type { EngramCategory, EngramEntry } from "@/types/app";

interface EngramViewProps {
  categories: EngramCategory[];
  engrams: EngramEntry[];
  onAddCategory: (name: string) => void;
  onAddEngram: (
    categoryId: string | null,
    title: string,
    startDate: string
  ) => void;
  onAdvanceStage: (engramId: string) => void;
}

const STAGES = ["START", "+1 DAY", "+1 WEEK", "+1 MONTH", "+3 MONTHS"];

/**
 * Screenshot 4 & 6 Layout: Clean spaced-repetition table with
 * Folder/List toggle, + Add Category, + Add New, and 5-stage columns.
 */
export function EngramView({
  categories,
  engrams,
  onAddCategory,
  onAddEngram,
  onAdvanceStage,
}: EngramViewProps) {
  const [groupByFolder, setGroupByFolder] = useState(true);
  const [catDialog, setCatDialog] = useState(false);
  const [entryDialog, setEntryDialog] = useState(false);

  const [catName, setCatName] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("none");
  const [startDate, setStartDate] = useState(() => formatDateKey(new Date()));

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    onAddCategory(catName);
    setCatName("");
    setCatDialog(false);
  };

  const handleAddEngram = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim()) return;
    onAddEngram(
      selectedCategory === "none" ? null : selectedCategory,
      subjectName,
      startDate
    );
    setSubjectName("");
    setEntryDialog(false);
  };

  const getCategoryName = (catId: string | null) =>
    categories.find((c) => c.id === catId)?.name ?? "No Category";

  return (
    <div className="flex h-full w-full flex-col gap-5 overflow-y-auto px-3 py-4 sm:px-8">
      {/* Top Bar matching Reference */}
      <div className="grid grid-cols-1 items-center gap-4 rounded-xl border border-border/60 bg-background/60 px-4 py-2.5 backdrop-blur-md md:grid-cols-[1fr_auto]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setGroupByFolder(false)}
            aria-label="List view"
            className={cn(
              "rounded-md p-1.5 transition-colors",
              !groupByFolder
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <List className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setGroupByFolder(true)}
            aria-label="Folder view"
            className={cn(
              "rounded-md p-1.5 transition-colors",
              groupByFolder
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <FolderOpen className="size-4" />
          </button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setCatDialog(true)}
            className="gap-1.5 text-xs"
          >
            <FolderPlus className="size-3.5" />
            Add Category
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setEntryDialog(true)}
            className="gap-1.5 text-xs"
          >
            <Plus className="size-3.5" />
            Add New
          </Button>
        </div>

        <div className="hidden grid-cols-5 gap-6 pr-2 text-center font-mono text-[10px] uppercase tracking-widest text-muted-foreground md:grid">
          {STAGES.map((stage) => (
            <span key={stage}>{stage}</span>
          ))}
        </div>
      </div>

      {/* Sequence List or Empty State */}
      {engrams.length === 0 ? (
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
          No revision sequences yet. Add one to start tracking!
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto">
          {engrams.map((item) => (
            <div
              key={item.id}
              className="grid grid-cols-1 items-center gap-4 rounded-xl border border-border/50 bg-background/55 px-5 py-3.5 backdrop-blur-md md:grid-cols-[1fr_auto]"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">{item.title}</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {groupByFolder ? `${getCategoryName(item.categoryId)} · ` : ""}
                  Started {item.startDate}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-6 pr-2">
                {STAGES.map((stage, idx) => {
                  const done = idx <= item.stageIndex;
                  const isNext = idx === item.stageIndex + 1;
                  return (
                    <button
                      key={stage}
                      type="button"
                      onClick={() => isNext && onAdvanceStage(item.id)}
                      title={isNext ? `Complete ${stage}` : stage}
                      className="flex flex-col items-center justify-center gap-1"
                    >
                      {done ? (
                        <CheckCircle2 className="size-4 text-primary" />
                      ) : (
                        <Circle
                          className={cn(
                            "size-4",
                            isNext
                              ? "text-foreground/75 hover:text-primary"
                              : "text-muted-foreground/35"
                          )}
                        />
                      )}
                      <span className="font-mono text-[9px] text-muted-foreground md:hidden">
                        {stage}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Category Modal */}
      <Dialog open={catDialog} onOpenChange={setCatDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">
              Add Category
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddCategory} className="flex flex-col gap-4">
            <Input
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category name..."
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCatDialog(false)}
              >
                Close
              </Button>
              <Button type="submit">Add</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add New Engram Modal (Screenshot 4 Reference) */}
      <Dialog open={entryDialog} onOpenChange={setEntryDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Add New</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddEngram} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground">
                Subject Name
              </Label>
              <Input
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="Enter subject name..."
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">Category</Label>
                <Select
                  value={selectedCategory}
                  onValueChange={(v) => v && setSelectedCategory(v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="No Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="none">No Category</SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">
                  Start Date
                </Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEntryDialog(false)}
              >
                Close
              </Button>
              <Button type="submit">Add</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
