export type AppPage =
  | "dashboard"
  | "analytics"
  | "focus"
  | "subjects"
  | "plan"
  | "engram"
  | "story";

export type ClockStyle = "minimal" | "editorial" | "mono";
export type AccountType = "local" | "cloud";
export type SidebarLabelMode = "always" | "hover";

export interface SubjectTopic {
  id: string;
  name: string;
}

export interface SubjectItem {
  id: string;
  name: string;
  color: string;
  minutesStudied: number;
  weeklyGoalMinutes: number;
  topics: SubjectTopic[];
}

export interface StudySession {
  id: string;
  dateKey: string; // YYYY-MM-DD
  subjectId: string | null;
  topicName?: string;
  note?: string;
  minutes: number;
  focusRating?: number; // 1-5
  mode: "pomodoro" | "stopwatch" | "countdown" | "manual";
  timestamp: string; // ISO
}

export interface QuickNoteEntry {
  id: string;
  subjectId: string | null;
  content: string;
  createdAt: string; // ISO
}

export interface ExamPlanBlock {
  id: string;
  planId: string;
  subjectId: string;
  day: string;
  fromTime: string;
  toTime: string;
  completed: boolean;
}

export interface ExamPlan {
  id: string;
  title: string;
  startDate: string;
  examDate: string;
  offDays: number;
  blocks: ExamPlanBlock[];
}

export interface EngramEntry {
  id: string;
  categoryId: string | null;
  title: string;
  startDate: string;
  stageIndex: number; // 0: Start, 1: +1 Day, 2: +1 Week, 3: +1 Month, 4: +3 Months
}

export interface EngramCategory {
  id: string;
  name: string;
}

export type BackgroundFit = "cover" | "contain";

export type ShareMetricId =
  | "today"
  | "totalTime"
  | "streak"
  | "dailyAvg"
  | "target"
  | "sessions"
  | "subjects";

export type ShareCardTheme = "light" | "dark";

export interface CustomBackground {
  kind: "library" | "image" | "video";
  url: string;
  label: string;
  fit: BackgroundFit;
  zoom: number; // 50 - 200 (%)
}

export interface UserProfile {
  name: string;
  bio: string;
  primaryGoal: string;
  language: string;
  clockStyle: ClockStyle;
  sidebarLabelMode: SidebarLabelMode;
  accountType: AccountType;
  cloudHandle: string;
  playSound: boolean;
  playNotification: boolean;
  enablePenalty: boolean;
  pauseOnBlur: boolean;
  requireFullscreen: boolean;
  customBackground: CustomBackground | null;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
  shareCardMetrics?: ShareMetricId[];
  shareCardTheme?: ShareCardTheme;
  hasCompletedOnboarding?: boolean;
  enableSeasonalEvents?: boolean;
  redeemedAchievements?: string[];
  equippedAchievements?: string[];
  manualUnlockedAchievements?: string[];
}

export interface PenaltyRecord {
  lastPenaltyMinutes: number;
  totalPenaltyDebtMinutes: number;
  totalPenaltiesCount: number;
}

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}
