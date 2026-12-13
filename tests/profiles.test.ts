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
