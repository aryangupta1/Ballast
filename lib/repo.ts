import { del, get, set } from "idb-keyval";
import type { DB } from "@/lib/types";
import { DB_VERSION, emptyDB } from "@/lib/seed";

/**
 * All persistence goes through this interface. Swapping IndexedDB for a Postgres
 * adapter later means writing one more implementation, not touching a component.
 */
export interface Repo {
  load(): Promise<DB | null>;
  save(db: DB): Promise<void>;
  clear(): Promise<void>;
}

const KEY = "ballast:db";

function hasIndexedDB() {
  try {
    return typeof indexedDB !== "undefined";
  } catch {
    return false;
  }
}

/** Migrations run on load, so an older stored shape never crashes the app. */
function migrate(raw: unknown): DB | null {
  if (!raw || typeof raw !== "object") return null;
  const base = emptyDB();
  const stored = raw as Partial<DB>;
  return {
    ...base,
    ...stored,
    version: DB_VERSION,
    lanes: stored.lanes?.length ? stored.lanes : base.lanes,
    commitments: stored.commitments ?? base.commitments,
    checkIns: stored.checkIns ?? [],
    logs: stored.logs ?? [],
    gymSets: stored.gymSets ?? [],
    systemChanges: stored.systemChanges ?? [],
    reviews: stored.reviews ?? [],
    settings: { ...base.settings, ...(stored.settings ?? {}) },
    pullIns: stored.pullIns ?? {},
    pushOuts: stored.pushOuts ?? {},
    closedThrough: stored.closedThrough ?? null,
  };
}

export function createLocalRepo(): Repo {
  const idb = hasIndexedDB();

  return {
    async load() {
      try {
        if (idb) {
          const raw = await get<DB>(KEY);
          if (raw) return migrate(raw);
        }
        const ls = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
        return ls ? migrate(JSON.parse(ls)) : null;
      } catch {
        return null;
      }
    },
    async save(db) {
      try {
        if (idb) {
          await set(KEY, db);
          return;
        }
      } catch {
        // fall through to localStorage
      }
      try {
        localStorage.setItem(KEY, JSON.stringify(db));
      } catch {
        // storage full or blocked — the session still works, it just will not persist
      }
    },
    async clear() {
      try {
        if (idb) await del(KEY);
      } catch {
        /* ignore */
      }
      try {
        localStorage.removeItem(KEY);
      } catch {
        /* ignore */
      }
    },
  };
}
