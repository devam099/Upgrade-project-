import type { Command } from "./data.functions";

const DB_NAME = "upgrade-offline-db";
const DB_VERSION = 1;
const BUNDLE_STORE = "bundles";
const QUEUE_STORE = "sync_queue";
const SYNC_EVENT = "upgrade-sync-change";

export type QueuedMutation = {
  qid: string;
  cmd: Command;
  createdAt: number;
};

function notifySyncChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  }
}

export function subscribeSyncChange(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(SYNC_EVENT, cb);
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener(SYNC_EVENT, cb);
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.addEventListener("upgradeneeded", () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(BUNDLE_STORE)) {
          db.createObjectStore(BUNDLE_STORE);
        }
        if (!db.objectStoreNames.contains(QUEUE_STORE)) {
          db.createObjectStore(QUEUE_STORE, { keyPath: "qid" });
        }
      });
      req.addEventListener("success", () => resolve(req.result), { once: true });
      req.addEventListener("error", () => resolve(null), { once: true });
    } catch {
      resolve(null);
    }
  });
}

export async function readCachedBundle(key = "latest"): Promise<unknown> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(BUNDLE_STORE, "readonly");
      const req = tx.objectStore(BUNDLE_STORE).get(key);
      req.addEventListener("success", () => resolve(req.result ?? null), { once: true });
      req.addEventListener("error", () => resolve(null), { once: true });
    } catch {
      resolve(null);
    }
  });
}

export async function writeCachedBundle(bundle: unknown, key = "latest"): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(BUNDLE_STORE, "readwrite");
      tx.objectStore(BUNDLE_STORE).put(bundle, key);
      tx.addEventListener("complete", () => resolve(), { once: true });
      tx.addEventListener("error", () => resolve(), { once: true });
    } catch {
      resolve();
    }
  });
}

function isQueuedMutation(item: unknown): item is QueuedMutation {
  return (
    typeof item === "object" &&
    item !== null &&
    "qid" in item &&
    typeof item.qid === "string" &&
    "cmd" in item &&
    typeof item.cmd === "object" &&
    item.cmd !== null &&
    "createdAt" in item &&
    typeof item.createdAt === "number"
  );
}

export async function readSyncQueue(): Promise<QueuedMutation[]> {
  const db = await openDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(QUEUE_STORE, "readonly");
      const req = tx.objectStore(QUEUE_STORE).getAll();
      req.addEventListener(
        "success",
        () => {
          const raw: unknown = req.result;
          const items = Array.isArray(raw) ? raw.filter(isQueuedMutation) : [];
          resolve(items.toSorted((a, b) => a.createdAt - b.createdAt));
        },
        { once: true },
      );
      req.addEventListener("error", () => resolve([]), { once: true });
    } catch {
      resolve([]);
    }
  });
}

export async function enqueueMutation(cmd: Command): Promise<QueuedMutation> {
  const item: QueuedMutation = {
    qid: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    cmd,
    createdAt: Date.now(),
  };
  const db = await openDb();
  if (!db) return item;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(QUEUE_STORE, "readwrite");
      tx.objectStore(QUEUE_STORE).put(item);
      tx.addEventListener("complete", () => resolve(), { once: true });
      tx.addEventListener("error", () => resolve(), { once: true });
    } catch {
      resolve();
    }
  });
  notifySyncChange();
  return item;
}

export async function removeQueuedMutation(qid: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(QUEUE_STORE, "readwrite");
      tx.objectStore(QUEUE_STORE).delete(qid);
      tx.addEventListener("complete", () => resolve(), { once: true });
      tx.addEventListener("error", () => resolve(), { once: true });
    } catch {
      resolve();
    }
  });
  notifySyncChange();
}

export async function clearOfflineDb(): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction([BUNDLE_STORE, QUEUE_STORE], "readwrite");
      tx.objectStore(BUNDLE_STORE).clear();
      tx.objectStore(QUEUE_STORE).clear();
      tx.addEventListener("complete", () => resolve(), { once: true });
      tx.addEventListener("error", () => resolve(), { once: true });
    } catch {
      resolve();
    }
  });
  notifySyncChange();
}
