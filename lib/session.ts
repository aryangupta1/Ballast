"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

/**
 * Session timing survives backgrounding: only the start timestamp is stored, and
 * elapsed time is recomputed whenever the tab comes back. A killed tab loses nothing.
 */

interface Persisted {
  startedAt: number | null;
  accumulated: number;
}

const key = (id: string) => `ballast:session:${id}`;

function read(id: string): Persisted {
  try {
    const raw = localStorage.getItem(key(id));
    if (raw) return JSON.parse(raw) as Persisted;
  } catch {
    /* first run */
  }
  return { startedAt: null, accumulated: 0 };
}

function write(id: string, value: Persisted) {
  try {
    localStorage.setItem(key(id), JSON.stringify(value));
  } catch {
    /* storage blocked — the timer still runs for this session */
  }
}

export function useSessionTimer(id: string) {
  // read once, lazily — the screen it feeds does not render until the store has hydrated,
  // so this can never disagree with the server-rendered markup
  const [state, setState] = useState<Persisted>(() => read(id));
  const [ticks, setTicks] = useState(0);

  const compute = useCallback((s: Persisted) => {
    const live = s.startedAt ? Math.floor((Date.now() - s.startedAt) / 1000) : 0;
    return s.accumulated + live;
  }, []);

  // Elapsed time is derived from Date.now(), never stored. `ticks` is deliberately in the
  // dependency list: it is the only thing that tells the memo the clock has moved.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const seconds = useMemo(() => compute(state), [compute, state, ticks]);

  useEffect(() => {
    if (!state.startedAt) return;
    const tick = () => setTicks((t) => t + 1);
    const interval = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("focus", tick);
    };
  }, [state.startedAt]);

  const update = useCallback(
    (next: Persisted) => {
      setState(next);
      write(id, next);
    },
    [id]
  );

  return {
    seconds,
    running: state.startedAt !== null,
    start: () => update({ ...state, startedAt: Date.now() }),
    pause: () => update({ startedAt: null, accumulated: compute(state) }),
    reset: () => update({ startedAt: null, accumulated: 0 }),
    clear: () => {
      try {
        localStorage.removeItem(key(id));
      } catch {
        /* ignore */
      }
    },
  };
}

/** Keeps the screen awake for the length of a session. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    let released = false;
    let lock: WakeLockSentinel | null = null;

    const request = async () => {
      try {
        if (!("wakeLock" in navigator)) return;
        lock = await navigator.wakeLock.request("screen");
      } catch {
        // denied or unsupported — the session still works, the screen just sleeps
      }
    };

    void request();
    const onVisible = () => {
      if (document.visibilityState === "visible" && !released) void request();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      released = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release().catch(() => {});
    };
  }, [active]);
}

/* -------------------------------- plate math ------------------------------- */

const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];

/** Per-side plate loading for a target weight. */
export function plateMath(target: number, bar = 20): { plates: number[]; exact: boolean } {
  let perSide = (target - bar) / 2;
  if (perSide < 0) return { plates: [], exact: false };
  const plates: number[] = [];
  for (const plate of PLATES) {
    while (perSide >= plate - 0.001) {
      plates.push(plate);
      perSide -= plate;
    }
  }
  return { plates, exact: Math.abs(perSide) < 0.001 };
}
