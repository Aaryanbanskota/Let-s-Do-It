import { useEffect, useRef, useState } from "react";
import Peer, { type DataConnection } from "peerjs";
import {
  Bell,
  CheckCircle2,
  Cloud,
  Download,
  HardDrive,
  Image as ImageIcon,
  Loader2,
  Palette,
  QrCode,
  RotateCcw,
  Settings,
  Sliders,
  Sparkles,
  Upload,
  UserCircle2,
  Video,
  XCircle,
} from "lucide-react";
import { QrScannerBox } from "@/components/workspace/QrScannerBox";
import {
  ShareProfileCard,
  type ShareAnalyticsSnapshot,
} from "@/components/workspace/ShareProfileCard";
import {
  getApproxLocation,
  getDeviceLabel,
  P2P_PEER_OPTIONS,
  type P2PMessage,
  type QrConnectTarget,
} from "@/lib/p2pProfileSync";
import { getActiveSeasonalEvent, SEASONAL_EVENTS } from "@/lib/seasonalEvents";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { NumericStepper } from "@/components/ui/numeric-stepper";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { formatDateKey } from "@/hooks/useStudyStore";
import type { TimePreference } from "@/hooks/useTimeOfDay";
import { playTickSound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type {
  BackgroundFit,
  ClockStyle,
  CustomBackground,
  SidebarLabelMode,
  SubjectItem,
  UserProfile,
} from "@/types/app";

interface ProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialSection?: ProfileSection;
  pendingQrTarget?: QrConnectTarget | null;
  onClearPendingQr?: () => void;
  profile: UserProfile;
  targetHours: number;
  onChangeTargetHours: (hours: number) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  timePreference: TimePreference;
  onSetTimePreference: (pref: TimePreference) => void;
  onResetData: () => void;
  onExportBackup: () => string;
  onImportBackup: (json: string) => boolean;
}

type ProfileSection =
  | "general"
  | "profile"
  | "appearance"
  | "data"
  | "import"
  | "preferences";

const LIBRARY_BACKGROUNDS: { label: string; url: string }[] = [
  { label: "Daylight Street", url: "/images/background-images/bg-day.jpg" },
  { label: "Night Skyline", url: "/images/background-images/bg-night.jpg" },
  { label: "Cat", url: "/images/background-images/cat.jpg" },
  { label: "Study Desk", url: "/images/background-images/mans.jpg" },
  { label: "Pokimon", url: "/images/background-images/pokimon.jpg" },
  { label: "Tom", url: "/images/background-images/tom.jpg" },
  { label: "Window", url: "/images/background-images/window.jpg" },
];

