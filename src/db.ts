import type { Habit, HabitEntry } from './types';

export interface Diary {
  habits: Habit[];
  entries: HabitEntry[];
}

export interface Profile {
  name: string;
  initial: Diary;
  save: (diary: Diary) => Promise<void>;
}

interface RecordV1 {
  salt: Uint8Array<ArrayBuffer>;
  iv: Uint8Array<ArrayBuffer>;
  revision: number;
  ciphertext: ArrayBuffer;
}

export class ProfileError extends Error {}

const encode = (s: string) => new TextEncoder().encode(s);
const random = (length: number) => crypto.getRandomValues(new Uint8Array(length));

// База ИДЗ-1 общая для всех демологинов. Не читаем и не изменяем её.
async function withStore<T>(access: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('trekker-profiles', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('profiles');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('profiles', access);
      tx.onabort = () => reject(tx.error ?? new Error('Запись отменена'));
      const req = operation(tx.objectStore('profiles'));
      tx.oncomplete = () => resolve(req.result);
    });
  } finally {
    db.close();
  }
}

async function commit(id: string, record: RecordV1) {
  // Проверка версии и запись атомарны даже при работе из двух вкладок.
  const previous = await withStore<RecordV1 | undefined>('readwrite', store => {
    const req = store.get(id);
    req.onsuccess = () => {
      if ((req.result?.revision ?? 0) === record.revision - 1) store.put(record, id);
    };
    return req;
  });
  if ((previous?.revision ?? 0) !== record.revision - 1) {
    throw new ProfileError('Данные изменились в другой вкладке. Войдите заново.');
  }
}

export async function openProfile(login: string, password: string, mode: 'create' | 'login'): Promise<Profile> {
  const name = login.trim().normalize('NFC').toLowerCase();
  if (!name || name.length > 40) throw new ProfileError('Введите логин до 40 символов.');
  if (password.trim().length < 8) throw new ProfileError('Пароль должен содержать не менее 8 символов.');
  if (!crypto.subtle || !globalThis.indexedDB) throw new ProfileError('Нужны HTTPS или localhost и доступ к хранилищу браузера.');

  const digest = await crypto.subtle.digest('SHA-256', encode(name));
  const id = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  const record = await withStore<RecordV1 | undefined>('readonly', store => store.get(id));
  if (record && mode === 'create') throw new ProfileError('Профиль уже существует. Выберите «Войти».');
  const denied = 'Неверный логин или пароль. Проверьте адрес сайта и браузер.';
  if (!record && mode === 'login') throw new ProfileError(denied);

  const salt = record?.salt ?? random(16);
  const material = await crypto.subtle.importKey('raw', encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600_000, hash: 'SHA-256' }, material,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
  const params = (iv: RecordV1['iv'], revision: number) => ({
    name: 'AES-GCM', iv, additionalData: encode('trekker-v1/' + id + '/' + revision),
  });

  let revision = record?.revision ?? 0;
  let initial: Diary = { habits: [], entries: [] };
  if (record) {
    try {
      const plain = await crypto.subtle.decrypt(params(record.iv, revision), key, record.ciphertext);
      initial = JSON.parse(new TextDecoder().decode(plain));
    } catch {
      throw new ProfileError(denied);
    }
  }

  async function save(diary: Diary) {
    const iv = random(12);
    const next = revision + 1;
    const ciphertext = await crypto.subtle.encrypt(params(iv, next), key, encode(JSON.stringify(diary)));
    await commit(id, { salt, iv, revision: next, ciphertext });
    revision = next;
  }

  if (!record) await save(initial);
  return { name, initial, save };
}
