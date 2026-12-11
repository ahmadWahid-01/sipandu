import { useState, useEffect } from 'react';

let clockOffsetMs = 0;
let lastSyncAt = 0;
let syncPromise = null;
const listeners = new Set();

function notifyListeners() {
  for (const listener of listeners) {
    try {
      listener(clockOffsetMs);
    } catch {}
  }
}

export async function syncServerClock(force = false) {
  if (!force && Date.now() - lastSyncAt < 60_000) return clockOffsetMs;
  if (syncPromise) return syncPromise;

  syncPromise = (async () => {
    try {
      const t0 = Date.now();
      const res = await fetch('/api/time', {
        cache: 'no-store',
        credentials: 'same-origin'
      });
      const t1 = Date.now();
      if (!res.ok) return clockOffsetMs;
      const data = await res.json();
      if (typeof data?.serverTimeMs === 'number' && Number.isFinite(data.serverTimeMs)) {
        const rtt = Math.max(0, t1 - t0);
        const estimatedServerNow = data.serverTimeMs + Math.round(rtt / 2);
        clockOffsetMs = estimatedServerNow - t1;
        lastSyncAt = t1;
        notifyListeners();
      }
    } catch {
      // Keep previous offset if offline
    } finally {
      syncPromise = null;
    }
    return clockOffsetMs;
  })();

  return syncPromise;
}

export function getSyncedNow() {
  return new Date(Date.now() + clockOffsetMs);
}

export function useSyncedClock() {
  const [now, setNow] = useState(() => getSyncedNow());

  useEffect(() => {
    let timeoutId = null;
    let active = true;

    const scheduleTick = () => {
      if (!active) return;
      const syncedMs = Date.now() + clockOffsetMs;
      setNow(new Date(syncedMs));
      const delay = 1000 - (syncedMs % 1000) + 5;
      timeoutId = window.setTimeout(scheduleTick, delay);
    };

    const handleOffsetUpdate = () => {
      if (!active) return;
      setNow(getSyncedNow());
    };

    listeners.add(handleOffsetUpdate);
    syncServerClock(true);
    scheduleTick();

    const resyncInterval = window.setInterval(() => syncServerClock(true), 5 * 60 * 1000);
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncServerClock(true);
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      active = false;
      listeners.delete(handleOffsetUpdate);
      if (timeoutId) window.clearTimeout(timeoutId);
      window.clearInterval(resyncInterval);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, []);

  return now;
}
