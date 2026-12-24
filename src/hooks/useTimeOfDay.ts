import { useEffect } from "react";

export type TimeMode = "day" | "night";
export type TimePreference = "auto" | TimeMode;

/**
 * Locked to Night Mode as requested; keeps `.dark` active and Night favicon/background.
 */
export function useTimeOfDay() {
  const mode: TimeMode = "night";
  const preference: TimePreference = "night";

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("dark");
    const favicon = document.getElementById("dynamic-favicon") as HTMLLinkElement | null;
    if (favicon) {
      favicon.href = "/lets-logo-black.png";
    }
  }, []);

  return {
    mode,
    clockMode: mode,
    preference,
    setPreference: (_pref: TimePreference) => {},
    cyclePreference: () => {},
    backgroundImage: "/images/background-images/bg-night.jpg",
  };
}
