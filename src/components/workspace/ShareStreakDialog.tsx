import { useEffect, useRef, useState } from "react";
import Peer, { type DataConnection } from "peerjs";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  Download,
  GripVertical,
  ImagePlus,
  Loader2,
  Lock,
  MapPin,
  MonitorSmartphone,
  Moon,
  Pencil,
  Plus,
  QrCode,
  ShieldCheck,
  Sun,
  Upload,
  Wifi,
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
import {
  ACHIEVEMENTS_CATALOG,
  RARITY_META,
  RARITY_RANK,
} from "@/lib/achievements";
import {
  encodeQrPayload,
  generateSessionToken,
  P2P_PEER_OPTIONS,
  type P2PMessage,
} from "@/lib/p2pProfileSync";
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
  initialPanel?: "none" | "edit" | "qr";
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
  onExportBackup: () => string;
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
  initialPanel = "none",
  profile,
  onUpdateProfile,
  stats,
  sessionsCount,
  subjects,
  onOpenProfileData,
  onExportBackup,
}: ShareStreakDialogProps) {
  const [panelMode, setPanelMode] = useState<"none" | "edit" | "qr">("none");
  const isEditing = panelMode === "edit";
  const isQrOpen = panelMode === "qr";
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [dragOverActiveList, setDragOverActiveList] = useState(false);

  // P2P QR state
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [peerPayload, setPeerPayload] = useState<string>("");
  const [p2pStatus, setP2pStatus] = useState<
    | "connecting"
    | "ready"
    | "incoming_auth"
    | "awaiting"
    | "transferred"
    | "rejected"
    | "error"
  >("connecting");
  const [incomingDevice, setIncomingDevice] = useState<{
    deviceName: string;
    location: string;
  } | null>(null);
  const [qrCopied, setQrCopied] = useState(false);

  const activeConnRef = useRef<DataConnection | null>(null);
  const approvedConnRef = useRef<DataConnection | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  // Reset or apply initialPanel whenever the dialog opens/closes
  useEffect(() => {
    if (!open) {
      setPanelMode("none");
      setQrDataUrl(null);
      setPeerPayload("");
      setP2pStatus("connecting");
      setIncomingDevice(null);
      activeConnRef.current = null;
      approvedConnRef.current = null;
    } else if (initialPanel !== "none") {
      setPanelMode(initialPanel);
    }
  }, [open, initialPanel]);

  const cardTheme: ShareCardTheme = profile.shareCardTheme ?? "dark";
  const activeMetrics: ShareMetricId[] =
    profile.shareCardMetrics && profile.shareCardMetrics.length > 0
      ? profile.shareCardMetrics
      : DEFAULT_METRICS;

  const availableMetrics = SHARE_METRIC_CATALOG.filter(
    (m) => !activeMetrics.includes(m.id)
  );
  const redeemedIds = new Set(profile.redeemedAchievements ?? []);
  const redeemedAchievements = ACHIEVEMENTS_CATALOG.filter((a) =>
    redeemedIds.has(a.id)
  );
  const equippedIds = profile.equippedAchievements ?? [];

  const toggleEquippedAchievement = (id: string) => {
    playTickSound(profile.playSound);
    const next = equippedIds.includes(id)
      ? equippedIds.filter((x) => x !== id)
      : [...equippedIds, id].slice(0, 6);
    onUpdateProfile({ equippedAchievements: next });
  };

  const handleEquipBest = () => {
    playTickSound(profile.playSound);
    const sortedBest = [...redeemedAchievements]
      .sort((a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity])
      .slice(0, 6)
      .map((a) => a.id);
    onUpdateProfile({ equippedAchievements: sortedBest });
  };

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
    setPanelMode((prev) => (prev === "edit" ? "none" : "edit"));
  };

  const toggleQr = () => {
    playTickSound(profile.playSound);
    setPanelMode((prev) => (prev === "qr" ? "none" : "qr"));
  };

  // Start P2P PeerJS session when QR panel is active
  useEffect(() => {
    if (!open || !isQrOpen) return;

    let destroyed = false;
    const sessionToken = generateSessionToken();
    setP2pStatus("connecting");
    setQrDataUrl(null);
    setPeerPayload("");
    setIncomingDevice(null);
    activeConnRef.current = null;
    approvedConnRef.current = null;

    const peer = new Peer(P2P_PEER_OPTIONS);

    peer.on("open", async (id) => {
      if (destroyed) return;
      const payload = encodeQrPayload(id, sessionToken);
      setPeerPayload(payload);
      try {
        const url = await QRCode.toDataURL(payload, {
          width: 320,
          margin: 2,
          color: { dark: "#09090b", light: "#ffffff" },
        });
        if (!destroyed) {
          setQrDataUrl(url);
          setP2pStatus("ready");
        }
      } catch {
        if (!destroyed) setP2pStatus("error");
      }
    });

    peer.on("connection", (conn) => {
      // Only allow one active connection per QR session
      if (destroyed || activeConnRef.current) {
        conn.close();
        return;
      }
      activeConnRef.current = conn;

      conn.on("data", (raw) => {
        if (destroyed) return;
        const msg = raw as P2PMessage;

        if (msg?.type === "auth_request") {
          // Verify one-time QR secret token
          if (msg.token !== sessionToken) {
            activeConnRef.current = null;
            conn.close();
            return;
          }
          setIncomingDevice({
            deviceName: msg.deviceName || "Unknown Device",
            location: msg.location || "Unknown Location",
          });
          setP2pStatus("incoming_auth");
          return;
        }

        if (msg?.type === "decision") {
          // Only honor decision from the explicitly approved connection
          if (conn !== approvedConnRef.current) {
            conn.close();
            return;
          }
          if (msg.accepted) {
            const backupMsg: P2PMessage = {
              type: "backup",
              json: onExportBackup(),
            };
            conn.send(backupMsg);
            setP2pStatus("transferred");
          } else {
            setP2pStatus("rejected");
            conn.close();
          }
        }
      });

      conn.on("close", () => {
        if (activeConnRef.current === conn) {
          activeConnRef.current = null;
        }
        if (approvedConnRef.current === conn) {
          approvedConnRef.current = null;
        }
      });
    });

    peer.on("error", () => {
      if (!destroyed) setP2pStatus("error");
    });

    return () => {
      destroyed = true;
      activeConnRef.current = null;
      approvedConnRef.current = null;
      peer.destroy();
    };
  }, [open, isQrOpen]);

  const handleApproveIncomingDevice = () => {
    const conn = activeConnRef.current;
    if (!conn) return;
    playTickSound(profile.playSound);
    approvedConnRef.current = conn;
    const response: P2PMessage = {
      type: "auth_response",
      approved: true,
      profile,
      snapshot,
      subjects,
    };
    conn.send(response);
    setP2pStatus("awaiting");
  };

  const handleDeclineIncomingDevice = () => {
    const conn = activeConnRef.current;
    playTickSound(profile.playSound);
    if (conn) {
      try {
        conn.send({
          type: "auth_response",
          approved: false,
        } satisfies P2PMessage);
      } catch {
        // ignore
      }
      conn.close();
    }
    activeConnRef.current = null;
    approvedConnRef.current = null;
    setIncomingDevice(null);
    setP2pStatus("rejected");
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
          panelMode !== "none" ? "sm:max-w-4xl" : "sm:max-w-[436px]"
        )}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Share Study Card</DialogTitle>
          <DialogDescription>
            Preview, customize, share via QR, and download your study profile card.
          </DialogDescription>
        </DialogHeader>

        <div
          className={cn(
            "grid grid-cols-1 items-start transition-all duration-300 ease-out",
            panelMode !== "none"
              ? "gap-6 lg:grid-cols-[380px_1fr]"
              : "gap-0 lg:grid-cols-1"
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
                  variant={isQrOpen ? "default" : "outline"}
                  onClick={toggleQr}
                  aria-label={isQrOpen ? "Close QR share" : "Share via QR"}
                  title={isQrOpen ? "Close QR share" : "Share via QR"}
                  className="transition-all duration-200"
                >
                  <QrCode className="size-3.5" />
                </Button>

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

          {/* Right: P2P QR Share Panel */}
          {isQrOpen && (
            <div className="animate-in fade-in-0 slide-in-from-right-3 flex min-w-0 w-full flex-col items-center gap-4 overflow-hidden rounded-2xl border border-border/60 bg-muted/20 p-4 text-center duration-200 sm:p-5">
              <div className="flex w-full min-w-0 items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Wifi className="size-4 text-primary" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Peer-to-Peer Sync
                  </span>
                </div>
                <Badge
                  variant={
                    p2pStatus === "transferred"
                      ? "default"
                      : p2pStatus === "rejected" || p2pStatus === "error"
                        ? "destructive"
                        : "secondary"
                  }
                  className="font-mono text-[10px]"
                >
                  {p2pStatus === "connecting" && "Connecting..."}
                  {p2pStatus === "ready" && "Ready to Scan"}
                  {p2pStatus === "incoming_auth" && "Approval Needed"}
                  {p2pStatus === "awaiting" && "Waiting Confirmation"}
                  {p2pStatus === "transferred" && "Synced!"}
                  {p2pStatus === "rejected" && "Declined"}
                  {p2pStatus === "error" && "Connection Error"}
                </Badge>
              </div>

              {p2pStatus === "incoming_auth" && incomingDevice ? (
                <div className="animate-in fade-in-0 zoom-in-95 flex w-full flex-col items-center gap-4 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5 text-center duration-200">
                  <div className="flex size-12 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/15 text-amber-400">
                    <ShieldCheck className="size-6" />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <p className="text-sm font-semibold text-foreground">
                      Incoming Login Request
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      This user is trying to log in to this account from{" "}
                      <strong className="text-foreground">
                        {incomingDevice.location}
                      </strong>{" "}
                      and is using{" "}
                      <strong className="text-foreground">
                        {incomingDevice.deviceName}
                      </strong>
                      .
                    </p>
                  </div>

                  <div className="flex w-full flex-wrap items-center justify-center gap-3 rounded-xl border border-border/60 bg-background/60 px-3 py-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <MonitorSmartphone className="size-3.5 text-foreground/70" />
                      {incomingDevice.deviceName}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5 text-foreground/70" />
                      {incomingDevice.location}
                    </span>
                  </div>

                  <div className="flex w-full gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleDeclineIncomingDevice}
                      className="flex-1"
                    >
                      Reject
                    </Button>
                    <Button
                      type="button"
                      onClick={handleApproveIncomingDevice}
                      className="flex-1 font-semibold"
                    >
                      Accept
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex size-48 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white p-3.5 shadow-lg sm:size-56">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="Scan QR to import profile"
                        className="size-full object-contain"
                      />
                    ) : p2pStatus === "error" ? (
                      <span className="px-4 text-xs text-zinc-600">
                        Could not initialize P2P session. Check your network and
                        reopen QR.
                      </span>
                    ) : (
                      <Loader2 className="size-7 animate-spin text-zinc-500" />
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-medium">
                      {p2pStatus === "awaiting"
                        ? "Approved! Waiting for the other device to accept login..."
                        : p2pStatus === "transferred"
                          ? "Profile data transferred peer-to-peer!"
                          : p2pStatus === "rejected"
                            ? "Login request was declined."
                            : "Open Profile → Import Profile on your other device"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Token-protected WebRTC link—works across any network or
                      region without a database.
                    </p>
                  </div>
                </>
              )}

              {peerPayload && (
                <div className="flex w-full min-w-0 items-center gap-2 rounded-lg border bg-background px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
                  <span className="min-w-0 flex-1 truncate">{peerPayload}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(peerPayload);
                        setQrCopied(true);
                        window.setTimeout(() => setQrCopied(false), 1800);
                      } catch {
                        // ignore
                      }
                    }}
                    className="h-6 shrink-0 gap-1 px-2 text-[11px]"
                  >
                    {qrCopied ? (
                      <Check className="size-3" />
                    ) : (
                      <Copy className="size-3" />
                    )}
                    {qrCopied ? "Copied" : "Copy"}
                  </Button>
                </div>
              )}
            </div>
          )}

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

                {/* Achievements on Card Picker */}
                <div className="flex flex-col gap-2.5 rounded-xl border bg-muted/20 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Achievements on Card
                    </span>
                    <div className="flex items-center gap-2">
                      {redeemedAchievements.length > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={handleEquipBest}
                          className="h-6 px-2 text-[11px]"
                        >
                          Equip the Best
                        </Button>
                      )}
                      <span className="text-[11px] text-muted-foreground">
                        {equippedIds.length} / 6
                      </span>
                    </div>
                  </div>
                  {redeemedAchievements.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Unlock &amp; open achievement chests while studying to
                      display badges on your card!
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {redeemedAchievements.map((ach) => {
                        const isEquipped = equippedIds.includes(ach.id);
                        const rarityMeta = RARITY_META[ach.rarity];
                        return (
                          <button
                            key={ach.id}
                            type="button"
                            onClick={() => toggleEquippedAchievement(ach.id)}
                            title={`${ach.title} (${rarityMeta.label}) — ${ach.description}`}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors",
                              isEquipped
                                ? "border-amber-400/60 bg-amber-500/15 text-foreground"
                                : "border-border bg-background text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <img
                              src={ach.iconSrc}
                              alt={ach.title}
                              style={{ imageRendering: "pixelated" }}
                              className="size-4 object-contain"
                            />
                            <span>{ach.title}</span>
                            <span
                              className={cn(
                                "rounded px-1 py-0.2 text-[9px] font-medium uppercase",
                                rarityMeta.badgeClass
                              )}
                            >
                              {rarityMeta.label}
                            </span>
                          </button>
                        );
                      })}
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
