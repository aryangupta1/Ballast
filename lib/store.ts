"use client";

import { create } from "zustand";
import { baseCapacity, computeCapacity, TRIAGE_CAPACITY } from "@/lib/capacity";
import { closeOutPastDays } from "@/lib/close-out";
import { dateKey } from "@/lib/date";
import { createLocalRepo, type Repo } from "@/lib/repo";
import { emptyDB, makeFloorCommitment } from "@/lib/seed";
import type {
  CheckIn,
  Commitment,
  DB,
  DebugCause,
  GymSet,
  Lane,
  LaneKey,
  LogEntry,
  LogStatus,
  Settings,
} from "@/lib/types";
import { newId } from "@/lib/types";

let repo: Repo | null = null;
function getRepo() {
  if (!repo) repo = createLocalRepo();
  return repo;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function persist(db: DB) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void getRepo().save(db), 200);
}

interface State {
  db: DB;
  hydrated: boolean;
  hydrate: () => Promise<void>;

  setLane: (key: LaneKey, patch: Partial<Lane>) => void;
  /** keeps the lane's floor sentence and its floor commitment as one thing */
  setLaneFloor: (key: LaneKey, text: string) => void;
  setSettings: (patch: Partial<Settings>) => void;

  addCommitment: (c: Commitment) => void;
  /** insert or replace by id — used by setup, where a draft is written as you type */
  upsertCommitment: (c: Commitment) => void;
  updateCommitment: (id: string, patch: Partial<Commitment>) => void;
  archiveCommitment: (id: string) => void;

  /** upsert today's log for a commitment */
  setStatus: (
    commitmentId: string,
    date: string,
    status: LogStatus,
    extra?: { sessionSeconds?: number; note?: string }
  ) => string | null;
  clearStatus: (commitmentId: string, date: string) => void;

  pullIn: (commitmentId: string, date: string) => void;

  saveCheckIn: (date: string, answers: Pick<CheckIn, "sleep" | "body" | "dayAhead">) => void;
  setTriage: (date: string, on: boolean) => void;

  addSystemChange: (commitmentId: string, cause: DebugCause, fixApplied: string) => void;
  addGymSets: (sets: Omit<GymSet, "id">[]) => void;
  saveReview: (weekOf: string, redesignFocus: string) => void;

  exportJSON: () => string;
  importJSON: (text: string) => boolean;
  resetAll: () => Promise<void>;
}

