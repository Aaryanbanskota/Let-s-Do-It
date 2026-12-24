import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  GripVertical,
  ImagePlus,
  Lock,
  Moon,
  Pencil,
  Plus,
  Sun,
  Upload,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatMinutesAsHoursMins } from "@/hooks/useStudyStore";
import { playTickSound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type {
  ShareCardTheme,
  ShareMetricId,
  SubjectItem,
  UserProfile,
} from "@/types/app";

import {
  SHARE_METRIC_CATALOG,
  ShareProfileCard,
  type ShareAnalyticsSnapshot,
} from "./ShareProfileCard";
import { downloadShareCardPng } from "./shareCardExport";

interface ShareStreakDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: UserProfile;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  stats: {
    todayMinutes: number;
    totalMinutesAll: number;
    totalHoursSpent: number;
    streak: number;
    dailyAverageMinutes: number;
    completionPercent: number;
  };
  sessionsCount: number;
  subjects: SubjectItem[];
  onOpenProfileData: () => void;
}

const DEFAULT_METRICS: ShareMetricId[] = [
  "today",
  "totalTime",
  "streak",
  "subjects",
];

const BANNER_PRESETS = [
  { label: "Sky", url: null as string | null },
  { label: "Day", url: "/images/background-images/bg-day.jpg" },
  { label: "Night", url: "/images/background-images/bg-night.jpg" },
  { label: "Window", url: "/images/background-images/window.jpg" },
  { label: "Desk", url: "/images/background-images/mans.jpg" },
];

const AVATAR_PRESETS = [
  { label: "Initials", url: null as string | null },
  { label: "Cat", url: "/images/background-images/cat.jpg" },
  { label: "Poki", url: "/images/background-images/pokimon.jpg" },
  { label: "Tom", url: "/images/background-images/tom.jpg" },
  { label: "Desk", url: "/images/background-images/mans.jpg" },
];

