"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Keeps the screen awake while enabled, using the Screen Wake Lock API.
 *
 * Browsers drop the lock whenever the page is hidden, so it is requested again
 * when the page becomes visible. It is released on disable and on unmount.
 */
export function useWakeLock() {
  const [isSupported, setIsSupported] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Checked after mount so server and client markup match
  useEffect(() => {
    setIsSupported("wakeLock" in navigator);
  }, []);

  useEffect(() => {
    if (!isEnabled) return;

    let cancelled = false;
    let pending = false;
    let sentinel: WakeLockSentinel | null = null;

    // A lock lost while the page is visible (e.g. low battery) won't come back
    // by itself, so switch off rather than claim the screen is staying awake.
    const handleLost = () => {
      if (cancelled || document.visibilityState !== "visible") return;
      setIsEnabled(false);
      setError("Your device won't keep the screen on right now.");
    };

    const acquire = async () => {
      if (pending || document.visibilityState !== "visible") return;
      if (sentinel && !sentinel.released) return;
      pending = true;
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (cancelled) {
          await lock.release();
          return;
        }
        sentinel = lock;
        lock.addEventListener("release", handleLost);
      } catch {
        handleLost();
      } finally {
        pending = false;
      }
    };

    void acquire();
    document.addEventListener("visibilitychange", acquire);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", acquire);
      sentinel?.release().catch(() => {});
    };
  }, [isEnabled]);

  const toggle = useCallback(() => {
    setError(null);
    setIsEnabled((v) => !v);
  }, []);

  return { isSupported, isEnabled, error, toggle };
}
