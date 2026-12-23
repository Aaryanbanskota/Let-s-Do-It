import { useRef, useState } from "react";
import {
  Bell,
  Cloud,
  Download,
  HardDrive,
  Image as ImageIcon,
  Palette,
  RotateCcw,
  Settings,
  Sliders,
  Upload,
  UserCircle2,
  Video,
} from "lucide-react";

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
  UserProfile,
} from "@/types/app";

interface ProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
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
  | "preferences";

const LIBRARY_BACKGROUNDS: { label: string; url: string }[] = [
  { label: "Daylight Street", url: "/images/bg-day.jpg" },
  { label: "Night Skyline", url: "/images/bg-night.jpg" },
  { label: "Cat", url: "/images/cat.jpg" },
  { label: "Study Desk", url: "/images/mans.jpg" },
  { label: "Pokimon", url: "/images/pokimon.jpg" },
  { label: "Tom", url: "/images/tom.jpg" },
  { label: "Window", url: "/images/window.jpg" },
];

export function ProfileDialog({
  open,
  onOpenChange,
  profile,
  targetHours,
  onChangeTargetHours,
  onUpdateProfile,
  timePreference,
  onSetTimePreference,
  onResetData,
  onExportBackup,
  onImportBackup,
}: ProfileDialogProps) {
  const [section, setSection] = useState<ProfileSection>("general");
  const [handleInput, setHandleInput] = useState(
    profile.cloudHandle || "focused-user"
  );
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bgUploadRef = useRef<HTMLInputElement>(null);

  const initials = profile.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const currentBg = profile.customBackground;

  const handleSwitchToCloud = () => {
    const cleanHandle = handleInput
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "-");
    onUpdateProfile({
      accountType: "cloud",
      cloudHandle: cleanHandle || "focused-user",
    });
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
    { id: "preferences", label: "Preferences", icon: Sliders },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[94vw] max-w-4xl overflow-hidden border-border/70 bg-card/95 p-0 backdrop-blur-2xl sm:max-w-4xl">
        <div className="grid min-h-[560px] sm:grid-cols-[240px_1fr]">
          {/* Left Modal Rail */}
          <div className="flex flex-col justify-between border-b border-border/50 bg-muted/25 p-6 sm:border-r sm:border-b-0">
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-3">
                <Avatar className="size-12">
                  <AvatarFallback className="font-mono text-sm font-semibold">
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

              <nav className="flex flex-col gap-1.5">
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
                        "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors",
                        active
                          ? "bg-background font-medium text-foreground shadow-sm"
                          : "text-muted-foreground hover:bg-background/50 hover:text-foreground"
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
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
          <div className="flex min-w-0 flex-col gap-5 overflow-y-auto p-7 sm:max-h-[82vh] sm:p-9">
            <DialogHeader>
              <DialogTitle className="font-heading text-3xl font-normal">
                {section === "general" && "General Settings"}
                {section === "profile" && "Your Profile"}
                {section === "appearance" && "Themes & Background"}
                {section === "data" && "Data, Cloud & Backup"}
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

            {/* 3. THEMES & BACKGROUND */}
            {section === "appearance" && (
              <div className="flex flex-col gap-5">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="flex flex-col gap-2">
                    <Label>Theme Mode</Label>
                    <Select
                      value={timePreference}
                      onValueChange={(val) =>
                        val && onSetTimePreference(val as TimePreference)
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="auto">
                            Auto (06:00 / 18:00)
                          </SelectItem>
                          <SelectItem value="day">Daylight</SelectItem>
                          <SelectItem value="night">Nocturnal</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>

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

                <div className="flex items-center justify-between rounded-xl border p-4">
                  <div className="flex items-center gap-3">
                    {profile.accountType === "cloud" ? (
                      <Cloud className="size-5 text-primary" />
                    ) : (
                      <HardDrive className="size-5 text-muted-foreground" />
                    )}
                    <div>
                      <p className="text-sm font-semibold">
                        {profile.accountType === "cloud"
                          ? `Cloud Account (@${profile.cloudHandle})`
                          : "Local Account (Default)"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {profile.accountType === "cloud"
                          ? "Public streak link is active."
                          : "Data stays on this device. Public streak link is off."}
                      </p>
                    </div>
                  </div>
                  <Badge variant={profile.accountType === "cloud" ? "default" : "secondary"}>
                    {profile.accountType === "cloud" ? "Cloud" : "Local"}
                  </Badge>
                </div>

                {profile.accountType === "local" ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={handleInput}
                      onChange={(e) => setHandleInput(e.target.value)}
                      placeholder="Choose a public handle"
                      className="font-mono text-xs"
                    />
                    <Button type="button" onClick={handleSwitchToCloud}>
                      Switch to Cloud
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onUpdateProfile({ accountType: "local" })}
                  >
                    Switch Back to Local Account
                  </Button>
                )}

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

            {/* 5. PREFERENCES */}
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
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
