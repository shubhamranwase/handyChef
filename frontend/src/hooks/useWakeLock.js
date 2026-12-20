import React from "react";

export function useWakeLock() {
  const supported =
    typeof navigator !== "undefined" && "wakeLock" in navigator;
  const [active, setActive] = React.useState(false);
  const sentinelRef = React.useRef(null);
  const wantedRef = React.useRef(false);

  const requestLock = React.useCallback(async () => {
    if (!supported) return;
    try {
      const sentinel = await navigator.wakeLock.request("screen");
      sentinelRef.current = sentinel;
      setActive(true);
      sentinel.addEventListener("release", () => {
        if (!wantedRef.current) {
          setActive(false);
        }
      });
    } catch {
      wantedRef.current = false;
      setActive(false);
    }
  }, [supported]);

  const release = React.useCallback(async () => {
    wantedRef.current = false;
    setActive(false);
    try {
      await sentinelRef.current?.release();
    } catch {
      // Ignore already released lock
    }
    sentinelRef.current = null;
  }, []);

  const toggle = React.useCallback(async () => {
    if (wantedRef.current) {
      await release();
    } else {
      wantedRef.current = true;
      await requestLock();
    }
  }, [release, requestLock]);

  React.useEffect(() => {
    if (!supported) return undefined;

    function handleVisibilityChange() {
      if (document.visibilityState === "visible" && wantedRef.current) {
        requestLock();
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      wantedRef.current = false;
      sentinelRef.current?.release().catch(() => {});
    };
  }, [supported, requestLock]);

  return { supported, active, toggle, release };
}
