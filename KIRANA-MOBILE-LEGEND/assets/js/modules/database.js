import { generateId, nowIso } from "./utilities.js";

const DB_NAME = "kirana_mobile_legend_db";
const DB_VERSION = 1;

export const STORES = {
  heroes: "heroes",
  items: "items",
  builds: "builds",
  tier_lists: "tier_lists",
  counters: "counters",
  patches: "patches",
  esports_events: "esports_events",
  quiz_questions: "quiz_questions",
  favorites: "favorites",
  activity_logs: "activity_logs",
  settings: "settings",
  sync_queue: "sync_queue"
};

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      Object.values(STORES).forEach((storeName) => {
        if (!db.objectStoreNames.contains(storeName)) {
          const keyPath = storeName === STORES.settings ? "key" : "id";
          db.createObjectStore(storeName, { keyPath });
        }
      });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export async function getAllRecords(storeName) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function upsertRecord(storeName, record, { enqueueSync = false } = {}) {
  const db = await openDb();
  const stamped = { ...record, updated_at: nowIso() };
  await new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).put(stamped);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  if (enqueueSync) {
    await enqueueSyncItem(storeName, stamped);
  }
  return stamped;
}

export async function deleteRecord(storeName, id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function enqueueSyncItem(storeName, payload) {
  const db = await openDb();
  const queueEntry = {
    id: generateId("sync"),
    store: storeName,
    payload,
    created_at: nowIso()
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.sync_queue, "readwrite");
    tx.objectStore(STORES.sync_queue).put(queueEntry);
    tx.oncomplete = () => resolve(queueEntry);
    tx.onerror = () => reject(tx.error);
  });
}

export async function getSetting(key) {
  const db = await openDb();
  return new Promise((resolve) => {
    const tx = db.transaction(STORES.settings, "readonly");
    const req = tx.objectStore(STORES.settings).get(key);
    req.onsuccess = () => resolve(req.result ? req.result.value : null);
    req.onerror = () => resolve(null);
  });
}

export async function setSetting(key, value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.settings, "readwrite");
    tx.objectStore(STORES.settings).put({ key, value, updated_at: nowIso() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getFavorites() {
  return getAllRecords(STORES.favorites);
}

export async function toggleFavorite({ targetType, targetId, targetTitle }) {
  const existing = await getAllRecords(STORES.favorites);
  const found = existing.find((f) => f.target_type === targetType && f.target_id === targetId);
  if (found) {
    await deleteRecord(STORES.favorites, found.id);
    return { favorited: false };
  }
  await upsertRecord(
    STORES.favorites,
    {
      id: generateId("fav"),
      target_type: targetType,
      target_id: targetId,
      target_title: targetTitle,
      created_at: nowIso()
    },
    { enqueueSync: true }
  );
  return { favorited: true };
}

export async function addActivityHistory(activityType, detail = {}) {
  return upsertRecord(
    STORES.activity_logs,
    {
      id: generateId("act"),
      activity_type: activityType,
      detail,
      created_at: nowIso()
    },
    { enqueueSync: false }
  );
}

export async function getActivityHistory(limit = 50) {
  const rows = await getAllRecords(STORES.activity_logs);
  return rows.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, limit);
}

export async function seedHeroesIfEmpty(heroesPayload) {
  if (!Array.isArray(heroesPayload?.heroes)) return;
  const existing = await getAllRecords(STORES.heroes);
  if (existing.length === 0) {
    for (const h of heroesPayload.heroes) {
      await upsertRecord(STORES.heroes, h, { enqueueSync: false });
    }
  }
}

export async function seedGearMapIfEmpty(gearMapPayload) {
  if (!gearMapPayload) return;
  if (Array.isArray(gearMapPayload.items) && gearMapPayload.items.length > 0) {
    const existingItems = await getAllRecords(STORES.items);
    if (existingItems.length === 0) {
      for (const item of gearMapPayload.items) {
        await upsertRecord(STORES.items, item, { enqueueSync: false });
      }
    }
  }
  if (Array.isArray(gearMapPayload.builds) && gearMapPayload.builds.length > 0) {
    const existingBuilds = await getAllRecords(STORES.builds);
    const hasRichBuilds = existingBuilds.some((b) => b.buildType || b.build_type);
    if (!hasRichBuilds) {
      for (const b of gearMapPayload.builds) {
        await upsertRecord(STORES.builds, b, { enqueueSync: false });
      }
    }
  }
}

export async function seedStrategyIfEmpty(strategyPayload) {
  if (!strategyPayload) return;
  if (Array.isArray(strategyPayload.tierList) && strategyPayload.tierList.length > 0) {
    const existingTiers = await getAllRecords(STORES.tier_lists);
    const hasRichTiers = existingTiers.some((t) => t.metaLabel || t.basis);
    if (!hasRichTiers) {
      for (const t of strategyPayload.tierList) {
        await upsertRecord(STORES.tier_lists, t, { enqueueSync: false });
      }
    }
  }
  if (Array.isArray(strategyPayload.counters) && strategyPayload.counters.length > 0) {
    const existingCounters = await getAllRecords(STORES.counters);
    if (existingCounters.length === 0) {
      for (const c of strategyPayload.counters) {
        await upsertRecord(STORES.counters, c, { enqueueSync: false });
      }
    }
  }
}

export async function seedGameInfoIfEmpty(gameInfoPayload) {
  if (!gameInfoPayload) return;
  if (Array.isArray(gameInfoPayload.patches) && gameInfoPayload.patches.length > 0) {
    const existingPatches = await getAllRecords(STORES.patches);
    if (existingPatches.length === 0) {
      for (const p of gameInfoPayload.patches) {
        await upsertRecord(STORES.patches, p, { enqueueSync: false });
      }
    }
  }
}

export async function seedQuizIfEmpty(quizPayload) {
  if (!Array.isArray(quizPayload?.questions) || quizPayload.questions.length === 0) return;
  const existing = await getAllRecords(STORES.quiz_questions);
  if (existing.length === 0) {
    for (const q of quizPayload.questions) {
      await upsertRecord(STORES.quiz_questions, q, { enqueueSync: false });
    }
  }
}