export const useBallast = create<State>()((set, get) => {
  const apply = (fn: (db: DB) => DB) => {
    const next = fn(get().db);
    set({ db: next });
    persist(next);
  };

  return {
    db: emptyDB(),
    hydrated: false,

    async hydrate() {
      if (get().hydrated) return;
      const stored = await getRepo().load();
      const base = stored ?? emptyDB();
      const closed = closeOutPastDays(base);
      set({ db: closed, hydrated: true });
      if (closed !== base) persist(closed);
    },

    setLane(key, patch) {
      apply((db) => ({
        ...db,
        lanes: db.lanes.map((l) => (l.key === key ? { ...l, ...patch } : l)),
      }));
    },

    setLaneFloor(key, text) {
      apply((db) => {
        const lane = db.lanes.find((l) => l.key === key);
        if (!lane) return db;
        const lanes = db.lanes.map((l) => (l.key === key ? { ...l, floor: text } : l));
        const trimmed = text.trim();
        const existing = db.commitments.find(
          (c) => c.lane === key && c.isFloor && !c.archivedAt
        );

        if (!trimmed) {
          // an empty floor means the lane has no floor commitment to schedule
          return {
            ...db,
            lanes,
            commitments: existing
              ? db.commitments.map((c) =>
                  c.id === existing.id ? { ...c, archivedAt: new Date().toISOString() } : c
                )
              : db.commitments,
          };
        }

        return {
          ...db,
          lanes,
          commitments: existing
            ? db.commitments.map((c) =>
                c.id === existing.id
                  ? { ...c, action: trimmed, minimumVersion: trimmed }
                  : c
              )
            : [...db.commitments, makeFloorCommitment({ ...lane, floor: trimmed }, trimmed)],
        };
      });
    },

    setSettings(patch) {
      apply((db) => ({ ...db, settings: { ...db.settings, ...patch } }));
    },

    addCommitment(c) {
      apply((db) => ({ ...db, commitments: [...db.commitments, c] }));
    },

    upsertCommitment(c) {
      apply((db) => ({
        ...db,
        commitments: db.commitments.some((x) => x.id === c.id)
          ? db.commitments.map((x) => (x.id === c.id ? c : x))
          : [...db.commitments, c],
      }));
    },

    updateCommitment(id, patch) {
      apply((db) => ({
        ...db,
        commitments: db.commitments.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
    },

    archiveCommitment(id) {
      apply((db) => ({
        ...db,
        commitments: db.commitments.map((c) =>
          c.id === id ? { ...c, archivedAt: new Date().toISOString() } : c
        ),
      }));
    },

    setStatus(commitmentId, date, status, extra) {
      const commitment = get().db.commitments.find((c) => c.id === commitmentId);
      if (!commitment) return null;
      const loadSpent =
        status === "full"
          ? commitment.load
          : status === "minimum"
            ? 1
            : status === "deferred"
              ? commitment.load // the points that moved — counted by nothing but the collision report
              : 0;
      const id = newId();
      apply((db) => {
        const existing = db.logs.find(
          (l) => l.commitmentId === commitmentId && l.date === date
        );
        const entry: LogEntry = {
          id: existing?.id ?? id,
          commitmentId,
          lane: commitment.lane,
          date,
          status,
          loadSpent,
          sessionSeconds: extra?.sessionSeconds ?? existing?.sessionSeconds,
          note: extra?.note ?? existing?.note,
          createdAt: existing?.createdAt ?? new Date().toISOString(),
        };
        const pullIns = { ...db.pullIns };
        if (status === "deferred" && pullIns[date]) {
          pullIns[date] = pullIns[date].filter((x) => x !== commitmentId);
        }
        return {
          ...db,
          pullIns,
          logs: existing
            ? db.logs.map((l) => (l.id === existing.id ? entry : l))
            : [...db.logs, entry],
        };
      });
      const existing = get().db.logs.find(
        (l) => l.commitmentId === commitmentId && l.date === date
      );
      return existing?.id ?? id;
    },

    clearStatus(commitmentId, date) {
      apply((db) => ({
        ...db,
        logs: db.logs.filter(
          (l) => !(l.commitmentId === commitmentId && l.date === date)
        ),
      }));
    },

    pullIn(commitmentId, date) {
      apply((db) => {
        const current = db.pullIns[date] ?? [];
        return {
          ...db,
          logs: db.logs.filter(
            (l) =>
              !(
                l.commitmentId === commitmentId &&
                l.date === date &&
                l.status === "deferred"
              )
          ),
          pullIns: {
            ...db.pullIns,
            [date]: current.includes(commitmentId) ? current : [...current, commitmentId],
          },
        };
      });
    },

    saveCheckIn(date, answers) {
      apply((db) => {
        const base = baseCapacity(date, db.settings);
        const capacity = computeCapacity(base, answers);
        const existing = db.checkIns.find((c) => c.date === date);
        const entry: CheckIn = {
          date,
          ...answers,
          capacity,
          triage: existing?.triage ?? false,
        };
        return {
          ...db,
          checkIns: existing
            ? db.checkIns.map((c) => (c.date === date ? entry : c))
            : [...db.checkIns, entry],
        };
      });
    },

    setTriage(date, on) {
      apply((db) => {
        const existing = db.checkIns.find((c) => c.date === date);
        const entry: CheckIn = existing
          ? {
              ...existing,
              triage: on,
              capacity: on
                ? TRIAGE_CAPACITY
                : computeCapacity(baseCapacity(date, db.settings), existing),
            }
          : {
              date,
              sleep: "ok",
              body: "normal",
              dayAhead: on ? "crushed" : "normal",
              capacity: on ? TRIAGE_CAPACITY : baseCapacity(date, db.settings),
              triage: on,
            };
        return {
          ...db,
          checkIns: existing
            ? db.checkIns.map((c) => (c.date === date ? entry : c))
            : [...db.checkIns, entry],
        };
      });
    },

    addSystemChange(commitmentId, cause, fixApplied) {
      apply((db) => ({
        ...db,
        systemChanges: [
          ...db.systemChanges,
          { id: newId(), commitmentId, cause, fixApplied, date: dateKey() },
        ],
      }));
    },

    addGymSets(sets) {
      apply((db) => ({
        ...db,
        gymSets: [...db.gymSets, ...sets.map((s) => ({ ...s, id: newId() }))],
      }));
    },

    saveReview(weekOf, redesignFocus) {
      apply((db) => {
        const existing = db.reviews.find((r) => r.weekOf === weekOf);
        const entry = {
          id: existing?.id ?? newId(),
          weekOf,
          redesignFocus,
          createdAt: existing?.createdAt ?? new Date().toISOString(),
        };
        return {
          ...db,
          reviews: existing
            ? db.reviews.map((r) => (r.weekOf === weekOf ? entry : r))
            : [...db.reviews, entry],
        };
      });
    },

    exportJSON() {
      return JSON.stringify(get().db, null, 2);
    },

    importJSON(text) {
      try {
        const parsed = JSON.parse(text) as DB;
        if (!parsed || !Array.isArray(parsed.lanes) || !Array.isArray(parsed.commitments)) {
          return false;
        }
        apply(() => ({ ...emptyDB(), ...parsed }));
        return true;
      } catch {
        return false;
      }
    },

    async resetAll() {
      await getRepo().clear();
      const fresh = emptyDB();
      set({ db: fresh });
      persist(fresh);
    },
  };
});

export function useDB() {
  return useBallast((s) => s.db);
}

export function useHydratedStore() {
  return useBallast((s) => s.hydrated);
}
