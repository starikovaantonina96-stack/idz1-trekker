import 'fake-indexeddb/auto';
import { expect, it } from 'vitest';
import { openProfile, type Diary } from '../src/db';

const password = crypto.randomUUID();
const diary: Diary = {
  habits: [{id: 'read', name: 'Чтение', type: 'boolean', color: '#555CC4',
    order: 0, weekDays: [0,1,2,3,4,5,6], archived: false, createdAt: '2026-12-13'}],
  entries: [{id:'entry', habitId:'read', date:'2026-12-13', createdAt:'2026-12-13T04:05:06Z', value:1}],
};

it('открывает только свой дневник, не перезаписывает существующий логин', async () => {
  const a = await openProfile('Anna', password, 'create');
  await a.save(diary);
  await expect(openProfile(' anna ', password, 'create')).rejects.toThrow(/уже/);
  await expect(openProfile('anna', crypto.randomUUID(), 'login')).rejects.toThrow(/пароль/);
  const b = await openProfile('Bob', password, 'create');
  expect(b.initial).toEqual({ habits: [], entries: [] });
  const returned = await openProfile('anna', password, 'login');
  expect(returned.initial).toEqual(diary);
});

it('не затирает более свежую запись из другой вкладки', async () => {
  const a = await openProfile('tabs', password, 'create');
  const other = await openProfile('tabs', password, 'login');
  await a.save(diary);
  await expect(other.save({ habits: [], entries: [] })).rejects.toThrow(/вкладке/);
  expect((await openProfile('tabs', password, 'login')).initial).toEqual(diary);
});

it('сохраняет зашифрованные данные с новым IV и обнаруживает изменение шифротекста', async () => {
  const name = crypto.randomUUID();
  const user = await openProfile(name, password, 'create');
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('trekker-profiles');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const snapshots = () => new Promise<Map<string, { iv: Uint8Array; ciphertext: ArrayBuffer }>>((resolve, reject) => {
    const store = db.transaction('profiles').objectStore('profiles');
    const keys = store.getAllKeys();
    const records = store.getAll();
    records.onerror = () => reject(records.error);
    records.onsuccess = () => resolve(new Map(keys.result.map((key,i) => [String(key), records.result[i]])));
  });
  try {
    const before = await snapshots();
    await user.save(diary);
    const after = await snapshots();
    const changed = [...after].filter(([key, r]) => String(r.iv) !== String(before.get(key)?.iv));
    expect(changed).toHaveLength(1);
    const [key, record] = changed[0];
    expect(key).not.toContain(name);
    expect(Object.keys(record).sort()).toEqual(['ciphertext','iv','revision','salt']);
    expect(record.iv).toHaveLength(12);
    expect(new TextDecoder().decode(record.ciphertext)).not.toContain('Чтение');
    new Uint8Array(record.ciphertext)[0] ^= 1;
    const tx = db.transaction('profiles', 'readwrite');
    tx.objectStore('profiles').put(record, key);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    await expect(openProfile(name, password, 'login')).rejects.toThrow(/пароль/);
  } finally {
    db.close();
  }
});
