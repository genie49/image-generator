import { openDB, type IDBPDatabase } from 'idb';
import type { GenerationRecord } from './types';

const DB_NAME = 'gpt-image-2-gen';
const DB_VERSION = 1;
const STORE = 'generations';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: 'id' });
          store.createIndex('createdAt', 'createdAt');
        }
      },
    });
  }
  return dbPromise;
}

export async function putGeneration(record: GenerationRecord): Promise<void> {
  const db = await getDb();
  await db.put(STORE, record);
}

export async function getGeneration(id: string): Promise<GenerationRecord | undefined> {
  const db = await getDb();
  return db.get(STORE, id);
}

export async function deleteGeneration(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE, id);
}

export async function listGenerations(): Promise<GenerationRecord[]> {
  const db = await getDb();
  const results: GenerationRecord[] = [];
  const tx = db.transaction(STORE, 'readonly');
  const index = tx.store.index('createdAt');
  let cursor = await index.openCursor(null, 'prev');
  while (cursor) {
    results.push(cursor.value as GenerationRecord);
    cursor = await cursor.continue();
  }
  await tx.done;
  return results;
}

// Test-only helper: drop the cached connection so each test starts clean.
// Combined with fake-indexeddb's automatic reset, this gives isolated state.
export async function _resetDbForTests(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}
