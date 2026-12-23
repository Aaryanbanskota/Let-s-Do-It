import { useEffect, useState } from "react";

export type TimeMode = "day" | "night";
export type TimePreference = "auto" | TimeMode;

function getClockMode(): TimeMode {
  const hour = new Date().getHours();
  return hour >= 6 && hour < 18 ? "day" : "night";
}

/**
 * Determines Day (06:00-17:59) vs Night (18:00-05:59) from the local clock,
 * syncs the `.dark` class on `<html>`, and allows an optional manual preview override.
 */
export function useTimeOfDay() {
  const [preference, setPreference] = useState<TimePreference>("auto");
  const [clockMode, setClockMode] = useState<TimeMode>(getClockMode);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setClockMode(getClockMode());
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const mode: TimeMode = preference === "auto" ? clockMode : preference;

  useEffect(() => {
    const root = document.documentElement;
    if (mode === "night") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    const favicon = document.getElementById("dynamic-favicon") as HTMLLinkElement | null;
    if (favicon) {
      favicon.href = mode === "day" ? "/lets-logo-white.png" : "/lets-logo-black.png";
    }
  }, [mode]);

  const cyclePreference = () => {
    setPreference((prev) => {
      if (prev === "auto") return clockMode === "day" ? "night" : "day";
      return "auto";
    });
  };

  return {
    mode,
    clockMode,
    preference,
    setPreference,
    cyclePreference,
    backgroundImage: mode === "day" ? "/images/bg-day.jpg" : "/images/bg-night.jpg",
  };
}
