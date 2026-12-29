import { useEffect, useRef } from 'react';

/**
 * Silently runs `callback` on a regular interval and whenever the browser tab
 * regains focus or becomes visible, skipping ticks while the tab is hidden.
 */
export default function useAutoRefresh(callback, intervalMs = 4000, enabled = true) {
  const callbackRef = useRef(callback);
  const inFlightRef = useRef(false);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return undefined;

    const runRefresh = async () => {
      if (inFlightRef.current || document.visibilityState === 'hidden') {
        return;
      }
      inFlightRef.current = true;
      try {
        await callbackRef.current?.();
      } catch {
        // Silent background refresh ignores transient errors
      } finally {
        inFlightRef.current = false;
      }
    };

    const timer = setInterval(runRefresh, intervalMs);
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        runRefresh();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [intervalMs, enabled]);
}
