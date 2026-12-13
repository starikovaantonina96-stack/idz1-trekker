import type { Habit, HabitEntry } from './types';

const DB_NAME = 'trekker-db';
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains('habits')) {
        db.createObjectStore('habits', { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains('entries')) {
        const store = db.createObjectStore('entries', { keyPath: 'id' });
        store.createIndex('by_habitId', 'habitId');
        store.createIndex('by_date', 'date');
        store.createIndex('by_habitId_date', ['habitId', 'date'], { unique: true });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function promisify<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function read<T>(store: string, request: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDB();
  try {
    return await promisify(request(db.transaction(store, 'readonly').objectStore(store)));
  } finally {
    db.close();
  }
}

async function write(stores: string[], operation: (transaction: IDBTransaction) => void): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(stores, 'readwrite');
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error ?? new Error('Запись отменена'));
      operation(transaction);
    });
  } finally {
    db.close();
  }
}

export function getAllHabits(): Promise<Habit[]> {
  return read('habits', store => store.getAll());
}

export function putHabit(habit: Habit): Promise<void> {
  return write(['habits'], transaction => {
    transaction.objectStore('habits').put(habit);
  });
}

export function removeHabit(id: string): Promise<void> {
  return write(['habits', 'entries'], transaction => {
    transaction.objectStore('habits').delete(id);
    const entries = transaction.objectStore('entries');
    const request = entries.index('by_habitId').openKeyCursor(IDBKeyRange.only(id));
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      entries.delete(cursor.primaryKey);
      cursor.continue();
    };
  });
}

export function getAllEntries(): Promise<HabitEntry[]> {
  return read('entries', store => store.getAll());
}

export function getEntry(habitId: string, date: string): Promise<HabitEntry | undefined> {
  return read('entries', store => store.index('by_habitId_date').get([habitId, date]));
}

export function putEntry(entry: HabitEntry): Promise<void> {
  return write(['entries'], transaction => {
    transaction.objectStore('entries').put(entry);
  });
}

export function removeEntry(id: string): Promise<void> {
  return write(['entries'], transaction => {
    transaction.objectStore('entries').delete(id);
  });
}
