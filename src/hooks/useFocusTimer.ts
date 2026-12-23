import { useCallback, useEffect, useRef, useState } from "react";

import {
  playFinishSound,
  playStartSound,
  playTickSound,
} from "@/lib/sound";
import type { StudySession } from "@/types/app";

export type TimerMode = StudySession["mode"];

interface UseFocusTimerOptions {
  onRequestConfirmation: (
    minutes: number,
    subjectId: string | null,
    mode: TimerMode
  ) => void;
  playSound: boolean;
}

export function useFocusTimer({
  onRequestConfirmation,
  playSound,
}: UseFocusTimerOptions) {
  const [timerMode, setTimerMode] = useState<TimerMode>("pomodoro");
  const [pomodoroMinutes, setPomodoroMinutes] = useState<number>(25);
  const [breakMinutes, setBreakMinutes] = useState<number>(5);
  const [countdownMinutes, setCountdownMinutes] = useState<number>(45);
  const [secondsValue, setSecondsValue] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isBreak, setIsBreak] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const elapsedSecondsRef = useRef<number>(0);

  const switchMode = useCallback(
    (nextMode: TimerMode) => {
      setIsRunning(false);
      setIsBreak(false);
      elapsedSecondsRef.current = 0;
      setElapsedSeconds(0);
      setTimerMode(nextMode);
      if (nextMode === "pomodoro") setSecondsValue(pomodoroMinutes * 60);
      else if (nextMode === "countdown") setSecondsValue(countdownMinutes * 60);
      else setSecondsValue(0);
    },
    [countdownMinutes, pomodoroMinutes]
  );

  const applyDeepWorkPreset = useCallback(
    (focusMins: number, brkMins: number) => {
      setIsRunning(false);
      setIsBreak(false);
      elapsedSecondsRef.current = 0;
      setElapsedSeconds(0);
      setTimerMode("pomodoro");
      setPomodoroMinutes(focusMins);
      setBreakMinutes(brkMins);
      setSecondsValue(focusMins * 60);
    },
    []
  );

  const updateCustomMinutes = useCallback(
    (mins: number) => {
      const clamped = Math.min(180, Math.max(1, mins));
      if (timerMode === "pomodoro") {
        setPomodoroMinutes(clamped);
        if (!isRunning && !isBreak) setSecondsValue(clamped * 60);
      } else if (timerMode === "countdown") {
        setCountdownMinutes(clamped);
        if (!isRunning && !isBreak) setSecondsValue(clamped * 60);
      }
    },
    [isBreak, isRunning, timerMode]
  );

  const addPenaltyMinutesToClock = useCallback(
    (penaltyMins: number) => {
      if (penaltyMins <= 0) return;
      if (timerMode !== "stopwatch" && !isBreak) {
        setSecondsValue((prev) => prev + penaltyMins * 60);
      }
    },
    [isBreak, timerMode]
  );

  const startBreak = useCallback(() => {
    setTimerMode("pomodoro");
    setIsBreak(true);
    elapsedSecondsRef.current = 0;
    setElapsedSeconds(0);
    setSecondsValue(breakMinutes * 60);
    playStartSound(playSound);
    setIsRunning(true);
  }, [breakMinutes, playSound]);

  const skipBreak = useCallback(() => {
    setIsRunning(false);
    setIsBreak(false);
    elapsedSecondsRef.current = 0;
    setElapsedSeconds(0);
    setSecondsValue(pomodoroMinutes * 60);
    playTickSound(playSound);
  }, [playSound, pomodoroMinutes]);

  const finish = useCallback(() => {
    setIsRunning(false);
    if (isBreak) {
      setIsBreak(false);
      elapsedSecondsRef.current = 0;
      setElapsedSeconds(0);
      setSecondsValue(pomodoroMinutes * 60);
      playFinishSound(playSound);
      return;
    }

    const elapsedSecs = elapsedSecondsRef.current;
    const loggedMinutes =
      elapsedSecs > 0 ? Math.max(1, Math.round(elapsedSecs / 60)) : 0;
    elapsedSecondsRef.current = 0;
    setElapsedSeconds(0);

    if (timerMode === "pomodoro") setSecondsValue(pomodoroMinutes * 60);
    else if (timerMode === "countdown") setSecondsValue(countdownMinutes * 60);
    else setSecondsValue(0);

    if (loggedMinutes > 0) {
      playFinishSound(playSound);
      onRequestConfirmation(loggedMinutes, selectedSubjectId, timerMode);
    } else {
      playTickSound(playSound);
    }
  }, [
    countdownMinutes,
    isBreak,
    onRequestConfirmation,
    playSound,
    pomodoroMinutes,
    selectedSubjectId,
    timerMode,
  ]);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      elapsedSecondsRef.current += 1;
      setElapsedSeconds(elapsedSecondsRef.current);
      setSecondsValue((prev) => {
        if (timerMode === "stopwatch" && !isBreak) {
          return prev + 1;
        }
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isBreak, isRunning, timerMode]);

  useEffect(() => {
    if (isRunning && (timerMode !== "stopwatch" || isBreak) && secondsValue === 0) {
      finish();
    }
  }, [finish, isBreak, isRunning, secondsValue, timerMode]);

  const start = useCallback(() => {
    playStartSound(playSound);
    setIsRunning(true);
  }, [playSound]);

  const pause = useCallback(() => {
    playTickSound(playSound);
    setIsRunning(false);
  }, [playSound]);

  const formatClock = (total: number) => {
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const formattedClock = formatClock(secondsValue);
  const formattedElapsed = formatClock(elapsedSeconds);

  return {
    timerMode,
    pomodoroMinutes,
    breakMinutes,
    countdownMinutes,
    secondsValue,
    elapsedSeconds,
    formattedClock,
    formattedElapsed,
    isRunning,
    isBreak,
    selectedSubjectId,
    setSelectedSubjectId,
    switchMode,
    applyDeepWorkPreset,
    updateCustomMinutes,
    addPenaltyMinutesToClock,
    startBreak,
    skipBreak,
    start,
    pause,
    finish,
  };
}