export function ProfileDialog({
  open,
  onOpenChange,
  initialSection,
  pendingQrTarget,
  onClearPendingQr,
  profile,
  targetHours,
  onChangeTargetHours,
  onUpdateProfile,
  onResetData,
  onExportBackup,
  onImportBackup,
}: ProfileDialogProps) {
  const [section, setSection] = useState<ProfileSection>("general");
  const [cloudNotice, setCloudNotice] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bgUploadRef = useRef<HTMLInputElement>(null);

  // P2P Import Profile state
  const [importPhase, setImportPhase] = useState<
    | "scan"
    | "connecting"
    | "awaiting_approval"
    | "confirm"
    | "importing"
    | "done"
    | "rejected"
    | "error"
  >("scan");
  const [importError, setImportError] = useState<string | null>(null);
  const [remotePreview, setRemotePreview] = useState<{
    profile: UserProfile;
    snapshot: ShareAnalyticsSnapshot;
    subjects: SubjectItem[];
  } | null>(null);
  const importPeerRef = useRef<Peer | null>(null);
  const importConnRef = useRef<DataConnection | null>(null);

  const cleanupImportPeer = () => {
    importConnRef.current?.close();
    importConnRef.current = null;
    importPeerRef.current?.destroy();
    importPeerRef.current = null;
  };

  useEffect(() => {
    if (!open) {
      cleanupImportPeer();
      setImportPhase("scan");
      setRemotePreview(null);
      setImportError(null);
    } else if (initialSection) {
      setSection(initialSection);
    }
  }, [open, initialSection]);

  useEffect(() => {
    if (open && pendingQrTarget) {
      setSection("import");
      void handleConnectToPeer(pendingQrTarget);
      onClearPendingQr?.();
    }
  }, [open, pendingQrTarget]);

  const handleConnectToPeer = async (target: QrConnectTarget) => {
    cleanupImportPeer();
    setImportPhase("connecting");
    setImportError(null);
    setRemotePreview(null);

    const deviceName = getDeviceLabel();
    const location = await getApproxLocation();

    const peer = new Peer(P2P_PEER_OPTIONS);
    importPeerRef.current = peer;

    peer.on("open", () => {
      const conn = peer.connect(target.peerId, { reliable: true });
      importConnRef.current = conn;

      conn.on("open", () => {
        setImportPhase("awaiting_approval");
        const authMsg: P2PMessage = {
          type: "auth_request",
          token: target.token,
          deviceName,
          location,
        };
        conn.send(authMsg);
      });

      conn.on("data", (raw) => {
        const msg = raw as P2PMessage;
        if (msg?.type === "auth_response") {
          if (msg.approved) {
            setRemotePreview({
              profile: msg.profile,
              snapshot: msg.snapshot,
              subjects: msg.subjects,
            });
            setImportPhase("confirm");
          } else {
            setImportPhase("rejected");
            cleanupImportPeer();
          }
        } else if (msg?.type === "backup") {
          const ok = onImportBackup(msg.json);
          if (ok) {
            setImportPhase("done");
          } else {
            setImportError("Received invalid profile backup data.");
            setImportPhase("error");
          }
          cleanupImportPeer();
        }
      });

      conn.on("error", () => {
        setImportError(
          "Could not reach the other device. Make sure its QR screen is open."
        );
        setImportPhase("error");
        cleanupImportPeer();
      });

      conn.on("close", () => {
        setImportPhase((prev) =>
          prev === "connecting" ||
          prev === "awaiting_approval" ||
          prev === "importing"
            ? "error"
            : prev
        );
      });
    });

    peer.on("error", () => {
      setImportError(
        "Peer-to-peer connection failed. Please try scanning again."
      );
      setImportPhase("error");
      cleanupImportPeer();
    });
  };

  const handleRejectImport = () => {
    playTickSound(profile.playSound);
    try {
      importConnRef.current?.send({ type: "decision", accepted: false } satisfies P2PMessage);
    } catch {
      // ignore
    }
    cleanupImportPeer();
    setRemotePreview(null);
    setImportPhase("rejected");
  };

  const handleAcceptLogin = () => {
    playTickSound(profile.playSound);
    setImportPhase("importing");
    try {
      importConnRef.current?.send({ type: "decision", accepted: true } satisfies P2PMessage);
    } catch {
      setImportError("Connection lost before login could start.");
      setImportPhase("error");
      cleanupImportPeer();
    }
  };

  const initials = profile.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const currentBg = profile.customBackground;

  const handleCloudComingSoon = () => {
    playTickSound(profile.playSound);
    setCloudNotice(true);
  };

  const handleDownloadBackup = () => {
    playTickSound(profile.playSound);
    const json = onExportBackup();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lets-do-it-backup-${formatDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage("Backup downloaded! You can import this file on any device.");
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportBackup(String(reader.result ?? ""));
      setBackupMessage(
        ok
          ? "Backup restored! All subjects, sessions, plans, and settings are loaded."
          : "Invalid backup file. Please choose a valid Let's Do It .json backup."
      );
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleBackgroundUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith("video/");

    if (isVideo || file.size > 1_800_000) {
      // Use object URL for video or large files for instant zero-lag playback
      const objectUrl = URL.createObjectURL(file);
      onUpdateProfile({
        customBackground: {
          kind: isVideo ? "video" : "image",
          url: objectUrl,
          label: file.name,
          fit: currentBg?.fit ?? "cover",
          zoom: currentBg?.zoom ?? 100,
        },
      });
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        onUpdateProfile({
          customBackground: {
            kind: "image",
            url: String(reader.result ?? ""),
            label: file.name,
            fit: currentBg?.fit ?? "cover",
            zoom: currentBg?.zoom ?? 100,
          },
        });
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  };

  const updateCustomBg = (patch: Partial<CustomBackground>) => {
    if (!currentBg) return;
    onUpdateProfile({
      customBackground: { ...currentBg, ...patch },
    });
  };

  const navButtons: { id: ProfileSection; label: string; icon: typeof Settings }[] = [
    { id: "general", label: "General", icon: Settings },
    { id: "profile", label: "Profile", icon: UserCircle2 },
    { id: "appearance", label: "Themes & Background", icon: Palette },
    { id: "data", label: "Data & Backup", icon: HardDrive },
    { id: "import", label: "Import Profile", icon: QrCode },
    { id: "preferences", label: "Preferences", icon: Sliders },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88dvh] w-[94vw] max-w-4xl flex-col overflow-hidden border-border/70 bg-card/95 p-0 backdrop-blur-2xl sm:max-w-4xl">
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto sm:grid sm:min-h-[560px] sm:grid-cols-[240px_1fr] sm:overflow-hidden">
          {/* Left Modal Rail */}
          <div className="flex shrink-0 flex-col justify-between border-b border-border/50 bg-muted/25 p-4 sm:border-r sm:border-b-0 sm:p-6">
            <div className="flex flex-col gap-4 sm:gap-6">
              <div className="flex items-center gap-3">
                <Avatar className="size-10 sm:size-12">
                  <AvatarFallback className="font-mono text-xs font-semibold sm:text-sm">
                    {initials || "FL"}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{profile.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {profile.primaryGoal || "Deep Focus"}
                  </p>
                  <Badge variant="secondary" className="mt-1 font-mono text-[10px]">
                    {profile.accountType === "cloud" ? "Cloud" : "Local"}
                  </Badge>
                </div>
              </div>

              <nav className="flex flex-wrap gap-1.5 sm:flex-col">
                {navButtons.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        playTickSound(profile.playSound);
                        setSection(item.id);
                      }}
                      className={cn(
                        "flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors sm:gap-2.5 sm:px-3.5 sm:py-2.5 sm:text-sm",
                        active
                          ? "bg-background font-medium text-foreground shadow-sm"
                          : "text-muted-foreground hover:bg-background/50 hover:text-foreground"
                      )}
                    >
                      <Icon className="size-3.5 shrink-0 sm:size-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <p className="hidden font-mono text-[10px] uppercase tracking-wider text-muted-foreground sm:block">
              Let&apos;s Do It · Settings
            </p>
          </div>

          {/* Right Detail Panel */}
          <div className="flex min-w-0 flex-col gap-5 p-5 pb-8 sm:max-h-[82vh] sm:overflow-y-auto sm:p-9">
            <DialogHeader>
              <DialogTitle className="font-heading text-3xl font-normal">
                {section === "general" && "General Settings"}
                {section === "profile" && "Your Profile"}
                {section === "appearance" && "Themes & Background"}
                {section === "data" && "Data, Cloud & Backup"}
                {section === "import" && "Import Profile via QR"}
                {section === "preferences" && "Sound & Focus Preferences"}
              </DialogTitle>
              <DialogDescription>
                {section === "general" &&
                  "Configure daily target hours, language, and fullscreen enforcement."}
                {section === "profile" &&
                  "Customize your display name, focus mantra, and study goal."}
                {section === "appearance" &&
                  "Choose Day/Night theme, clock style, sidebar labels, or upload an image, GIF, or video background."}
                {section === "data" &&
                  "Export or import a full .json backup across devices, or switch to Cloud."}
                {section === "import" &&
                  "Scan a Share QR code from another device to preview and log in peer-to-peer."}
                {section === "preferences" &&
                  "Configure UI sound effects, notifications, and window-blur protection."}
              </DialogDescription>
            </DialogHeader>

            <Separator />

            {/* 1. GENERAL (Default First Tab) */}
            {section === "general" && (
              <div className="flex flex-col gap-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <Label>Daily Target Hours</Label>
                    <NumericStepper
                      value={targetHours}
                      min={1}
                      max={16}
                      suffix="h / day"
                      onChange={(val) => {
                        playTickSound(profile.playSound);
                        onChangeTargetHours(val);
                      }}
                      className="h-9"
                      inputClassName="text-sm"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label>Language</Label>
                    <Select
                      value={profile.language}
                      onValueChange={(val) =>
                        val && onUpdateProfile({ language: val })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="English">English</SelectItem>
                          <SelectItem value="Hindi">Hindi</SelectItem>
                          <SelectItem value="Spanish">Spanish</SelectItem>
                          <SelectItem value="French">French</SelectItem>
                          <SelectItem value="Japanese">Japanese</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border/50 bg-muted/20 p-4">
                  <div>
                    <Label htmlFor="gen-fullscreen">
                      Require Fullscreen Mode
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      When off, you can browse and study without forceful fullscreen lock-in.
                    </p>
                  </div>
                  <Switch
                    id="gen-fullscreen"
                    checked={profile.requireFullscreen ?? true}
                    onCheckedChange={(v) =>
                      onUpdateProfile({ requireFullscreen: v })
                    }
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border/50 bg-muted/20 p-4">
                  <div>
                    <Label htmlFor="gen-sound">UI Sound Effects</Label>
                    <p className="text-xs text-muted-foreground">
                      Play subtle clicks and completion chimes.
                    </p>
                  </div>
                  <Switch
                    id="gen-sound"
                    checked={profile.playSound}
                    onCheckedChange={(v) => onUpdateProfile({ playSound: v })}
                  />
                </div>
              </div>
            )}

            {/* 2. PROFILE */}
            {section === "profile" && (
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="profile-name">Display Name</Label>
                  <Input
                    id="profile-name"
                    value={profile.name}
                    onChange={(e) => onUpdateProfile({ name: e.target.value })}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="profile-goal">Primary Focus / Exam Goal</Label>
                  <Input
                    id="profile-goal"
                    value={profile.primaryGoal ?? ""}
                    onChange={(e) =>
                      onUpdateProfile({ primaryGoal: e.target.value })
                    }
                    placeholder="e.g. Finals, USMLE, Coding"
                  />
                </div>

                <div className="flex flex-col gap-2 sm:col-span-2">
                  <Label htmlFor="profile-bio">Focus Mantra / Bio</Label>
                  <Input
                    id="profile-bio"
                    value={profile.bio ?? ""}
                    onChange={(e) => onUpdateProfile({ bio: e.target.value })}
                    placeholder="e.g. Stop planning. Start doing."
                  />
                </div>
              </div>
            )}

            {/* 3. THEMES & BACKGROUND (Locked to Night Mode; Clock, Sidebar & Backgrounds editable) */}
            {section === "appearance" && (
              <div className="flex flex-col gap-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <Label>Clock Style</Label>
                    <Select
                      value={profile.clockStyle}
                      onValueChange={(val) =>
                        val && onUpdateProfile({ clockStyle: val as ClockStyle })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="mono">Digital Mono</SelectItem>
                          <SelectItem value="editorial">Editorial Serif</SelectItem>
                          <SelectItem value="minimal">Minimal Sans</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label>Sidebar Labels</Label>
                    <Select
                      value={profile.sidebarLabelMode}
                      onValueChange={(val) =>
                        val &&
                        onUpdateProfile({
                          sidebarLabelMode: val as SidebarLabelMode,
                        })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="always">Always visible</SelectItem>
                          <SelectItem value="hover">Show on hover</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Background Library */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <Label>Background Library</Label>
                    <div className="flex items-center gap-2">
                      {currentBg && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            onUpdateProfile({ customBackground: null })
                          }
                          className="h-7 text-xs"
                        >
                          Use Auto Day/Night
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => bgUploadRef.current?.click()}
                        className="h-7 gap-1.5 text-xs"
                      >
                        <Upload className="size-3.5" />
                        Upload Image / GIF / Video
                      </Button>
                      <input
                        ref={bgUploadRef}
                        type="file"
                        accept="image/*,video/*"
                        onChange={handleBackgroundUpload}
                        className="hidden"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-7">
                    {LIBRARY_BACKGROUNDS.map((bg) => {
                      const active = currentBg?.url === bg.url;
                      return (
                        <button
                          key={bg.url}
                          type="button"
                          onClick={() => {
                            playTickSound(profile.playSound);
                            onUpdateProfile({
                              customBackground: {
                                kind: "library",
                                url: bg.url,
                                label: bg.label,
                                fit: currentBg?.fit ?? "cover",
                                zoom: currentBg?.zoom ?? 100,
                              },
                            });
                          }}
                          className={cn(
                            "group relative aspect-video overflow-hidden rounded-lg border-2 transition-all",
                            active
                              ? "border-primary ring-2 ring-primary/30"
                              : "border-border/50 hover:border-foreground/50"
                          )}
                          title={bg.label}
                        >
                          <img
                            src={bg.url}
                            alt={bg.label}
                            className="h-full w-full object-cover transition-transform group-hover:scale-105"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Background Fit & Zoom Controls */}
                {currentBg && (
                  <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-muted/20 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-medium">
                        {currentBg.kind === "video" ? (
                          <Video className="size-4 text-primary" />
                        ) : (
                          <ImageIcon className="size-4 text-primary" />
                        )}
                        <span className="truncate max-w-52">
                          Active: {currentBg.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 rounded-lg border bg-background p-0.5">
                        {(["cover", "contain"] as BackgroundFit[]).map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => updateCustomBg({ fit: f })}
                            className={cn(
                              "rounded-md px-2.5 py-1 font-mono text-[11px] capitalize transition-colors",
                              currentBg.fit === f
                                ? "bg-primary text-primary-foreground"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {f === "cover" ? "Fill" : "Original Fit"}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="font-mono text-xs text-muted-foreground">
                        Zoom ({currentBg.zoom}%)
                      </span>
                      <input
                        type="range"
                        min={50}
                        max={200}
                        step={5}
                        value={currentBg.zoom}
                        onChange={(e) =>
                          updateCustomBg({ zoom: Number(e.target.value) })
                        }
                        className="flex-1 accent-primary"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 4. DATA & BACKUP */}
            {section === "data" && (
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-muted/20 p-4">
                  <div>
                    <p className="text-sm font-semibold">
                      Device Backup (.json)
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Save a backup of your local account and import it on any
                      other laptop or browser.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleDownloadBackup}
                      className="gap-1.5"
                    >
                      <Download className="size-3.5" />
                      Export Backup
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => fileInputRef.current?.click()}
                      className="gap-1.5"
                    >
                      <Upload className="size-3.5" />
                      Import Backup
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleFileImport}
                      className="hidden"
                    />
                  </div>
                  {backupMessage && (
                    <p className="font-mono text-[11px] text-primary">
                      {backupMessage}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-3 rounded-xl border p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <HardDrive className="size-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-semibold">
                          Local Account (Default)
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Data stays on this device. Cloud sync &amp; auth coming soon.
                        </p>
                      </div>
                    </div>
                    <Badge variant="secondary">Local</Badge>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCloudComingSoon}
                      aria-disabled="true"
                      className="gap-1.5 opacity-70"
                    >
                      <Cloud className="size-3.5" />
                      Switch to Cloud Account
                    </Button>
                  </div>

                  {cloudNotice && (
                    <div className="animate-in fade-in-0 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3.5 py-2.5 text-xs text-amber-200 duration-150">
                      This feature is going to come in later updates.
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div>
                    <p className="text-sm font-medium">Reset Local Study Data</p>
                    <p className="text-xs text-muted-foreground">
                      Clears all subjects, sessions, plans, and engrams.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={onResetData}
                    className="gap-1.5"
                  >
                    <RotateCcw className="size-3.5" />
                    Reset
                  </Button>
                </div>
              </div>
            )}

            {/* 5. IMPORT PROFILE (P2P QR SCANNER) */}
            {section === "import" && (
              <div className="flex flex-col gap-4">
                {importPhase === "scan" && (
                  <QrScannerBox onDetected={handleConnectToPeer} />
                )}

                {importPhase === "connecting" && (
                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/60 bg-muted/20 p-8 text-center">
                    <Loader2 className="size-8 animate-spin text-primary" />
                    <p className="text-sm font-medium">
                      Connecting peer-to-peer...
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Establishing direct WebRTC link with your other device.
                    </p>
                  </div>
                )}

                {importPhase === "awaiting_approval" && (
                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-8 text-center">
                    <Loader2 className="size-8 animate-spin text-amber-400" />
                    <p className="text-sm font-semibold">
                      Waiting for approval on the other device...
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Please click <strong>Accept</strong> on the device showing
                      the QR code to view the profile.
                    </p>
                  </div>
                )}

                {importPhase === "confirm" && remotePreview && (
                  <div className="flex flex-col items-center gap-4">
                    <p className="text-center text-sm font-semibold">
                      Are you trying to log in to this account with the profile?
                    </p>

                    <div className="flex w-full justify-center">
                      <ShareProfileCard
                        profile={remotePreview.profile}
                        theme={remotePreview.profile.shareCardTheme ?? "dark"}
                        metrics={
                          remotePreview.profile.shareCardMetrics ?? [
                            "today",
                            "totalTime",
                            "streak",
                            "subjects",
                          ]
                        }
                        snapshot={remotePreview.snapshot}
                        subjects={remotePreview.subjects}
                      />
                    </div>

                    <div className="flex w-full max-w-[380px] gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleRejectImport}
                        className="flex-1"
                      >
                        Reject
                      </Button>
                      <Button
                        type="button"
                        onClick={handleAcceptLogin}
                        className="flex-1 font-semibold"
                      >
                        Accept
                      </Button>
                    </div>
                  </div>
                )}

                {importPhase === "importing" && (
                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/60 bg-muted/20 p-8 text-center">
                    <Loader2 className="size-8 animate-spin text-primary" />
                    <p className="text-sm font-medium">
                      Importing profile &amp; study data...
                    </p>
                  </div>
                )}

                {importPhase === "done" && (
                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
                    <CheckCircle2 className="size-8 text-emerald-400" />
                    <p className="text-sm font-semibold text-emerald-300">
                      Logged in! Profile imported successfully.
                    </p>
                    <p className="text-xs text-muted-foreground">
                      All subjects, study sessions, plans, and settings are now
                      synced on this device.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onOpenChange(false)}
                    >
                      Continue to Workspace
                    </Button>
                  </div>
                )}

                {importPhase === "rejected" && (
                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/60 bg-muted/20 p-6 text-center">
                    <XCircle className="size-7 text-muted-foreground" />
                    <p className="text-sm font-medium">Login Rejected</p>
                    <p className="text-xs text-muted-foreground">
                      The connection was closed and no data was imported.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setImportPhase("scan")}
                    >
                      Scan Another QR
                    </Button>
                  </div>
                )}

                {importPhase === "error" && (
                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-center">
                    <XCircle className="size-7 text-destructive" />
                    <p className="text-sm font-medium text-destructive">
                      Connection Failed
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {importError ??
                        "Could not complete peer-to-peer transfer."}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setImportPhase("scan")}
                    >
                      Try Again
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* 6. PREFERENCES */}
            {section === "preferences" && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between rounded-xl border border-border/50 bg-muted/20 p-4">
                  <div className="flex items-center gap-3">
                    <Bell className="size-4 text-muted-foreground" />
                    <div>
                      <Label htmlFor="pref-sound">Play Sound</Label>
                      <p className="text-xs text-muted-foreground">
                        Subtle click ticks and focus completion chimes.
                      </p>
                    </div>
                  </div>
                  <Switch
                    id="pref-sound"
                    checked={profile.playSound}
                    onCheckedChange={(v) => onUpdateProfile({ playSound: v })}
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border/50 bg-muted/20 p-4">
                  <div>
                    <Label htmlFor="pref-notif">Play Notification</Label>
                    <p className="text-xs text-muted-foreground">
                      Alert when a Pomodoro or Countdown block finishes.
                    </p>
                  </div>
                  <Switch
                    id="pref-notif"
                    checked={profile.playNotification}
                    onCheckedChange={(v) =>
                      onUpdateProfile({ playNotification: v })
                    }
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border/50 bg-muted/20 p-4">
                  <div>
                    <Label htmlFor="pref-penalty">
                      Enable Fullscreen Exit Penalty
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Adds make-up minutes if you exit fullscreen during a timer.
                    </p>
                  </div>
                  <Switch
                    id="pref-penalty"
                    checked={profile.enablePenalty}
                    onCheckedChange={(v) => onUpdateProfile({ enablePenalty: v })}
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border/50 bg-muted/20 p-4">
                  <div>
                    <Label htmlFor="pref-blur">
                      Auto-Pause on Window Blur
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Pauses active timer if you Alt+Tab or switch windows.
                    </p>
                  </div>
                  <Switch
                    id="pref-blur"
                    checked={profile.pauseOnBlur ?? true}
                    onCheckedChange={(v) => onUpdateProfile({ pauseOnBlur: v })}
                  />
                </div>

                {(() => {
                  const activeEventId = getActiveSeasonalEvent();
                  const activeMeta = activeEventId
                    ? SEASONAL_EVENTS[activeEventId]
                    : null;
                  return (
                    <div className="flex items-center justify-between rounded-xl border border-border/50 bg-muted/20 p-4">
                      <div className="flex items-start gap-3">
                        <Sparkles className="mt-0.5 size-4 text-muted-foreground" />
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Label htmlFor="pref-events">Seasonal Events</Label>
                            {activeMeta && (
                              <Badge
                                variant="secondary"
                                className="font-mono text-[10px]"
                              >
                                {activeMeta.label} · {activeMeta.windowLabel}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Show seasonal effects (Christmas snow, Dashain,
                            Halloween) and special event study buddies.
                          </p>
                        </div>
                      </div>
                      <Switch
                        id="pref-events"
                        checked={profile.enableSeasonalEvents ?? true}
                        onCheckedChange={(v) =>
                          onUpdateProfile({ enableSeasonalEvents: v })
                        }
                      />
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
