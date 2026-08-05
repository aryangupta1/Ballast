"use client";

import { useEffect, useMemo, useState } from "react";
import { baseCapacity } from "@/lib/capacity";
import { dateKey } from "@/lib/date";
import { planDay } from "@/lib/plan";
import { useBallast } from "@/lib/store";

/**
 * Today's date, recomputed when the tab comes back. Empty until the client has
 * mounted, so the server never renders a date it cannot know.
 */
export function useTodayKey(): string {
  const [key, setKey] = useState("");

  useEffect(() => {
    const update = () => setKey(dateKey());
    update();
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    const interval = setInterval(update, 60_000);
    return () => {
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
      clearInterval(interval);
    };
  }, []);

  return key;
}

export function useToday() {
  const db = useBallast((s) => s.db);
  const hydrated = useBallast((s) => s.hydrated);
  const today = useTodayKey();
  const ready = hydrated && today !== "";

  const checkIn = ready ? db.checkIns.find((c) => c.date === today) : undefined;
  const base = ready ? baseCapacity(today, db.settings) : db.settings.baseWeekday;
  const capacity = checkIn?.capacity ?? base;

  const plan = useMemo(() => {
    if (!ready) return null;
    return planDay({
      date: today,
      lanes: db.lanes,
      commitments: db.commitments,
      logs: db.logs,
      capacity,
      triage: checkIn?.triage ?? false,
      ordering: db.settings.ordering,
      pullIns: db.pullIns[today],
      pushOuts: db.pushOuts[today],
    });
  }, [ready, today, db, capacity, checkIn]);

  return { db, ready, today, checkIn, capacity, base, plan };
}
