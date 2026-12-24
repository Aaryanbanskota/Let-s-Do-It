import { useCallback, useEffect, useMemo, useState } from "react";

import type {
  EngramCategory,
  EngramEntry,
  ExamPlan,
  ExamPlanBlock,
  PenaltyRecord,
  QuickNoteEntry,
  StudySession,
  SubjectItem,
  TodoItem,
  UserProfile,
} from "@/types/app";

const STORAGE_KEY = "lets-do-it-store-v2";

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatMinutesAsHoursMins(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function calculatePenaltyMinutes(targetHours: number): number {
  const targetMins = Math.max(60, targetHours * 60);
  return Math.max(5, Math.round(targetMins * 0.02));
}

interface StoreState {
  targetHours: number;
  subjects: SubjectItem[];
  sessions: StudySession[];
  examPlans: ExamPlan[];
  engramCategories: EngramCategory[];
  engrams: EngramEntry[];
  quickNotes: string;
  quickNoteHistory: QuickNoteEntry[];
  todos: TodoItem[];
  profile: UserProfile;
  penalty: PenaltyRecord;
}

function createEmptyState(): StoreState {
  return {
    targetHours: 5,
    subjects: [],
    sessions: [],
    examPlans: [],
    engramCategories: [],
    engrams: [],
    quickNotes: "",
    quickNoteHistory: [],
    todos: [],
    profile: {
      name: "Focused Learner",
      bio: "Stop planning. Start doing.",
      primaryGoal: "Deep Focus & Mastery",
      language: "English",
      clockStyle: "mono",
      sidebarLabelMode: "always",
      accountType: "local",
      cloudHandle: "",
      playSound: true,
      playNotification: true,
      enablePenalty: true,
      pauseOnBlur: true,
      requireFullscreen: true,
      customBackground: null,
      avatarUrl: null,
      bannerUrl: null,
      shareCardMetrics: ["today", "totalTime", "streak", "subjects"],
      shareCardTheme: "dark",
      hasCompletedOnboarding: false,
      enableSeasonalEvents: true,
      redeemedAchievements: [],
      equippedAchievements: [],
      manualUnlockedAchievements: [],
    },
    penalty: {
      lastPenaltyMinutes: 0,
      totalPenaltyDebtMinutes: 0,
      totalPenaltiesCount: 0,
    },
  };
}

const MOVED_BG_FILES = new Set([
  "/images/bg-day.jpg",
  "/images/bg-night.jpg",
  "/images/cat.jpg",
  "/images/mans.jpg",
  "/images/pokimon.jpg",
  "/images/tom.jpg",
  "/images/window.jpg",
]);

function migrateBgPath(url: string | null | undefined): string | null | undefined {
  if (!url || !MOVED_BG_FILES.has(url)) return url;
  return url.replace("/images/", "/images/background-images/");
}

function loadState(): StoreState {
  const base = createEmptyState();
  if (typeof window === "undefined") return base;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    const mergedProfile = { ...base.profile, ...(parsed.profile ?? {}) };
    if (mergedProfile.customBackground) {
      mergedProfile.customBackground = {
        ...mergedProfile.customBackground,
        url: migrateBgPath(mergedProfile.customBackground.url) ?? mergedProfile.customBackground.url,
      };
    }
    mergedProfile.avatarUrl = migrateBgPath(mergedProfile.avatarUrl);
    mergedProfile.bannerUrl = migrateBgPath(mergedProfile.bannerUrl);
    const hasExistingData =
      (Array.isArray(parsed.sessions) && parsed.sessions.length > 0) ||
      (Array.isArray(parsed.subjects) && parsed.subjects.length > 0) ||
      (Array.isArray(parsed.examPlans) && parsed.examPlans.length > 0);
    if (mergedProfile.hasCompletedOnboarding === undefined) {
      mergedProfile.hasCompletedOnboarding = hasExistingData;
    }
    return {
      ...base,
      ...parsed,
      profile: mergedProfile,
      penalty: { ...base.penalty, ...(parsed.penalty ?? {}) },
    };
  } catch {
    return base;
  }
}

