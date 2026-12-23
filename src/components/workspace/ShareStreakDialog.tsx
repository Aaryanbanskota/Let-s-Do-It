import { useState } from "react";
import { Check, Copy, Download, Flame, Lock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateKey, formatMinutesAsHoursMins } from "@/hooks/useStudyStore";
import type { SubjectItem, UserProfile } from "@/types/app";

interface ShareStreakDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: UserProfile;
  streak: number;
  todayMinutes: number;
  completionPercent: number;
  subjects: SubjectItem[];
  onOpenProfileData: () => void;
}

export function ShareStreakDialog({
  open,
  onOpenChange,
  profile,
  streak,
  todayMinutes,
  completionPercent,
  subjects,
  onOpenProfileData,
}: ShareStreakDialogProps) {
  const [copied, setCopied] = useState(false);

  const isCloud = profile.accountType === "cloud" && profile.cloudHandle;
  const shareUrl = isCloud
    ? `${window.location.origin}/#u/${profile.cloudHandle}`
    : "";

  const handleCopy = async () => {
    if (!isCloud) return;
    try {
      await navigator.clipboard.writeText(
        `${profile.name} — ${streak}-day study streak (${formatMinutesAsHoursMins(todayMinutes)} today, ${completionPercent}% target) on Let's Do It: ${shareUrl}`
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownloadReceipt = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 760;
    canvas.height = 960;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Receipt background
    ctx.fillStyle = "#0b0b0d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

    ctx.fillStyle = "#ffffff";
    ctx.font = "600 36px Georgia, serif";
    ctx.fillText("Let's Do It — Focus Receipt", 64, 108);

    ctx.fillStyle = "#9ca3af";
    ctx.font = "18px monospace";
    ctx.fillText(
      `${profile.name} · ${formatDateKey(new Date())}`,
      64,
      148
    );

    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath();
    ctx.moveTo(64, 180);
    ctx.lineTo(canvas.width - 64, 180);
    ctx.stroke();

    // Main stats
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 64px monospace";
    ctx.fillText(formatMinutesAsHoursMins(todayMinutes), 64, 276);

    ctx.fillStyle = "#9ca3af";
    ctx.font = "18px monospace";
    ctx.fillText(`STUDIED TODAY (${completionPercent}% OF TARGET)`, 64, 314);

    ctx.fillStyle = "#f59e0b";
    ctx.font = "600 28px monospace";
    ctx.fillText(`${streak} DAY STREAK`, 64, 380);

    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath();
    ctx.moveTo(64, 420);
    ctx.lineTo(canvas.width - 64, 420);
    ctx.stroke();

    ctx.fillStyle = "#9ca3af";
    ctx.font = "16px monospace";
    ctx.fillText("SUBJECTS LOGGED", 64, 464);

    const activeSubs = subjects.slice(0, 7);
    if (activeSubs.length === 0) {
      ctx.fillStyle = "#d1d5db";
      ctx.font = "20px sans-serif";
      ctx.fillText("General Deep Focus", 64, 512);
    } else {
      activeSubs.forEach((s, idx) => {
        const y = 512 + idx * 46;
        ctx.fillStyle = "#ffffff";
        ctx.font = "20px sans-serif";
        ctx.fillText(s.name, 64, y);
        ctx.fillStyle = "#9ca3af";
        ctx.font = "18px monospace";
        ctx.fillText(
          formatMinutesAsHoursMins(s.minutesStudied),
          canvas.width - 170,
          y
        );
      });
    }

    ctx.fillStyle = "#6b7280";
    ctx.font = "16px monospace";
    ctx.fillText("STOP PLANNING. START DOING.", 64, canvas.height - 68);

    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `focus-receipt-${formatDateKey(new Date())}.png`;
    a.click();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-normal">
            Share Daily Streak &amp; Receipt
          </DialogTitle>
          <DialogDescription>
            {isCloud
              ? "Anyone with your Cloud Profile link can view your streak, or download your Focus Receipt PNG."
              : "Download your Focus Receipt PNG, or switch to a Cloud Account for a public link."}
          </DialogDescription>
        </DialogHeader>

        <Button
          type="button"
          variant="outline"
          onClick={handleDownloadReceipt}
          className="w-full gap-2"
        >
          <Download className="size-4" />
          Download Focus Receipt (.png)
        </Button>

        {isCloud ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border bg-muted/40 p-5 text-center">
              <Badge className="mb-3 gap-1.5 font-mono text-xs">
                <Flame className="size-3.5" />
                {streak} Day Streak
              </Badge>
              <p className="font-heading text-3xl">{profile.name}</p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                @{profile.cloudHandle} · {formatMinutesAsHoursMins(todayMinutes)} today ({completionPercent}%)
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2 font-mono text-xs text-muted-foreground">
              <span className="flex-1 truncate">{shareUrl}</span>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={handleCopy}
                className="gap-1.5"
              >
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed p-5 text-center">
            <Lock className="size-7 text-muted-foreground" />
            <div className="flex flex-col gap-1">
              <p className="text-sm font-semibold">Local Profile Only</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Public profile links are disabled for Local accounts. Switch to
                a Cloud Account in Profile → Data &amp; Backup to get a shareable link.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                onOpenChange(false);
                onOpenProfileData();
              }}
            >
              Open Profile Settings
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