export function ShareStreakDialog({
  open,
  onOpenChange,
  profile,
  onUpdateProfile,
  stats,
  sessionsCount,
  subjects,
  onOpenProfileData,
}: ShareStreakDialogProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [dragOverActiveList, setDragOverActiveList] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  // Reset edit drawer to closed whenever the dialog opens
  useEffect(() => {
    if (!open) {
      setIsEditing(false);
    }
  }, [open]);

  const cardTheme: ShareCardTheme = profile.shareCardTheme ?? "dark";
  const activeMetrics: ShareMetricId[] =
    profile.shareCardMetrics && profile.shareCardMetrics.length > 0
      ? profile.shareCardMetrics
      : DEFAULT_METRICS;

  const availableMetrics = SHARE_METRIC_CATALOG.filter(
    (m) => !activeMetrics.includes(m.id)
  );

  const snapshot: ShareAnalyticsSnapshot = {
    todayMinutes: stats.todayMinutes,
    totalMinutesAll: stats.totalMinutesAll,
    totalHoursSpent: stats.totalHoursSpent,
    streak: stats.streak,
    dailyAverageMinutes: stats.dailyAverageMinutes,
    completionPercent: stats.completionPercent,
    sessionsCount,
  };

  const isCloud = profile.accountType === "cloud" && profile.cloudHandle;
  const shareUrl = isCloud
    ? `${window.location.origin}/#u/${profile.cloudHandle}`
    : "";

  const setCardTheme = (next: ShareCardTheme) => {
    playTickSound(profile.playSound);
    onUpdateProfile({ shareCardTheme: next });
  };

  const toggleEditing = () => {
    playTickSound(profile.playSound);
    setIsEditing((prev) => !prev);
  };

  const updateMetrics = (next: ShareMetricId[]) => {
    onUpdateProfile({ shareCardMetrics: next });
  };

  const handleReorderMetric = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    const next = [...activeMetrics];
    const [moved] = next.splice(fromIdx, 1);
    if (!moved) return;
    next.splice(toIdx, 0, moved);
    updateMetrics(next);
  };

  const handleAddMetric = (id: ShareMetricId, atIndex?: number) => {
    if (activeMetrics.includes(id)) return;
    const next = [...activeMetrics];
    if (typeof atIndex === "number" && atIndex >= 0 && atIndex <= next.length) {
      next.splice(atIndex, 0, id);
    } else {
      next.push(id);
    }
    playTickSound(profile.playSound);
    updateMetrics(next);
  };

  const handleRemoveMetric = (id: ShareMetricId) => {
    playTickSound(profile.playSound);
    updateMetrics(activeMetrics.filter((m) => m !== id));
  };

  const handleDropOnActiveList = (
    e: React.DragEvent,
    targetIndex?: number
  ) => {
    e.preventDefault();
    setDragOverActiveList(false);
    const addId = e.dataTransfer.getData("application/x-share-add") as ShareMetricId;
    if (addId && SHARE_METRIC_CATALOG.some((m) => m.id === addId)) {
      handleAddMetric(addId, targetIndex);
      return;
    }
    const rawFrom = e.dataTransfer.getData("text/plain");
    const fromIdx = Number.parseInt(rawFrom, 10);
    if (!Number.isNaN(fromIdx)) {
      const toIdx =
        typeof targetIndex === "number"
          ? targetIndex
          : activeMetrics.length - 1;
      handleReorderMetric(fromIdx, toIdx);
    }
  };

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "avatar" | "banner"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      if (!result) return;
      if (target === "avatar") {
        onUpdateProfile({ avatarUrl: result });
      } else {
        onUpdateProfile({ bannerUrl: result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleCopy = async () => {
    if (!isCloud) return;
    try {
      await navigator.clipboard.writeText(
        `${profile.name} — ${stats.streak}-day study streak (${formatMinutesAsHoursMins(stats.todayMinutes)} today, ${stats.completionPercent}% target) on Let's Do It: ${shareUrl}`
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownload = async () => {
    playTickSound(profile.playSound);
    setDownloading(true);
    try {
      await downloadShareCardPng({
        profile,
        theme: cardTheme,
        metrics: activeMetrics,
        snapshot,
        subjects,
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-x-hidden overflow-y-auto p-3.5 transition-[max-width] duration-300 ease-out sm:p-5",
          isEditing ? "sm:max-w-4xl" : "sm:max-w-[436px]"
        )}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Share Study Card</DialogTitle>
          <DialogDescription>
            Preview, customize, and download your study profile card.
          </DialogDescription>
        </DialogHeader>

        <div
          className={cn(
            "grid grid-cols-1 items-start transition-all duration-300 ease-out",
            isEditing ? "gap-6 lg:grid-cols-[380px_1fr]" : "gap-0 lg:grid-cols-1"
          )}
        >
          {/* Left / Default View: Top Action Bar + Card */}
          <div className="flex flex-col items-center gap-3.5">
            {/* Compact Top Controls: Dark/Light toggle + Edit Pencil + Download */}
            <div className="flex w-full max-w-[380px] flex-wrap items-center justify-between gap-2 pr-8">
              <div className="inline-flex items-center rounded-lg border bg-muted/40 p-0.5">
                <button
                  type="button"
                  onClick={() => setCardTheme("dark")}
                  aria-label="Dark card theme"
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-200",
                    cardTheme === "dark"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Moon className="size-3.5" />
                  Dark
                </button>
                <button
                  type="button"
                  onClick={() => setCardTheme("light")}
                  aria-label="Light card theme"
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-200",
                    cardTheme === "light"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Sun className="size-3.5" />
                  Light
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="icon-sm"
                  variant={isEditing ? "default" : "outline"}
                  onClick={toggleEditing}
                  aria-label={isEditing ? "Close card editor" : "Edit card"}
                  title={isEditing ? "Done editing" : "Edit card"}
                  className="transition-all duration-200"
                >
                  <Pencil className="size-3.5" />
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleDownload}
                  disabled={downloading}
                  aria-label="Download card PNG"
                  title="Download card PNG"
                  className="h-7 gap-1.5 px-2.5 text-xs transition-all duration-200"
                >
                  <Download className="size-3.5" />
                  <span>{downloading ? "Saving..." : "Download"}</span>
                </Button>
              </div>
            </div>

            {/* The Card */}
            <div
              onDragOver={(e) => {
                if (isEditing) e.preventDefault();
              }}
              onDrop={(e) => {
                if (isEditing) handleDropOnActiveList(e);
              }}
              className="flex w-full justify-center transition-transform duration-300 ease-out"
            >
              <ShareProfileCard
                profile={profile}
                theme={cardTheme}
                metrics={activeMetrics}
                snapshot={snapshot}
                subjects={subjects}
                onReorderMetric={isEditing ? handleReorderMetric : undefined}
              />
            </div>
          </div>

          {/* Right: Smoothly Animated Edit Drawer (Identity + Drag & Drop Analytics) */}
          <div
            className={cn(
              "grid transition-all duration-300 ease-out",
              isEditing
                ? "grid-rows-[1fr] opacity-100 translate-y-0 lg:translate-x-0"
                : "pointer-events-none grid-rows-[0fr] opacity-0 -translate-y-2 lg:translate-y-0 lg:translate-x-4 lg:hidden"
            )}
          >
            <div className="overflow-hidden">
              <div className="flex flex-col gap-4 pt-1">
                {/* Editable Name & Bio */}
                <div className="flex flex-col gap-3 rounded-xl border bg-muted/20 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Profile Identity
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Name &amp; bio are editable
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="share-name" className="text-xs">
                        Display Name
                      </Label>
                      <Input
                        id="share-name"
                        value={profile.name ?? ""}
                        onChange={(e) =>
                          onUpdateProfile({ name: e.target.value })
                        }
                        placeholder="Your name"
                        maxLength={40}
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label className="text-xs">Avatar &amp; Banner</Label>
                      <div className="flex gap-2">
                        <input
                          ref={avatarInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageUpload(e, "avatar")}
                          className="hidden"
                        />
                        <input
                          ref={bannerInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageUpload(e, "banner")}
                          className="hidden"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => avatarInputRef.current?.click()}
                          className="flex-1 gap-1.5 text-xs"
                        >
                          <Upload className="size-3.5" />
                          Avatar
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => bannerInputRef.current?.click()}
                          className="flex-1 gap-1.5 text-xs"
                        >
                          <ImagePlus className="size-3.5" />
                          Banner
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="share-bio" className="text-xs">
                      Bio
                    </Label>
                    <Textarea
                      id="share-bio"
                      value={profile.bio ?? ""}
                      onChange={(e) => onUpdateProfile({ bio: e.target.value })}
                      placeholder="Write a short bio..."
                      rows={2}
                      maxLength={140}
                      className="resize-none text-xs"
                    />
                  </div>

                  {/* Quick Presets for Banner & Avatar */}
                  <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[11px] text-muted-foreground">
                        Banner:
                      </span>
                      {BANNER_PRESETS.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() =>
                            onUpdateProfile({ bannerUrl: p.url })
                          }
                          className={cn(
                            "rounded-md border px-2 py-0.5 text-[11px] transition-colors",
                            (profile.bannerUrl ?? null) === p.url
                              ? "border-primary bg-primary/10 text-foreground"
                              : "border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[11px] text-muted-foreground">
                        Avatar:
                      </span>
                      {AVATAR_PRESETS.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() =>
                            onUpdateProfile({ avatarUrl: p.url })
                          }
                          className={cn(
                            "rounded-md border px-2 py-0.5 text-[11px] transition-colors",
                            (profile.avatarUrl ?? null) === p.url
                              ? "border-primary bg-primary/10 text-foreground"
                              : "border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Drag & Drop Analytics Builder (Read-only data) */}
                <div className="flex flex-col gap-3 rounded-xl border bg-muted/20 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Card Analytics Layout
                    </span>
                    <Badge
                      variant="secondary"
                      className="gap-1 text-[11px] font-normal"
                    >
                      <Lock className="size-3" />
                      Study data is read-only
                    </Badge>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Drag and drop analytics below (or directly on the card) to
                    choose what appears and in what order.
                  </p>

                  {/* Active Drop Zone */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverActiveList(true);
                    }}
                    onDragLeave={() => setDragOverActiveList(false)}
                    onDrop={(e) => handleDropOnActiveList(e)}
                    className={cn(
                      "flex min-h-[92px] flex-col gap-1.5 rounded-lg border border-dashed p-2.5 transition-colors",
                      dragOverActiveList
                        ? "border-primary bg-primary/5"
                        : "border-border bg-background/50"
                    )}
                  >
                    <span className="px-1 text-[11px] font-medium text-muted-foreground">
                      Shown on Card ({activeMetrics.length})
                    </span>
                    {activeMetrics.length === 0 ? (
                      <div className="flex flex-1 items-center justify-center py-4 text-xs text-muted-foreground">
                        Drag analytics here to display on your card
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        {activeMetrics.map((id, idx) => {
                          const def = SHARE_METRIC_CATALOG.find(
                            (m) => m.id === id
                          );
                          if (!def) return null;
                          return (
                            <div
                              key={id}
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData(
                                  "text/plain",
                                  String(idx)
                                );
                                e.dataTransfer.effectAllowed = "move";
                              }}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={(e) => {
                                e.stopPropagation();
                                handleDropOnActiveList(e, idx);
                              }}
                              className="flex cursor-grab items-center justify-between gap-2 rounded-md border bg-background px-2.5 py-1.5 text-xs shadow-xs transition-transform active:cursor-grabbing"
                            >
                              <div className="flex items-center gap-2">
                                <GripVertical className="size-3.5 text-muted-foreground" />
                                <span className="font-medium">{def.label}</span>
                                <span className="font-mono text-[11px] text-muted-foreground">
                                  ({def.getValue(snapshot, subjects)})
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveMetric(id)}
                                aria-label={`Remove ${def.label}`}
                                className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                              >
                                <X className="size-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Available Analytics Pool */}
                  {availableMetrics.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-medium text-muted-foreground">
                        Available Analytics (drag to card or click +)
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {availableMetrics.map((def) => (
                          <div
                            key={def.id}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData(
                                "application/x-share-add",
                                def.id
                              );
                              e.dataTransfer.effectAllowed = "copy";
                            }}
                            className="inline-flex cursor-grab items-center gap-1.5 rounded-md border bg-background px-2.5 py-1 text-xs transition-colors hover:border-primary/50 active:cursor-grabbing"
                          >
                            <GripVertical className="size-3 text-muted-foreground" />
                            <span>{def.label}</span>
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {def.getValue(snapshot, subjects)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAddMetric(def.id)}
                              aria-label={`Add ${def.label}`}
                              className="ml-0.5 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                              <Plus className="size-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Cloud Share Link / Profile Link */}
                {isCloud ? (
                  <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-1.5 font-mono text-xs text-muted-foreground">
                    <span className="flex-1 truncate">{shareUrl}</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={handleCopy}
                      className="h-7 gap-1.5 px-2.5 text-xs"
                    >
                      {copied ? (
                        <Check className="size-3" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                      {copied ? "Copied" : "Copy"}
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Lock className="size-3.5 shrink-0" />
                      Local profile · Switch to Cloud for a public link
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-6 px-2 text-xs"
                      onClick={() => {
                        onOpenChange(false);
                        onOpenProfileData();
                      }}
                    >
                      Settings
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