/**
 * Deducts `debtMinutes` from the most recent study sessions (today, yesterday, etc.)
 * and updates matching subject totals so penalty debt never stays stuck.
 */
function deductMinutesFromSessions(
  sessions: StudySession[],
  subjects: SubjectItem[],
  debtMinutes: number
): { sessions: StudySession[]; subjects: SubjectItem[]; deducted: number } {
  if (debtMinutes <= 0 || sessions.length === 0) {
    return { sessions, subjects, deducted: 0 };
  }

  let remaining = debtMinutes;
  const subjectDeductions = new Map<string, number>();

  const indexed = sessions.map((s, idx) => ({
    idx,
    ts: new Date(s.timestamp).getTime() || 0,
  }));
  indexed.sort((a, b) => b.ts - a.ts || b.idx - a.idx);

  const nextMinutes = sessions.map((s) => s.minutes);
  for (const item of indexed) {
    if (remaining <= 0) break;
    const avail = nextMinutes[item.idx];
    if (avail <= 0) continue;
    const take = Math.min(avail, remaining);
    nextMinutes[item.idx] = avail - take;
    remaining -= take;
    const subId = sessions[item.idx].subjectId;
    if (subId) {
      subjectDeductions.set(subId, (subjectDeductions.get(subId) ?? 0) + take);
    }
  }

  const deducted = debtMinutes - remaining;
  if (deducted === 0) {
    return { sessions, subjects, deducted: 0 };
  }

  const nextSessions = sessions
    .map((s, idx) => ({ ...s, minutes: nextMinutes[idx] }))
    .filter((s) => s.minutes > 0);

  const nextSubjects =
    subjectDeductions.size > 0
      ? subjects.map((sub) => {
          const subDeduct = subjectDeductions.get(sub.id) ?? 0;
          return subDeduct > 0
            ? { ...sub, minutesStudied: Math.max(0, sub.minutesStudied - subDeduct) }
            : sub;
        })
      : subjects;

  return { sessions: nextSessions, subjects: nextSubjects, deducted };
}

