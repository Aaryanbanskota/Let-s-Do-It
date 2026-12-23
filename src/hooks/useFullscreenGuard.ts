import { useCallback, useEffect, useRef, useState } from "react";

function checkFullscreenState(): boolean {
  if (typeof document === "undefined") return false;
  if (document.fullscreenElement !== null) return true;
  // Fallback for browser F11 fullscreen where fullscreenElement may be null
  if (
    typeof window !== "undefined" &&
    window.screen?.height > 0 &&
    window.innerHeight >= window.screen.height - 2 &&
    window.innerWidth >= window.screen.width - 2
  ) {
    return true;
  }
  return false;
}

/**
 * Enforces mandatory fullscreen for total concentration.
 * Tracks whether the user exited fullscreen mid-session and provides an enter trigger.
 */
export function useFullscreenGuard() {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(checkFullscreenState);
  const [hasExitedOnce, setHasExitedOnce] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const wasFullscreenRef = useRef<boolean>(isFullscreen);

  useEffect(() => {
    const syncState = () => {
      const active = checkFullscreenState();
      if (wasFullscreenRef.current && !active) {
        setHasExitedOnce(true);
      }
      wasFullscreenRef.current = active;
      setIsFullscreen(active);
    };

    document.addEventListener("fullscreenchange", syncState);
    document.addEventListener("webkitfullscreenchange", syncState);
    window.addEventListener("resize", syncState);

    return () => {
      document.removeEventListener("fullscreenchange", syncState);
      document.removeEventListener("webkitfullscreenchange", syncState);
      window.removeEventListener("resize", syncState);
    };
  }, []);

  useEffect(() => {
    if (!isFullscreen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isFullscreen]);

  const enterFullscreen = useCallback(async () => {
    setErrorMessage(null);
    try {
      const el = document.documentElement;
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else {
        const webkitEl = el as HTMLElement & {
          webkitRequestFullscreen?: () => Promise<void>;
        };
        if (webkitEl.webkitRequestFullscreen) {
          await webkitEl.webkitRequestFullscreen();
        } else {
          setErrorMessage(
            "Fullscreen API is unavailable in this browser. Press F11 to enter fullscreen."
          );
        }
      }
    } catch {
      setErrorMessage(
        "Browser blocked fullscreen request. Click the button again or press F11."
      );
    }
  }, []);

  return {
    isFullscreen,
    hasExitedOnce,
    errorMessage,
    enterFullscreen,
  };
}