export function useStudyStore() {
  const [state, setState] = useState<StoreState>(loadState);
  const [settledPenaltyNotice, setSettledPenaltyNotice] = useState<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const todayKey = formatDateKey(new Date());

  const stats = useMemo(() => {
    const todayMinutes = state.sessions
      .filter((s) => s.dateKey === todayKey)
      .reduce((sum, s) => sum + s.minutes, 0);

    const targetMinutes = Math.max(60, state.targetHours * 60);
    const completionPercent = Math.min(
      100,
      Math.round((todayMinutes / targetMinutes) * 100)
    );
    const remainingMinutes = Math.max(0, targetMinutes - todayMinutes);

    const totalMinutesAll = state.sessions.reduce((sum, s) => sum + s.minutes, 0);
    const totalHoursSpent = Number((totalMinutesAll / 60).toFixed(1));

    const byDate = new Map<string, number>();
    for (const s of state.sessions) {
      byDate.set(s.dateKey, (byDate.get(s.dateKey) ?? 0) + s.minutes);
    }

    const activeDays = byDate.size;
    const dailyAverageMinutes =
      activeDays > 0 ? Math.round(totalMinutesAll / activeDays) : 0;

    let streak = 0;
    const cursor = new Date();
    if (!byDate.has(formatDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (
      byDate.has(formatDateKey(cursor)) &&
      (byDate.get(formatDateKey(cursor)) ?? 0) > 0
    ) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    let mostProductiveKey = "";
    let mostProductiveMins = 0;
    for (const [k, mins] of byDate.entries()) {
      if (mins > mostProductiveMins) {
        mostProductiveMins = mins;
        mostProductiveKey = k;
      }
    }

    const sortedSessions = [...state.sessions].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    const lastSession = sortedSessions[0] ?? null;

    return {
      todayKey,
      todayMinutes,
      targetMinutes,
      completionPercent,
      remainingMinutes,
      totalMinutesAll,
      totalHoursSpent,
      streak,
      dailyAverageMinutes,
      byDate,
      mostProductiveLabel: mostProductiveKey
        ? `${mostProductiveKey} (${formatMinutesAsHoursMins(mostProductiveMins)})`
        : "No sessions yet",
      lastProductiveLabel: lastSession
        ? `${lastSession.dateKey} · ${formatMinutesAsHoursMins(lastSession.minutes)}`
        : "No sessions yet",
    };
  }, [state.sessions, state.targetHours, todayKey]);

  const setTargetHours = useCallback((hours: number) => {
    const clamped = Math.min(16, Math.max(1, hours));
    setState((prev) => ({ ...prev, targetHours: clamped }));
  }, []);

  const logStudySession = useCallback(
    (
      minutes: number,
      subjectId: string | null,
      mode: StudySession["mode"],
      dateKeyOverride?: string,
      topicName?: string,
      note?: string,
      focusRating?: number
    ) => {
      const cleanMins = Math.max(1, Math.round(minutes));
      const dKey = dateKeyOverride ?? formatDateKey(new Date());
      const newSession: StudySession = {
        id: `ses-${Date.now()}`,
        dateKey: dKey,
        subjectId,
        topicName,
        note,
        minutes: cleanMins,
        focusRating,
        mode,
        timestamp: new Date().toISOString(),
      };

      setState((prev) => {
        const nextSubjects = subjectId
          ? prev.subjects.map((sub) =>
              sub.id === subjectId
                ? { ...sub, minutesStudied: sub.minutesStudied + cleanMins }
                : sub
            )
          : prev.subjects;

        const nextDebt = Math.max(0, prev.penalty.totalPenaltyDebtMinutes - cleanMins);

        return {
          ...prev,
          sessions: [...prev.sessions, newSession],
          subjects: nextSubjects,
          penalty: {
            ...prev.penalty,
            totalPenaltyDebtMinutes: nextDebt,
          },
        };
      });
    },
    []
  );

  const recordFullscreenPenalty = useCallback(
    (addedToActiveTimer = false): number => {
      let applied = 0;
      let deductedNow = 0;
      setState((prev) => {
        if (!prev.profile.enablePenalty) return prev;
        const mins = calculatePenaltyMinutes(prev.targetHours);
        applied = mins;

        // If the penalty was already added directly to the active countdown/pomodoro clock,
        // don't also leave it stuck in totalPenaltyDebtMinutes.
        if (addedToActiveTimer) {
          return {
            ...prev,
            penalty: {
              ...prev.penalty,
              lastPenaltyMinutes: mins,
              totalPenaltiesCount: prev.penalty.totalPenaltiesCount + 1,
            },
          };
        }

        // Otherwise deduct from existing studied minutes (today/yesterday) if available.
        const totalToSettle = prev.penalty.totalPenaltyDebtMinutes + mins;
        const result = deductMinutesFromSessions(
          prev.sessions,
          prev.subjects,
          totalToSettle
        );
        deductedNow = result.deducted;
        return {
          ...prev,
          sessions: result.sessions,
          subjects: result.subjects,
          penalty: {
            lastPenaltyMinutes: mins,
            totalPenaltyDebtMinutes: Math.max(0, totalToSettle - result.deducted),
            totalPenaltiesCount: prev.penalty.totalPenaltiesCount + 1,
          },
        };
      });
      if (deductedNow > 0) {
        setSettledPenaltyNotice(deductedNow);
      }
      return applied || calculatePenaltyMinutes(state.targetHours);
    },
    [state.targetHours]
  );

  // Automatically settle any leftover/stuck penalty debt against logged study minutes
  useEffect(() => {
    const debt = state.penalty.totalPenaltyDebtMinutes;
    if (debt <= 0 || stats.totalMinutesAll <= 0) return;

    const result = deductMinutesFromSessions(state.sessions, state.subjects, debt);
    if (result.deducted <= 0) return;

    setState((prev) => ({
      ...prev,
      sessions: result.sessions,
      subjects: result.subjects,
      penalty: {
        ...prev.penalty,
        totalPenaltyDebtMinutes: Math.max(
          0,
          prev.penalty.totalPenaltyDebtMinutes - result.deducted
        ),
      },
    }));
    setSettledPenaltyNotice(result.deducted);
  }, [state.penalty.totalPenaltyDebtMinutes, state.sessions, state.subjects, stats.totalMinutesAll]);

  useEffect(() => {
    if (settledPenaltyNotice === null) return;
    const id = window.setTimeout(() => setSettledPenaltyNotice(null), 5000);
    return () => window.clearTimeout(id);
  }, [settledPenaltyNotice]);

  const clearPenaltyDebt = useCallback(() => {
    setState((prev) => ({
      ...prev,
      penalty: {
        ...prev.penalty,
        totalPenaltyDebtMinutes: 0,
      },
    }));
  }, []);

  const addSubject = useCallback(
    (name: string, color = "#3b82f6", weeklyGoalMinutes = 0): string | null => {
      const trimmed = name.trim();
      if (!trimmed) return null;
      const newId = `sub-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        subjects: [
          ...prev.subjects,
          {
            id: newId,
            name: trimmed,
            color,
            minutesStudied: 0,
            weeklyGoalMinutes: Math.max(0, weeklyGoalMinutes),
            topics: [],
          },
        ],
      }));
      return newId;
    },
    []
  );

  const updateSubjectWeeklyGoal = useCallback(
    (subjectId: string, weeklyGoalMinutes: number) => {
      const clamped = Math.max(0, Math.min(3600, weeklyGoalMinutes));
      setState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) =>
          s.id === subjectId ? { ...s, weeklyGoalMinutes: clamped } : s
        ),
      }));
    },
    []
  );

  const addSubjectTopic = useCallback((subjectId: string, topicName: string) => {
    const trimmed = topicName.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              topics: [...(s.topics ?? []), { id: `top-${Date.now()}`, name: trimmed }],
            }
          : s
      ),
    }));
  }, []);

  const deleteSubject = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== id),
    }));
  }, []);

  const createExamPlan = useCallback(
    (title: string, startDate: string, examDate: string, offDays: number) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      setState((prev) => ({
        ...prev,
        examPlans: [
          ...prev.examPlans,
          {
            id: `plan-${Date.now()}`,
            title: trimmed,
            startDate,
            examDate,
            offDays: Math.max(0, offDays),
            blocks: [],
          },
        ],
      }));
    },
    []
  );

  const deleteExamPlan = useCallback((planId: string) => {
    setState((prev) => ({
      ...prev,
      examPlans: prev.examPlans.filter((p) => p.id !== planId),
    }));
  }, []);

  const addExamPlanBlock = useCallback(
    (planId: string, block: Omit<ExamPlanBlock, "id" | "planId" | "completed">) => {
      setState((prev) => ({
        ...prev,
        examPlans: prev.examPlans.map((plan) =>
          plan.id === planId
            ? {
                ...plan,
                blocks: [
                  ...plan.blocks,
                  {
                    ...block,
                    id: `blk-${Date.now()}`,
                    planId,
                    completed: false,
                  },
                ],
              }
            : plan
        ),
      }));
    },
    []
  );

  const toggleExamBlock = useCallback((planId: string, blockId: string) => {
    setState((prev) => ({
      ...prev,
      examPlans: prev.examPlans.map((plan) =>
        plan.id === planId
          ? {
              ...plan,
              blocks: plan.blocks.map((b) =>
                b.id === blockId ? { ...b, completed: !b.completed } : b
              ),
            }
          : plan
      ),
    }));
  }, []);

  const updateExamPlanBlock = useCallback(
    (
      planId: string,
      blockId: string,
      patch: Partial<Omit<ExamPlanBlock, "id" | "planId">>
    ) => {
      setState((prev) => ({
        ...prev,
        examPlans: prev.examPlans.map((plan) =>
          plan.id === planId
            ? {
                ...plan,
                blocks: plan.blocks.map((b) =>
                  b.id === blockId ? { ...b, ...patch } : b
                ),
              }
            : plan
        ),
      }));
    },
    []
  );

  const deleteExamPlanBlock = useCallback((planId: string, blockId: string) => {
    setState((prev) => ({
      ...prev,
      examPlans: prev.examPlans.map((plan) =>
        plan.id === planId
          ? {
              ...plan,
              blocks: plan.blocks.filter((b) => b.id !== blockId),
            }
          : plan
      ),
    }));
  }, []);

  const addEngramCategory = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      engramCategories: [
        ...prev.engramCategories,
        { id: `cat-${Date.now()}`, name: trimmed },
      ],
    }));
  }, []);

  const addEngramEntry = useCallback(
    (categoryId: string | null, title: string, startDate: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      setState((prev) => ({
        ...prev,
        engrams: [
          ...prev.engrams,
          {
            id: `eng-${Date.now()}`,
            categoryId,
            title: trimmed,
            startDate,
            stageIndex: 0,
          },
        ],
      }));
    },
    []
  );

  const advanceEngramStage = useCallback((engramId: string) => {
    setState((prev) => ({
      ...prev,
      engrams: prev.engrams.map((e) =>
        e.id === engramId
          ? { ...e, stageIndex: Math.min(4, e.stageIndex + 1) }
          : e
      ),
    }));
  }, []);

  const setQuickNotes = useCallback((notes: string) => {
    setState((prev) => ({ ...prev, quickNotes: notes }));
  }, []);

  const saveQuickNoteToHistory = useCallback(
    (content: string, subjectId: string | null) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      setState((prev) => ({
        ...prev,
        quickNotes: "",
        quickNoteHistory: [
          {
            id: `qn-${Date.now()}`,
            subjectId,
            content: trimmed,
            createdAt: new Date().toISOString(),
          },
          ...(prev.quickNoteHistory ?? []),
        ],
      }));
    },
    []
  );

  const deleteQuickNoteFromHistory = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      quickNoteHistory: (prev.quickNoteHistory ?? []).filter((n) => n.id !== id),
    }));
  }, []);

  const addTodo = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      todos: [
        ...(prev.todos ?? []),
        { id: `todo-${Date.now()}`, text: trimmed, done: false },
      ],
    }));
  }, []);

  const toggleTodo = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      todos: (prev.todos ?? []).map((t) =>
        t.id === id ? { ...t, done: !t.done } : t
      ),
    }));
  }, []);

  const deleteTodo = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      todos: (prev.todos ?? []).filter((t) => t.id !== id),
    }));
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  }, []);

  const resetAllData = useCallback(() => {
    setState(createEmptyState());
  }, []);

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(
      {
        version: 2,
        exportedAt: new Date().toISOString(),
        data: state,
      },
      null,
      2
    );
  }, [state]);

  const importBackupJson = useCallback((rawText: string): boolean => {
    try {
      const parsed = JSON.parse(rawText) as { data?: Partial<StoreState> } | Partial<StoreState>;
      const payload =
        "data" in parsed && parsed.data ? parsed.data : (parsed as Partial<StoreState>);
      if (!payload || typeof payload !== "object") return false;
      const base = createEmptyState();
      setState({
        ...base,
        ...payload,
        profile: { ...base.profile, ...(payload.profile ?? {}) },
        penalty: { ...base.penalty, ...(payload.penalty ?? {}) },
        subjects: Array.isArray(payload.subjects) ? payload.subjects : [],
        sessions: Array.isArray(payload.sessions) ? payload.sessions : [],
        examPlans: Array.isArray(payload.examPlans) ? payload.examPlans : [],
        engramCategories: Array.isArray(payload.engramCategories)
          ? payload.engramCategories
          : [],
        engrams: Array.isArray(payload.engrams) ? payload.engrams : [],
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  return {
    state,
    stats,
    settledPenaltyNotice,
    setTargetHours,
    logStudySession,
    recordFullscreenPenalty,
    clearPenaltyDebt,
    addSubject,
    updateSubjectWeeklyGoal,
    addSubjectTopic,
    deleteSubject,
    createExamPlan,
    deleteExamPlan,
    addExamPlanBlock,
    toggleExamBlock,
    updateExamPlanBlock,
    deleteExamPlanBlock,
    addEngramCategory,
    addEngramEntry,
    advanceEngramStage,
    setQuickNotes,
    saveQuickNoteToHistory,
    deleteQuickNoteFromHistory,
    addTodo,
    toggleTodo,
    deleteTodo,
    updateProfile,
    resetAllData,
    exportBackupJson,
    importBackupJson,
  };
}
