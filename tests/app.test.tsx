// @vitest-environment jsdom
import { webcrypto } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import 'fake-indexeddb/auto';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AppProvider } from '../src/context';
import { openProfile, type Diary, type Profile } from '../src/db';
import Today from '../src/pages/Today';
import App from '../src/App';

vi.stubGlobal('crypto', webcrypto);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const fill = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), {target:{ value }});
const empty: Diary = { habits: [], entries: [] };
const profile = (save: Profile['save']) => ({ name:'test', initial:empty, save });

it('не создаёт привычку с пустым названием или нулевой целью', () => {
  const save = vi.fn();
  render(<AppProvider profile={profile(save)}><Today /></AppProvider>);
  click('+ Добавить привычку');
  click('Числовая');
  fill('Название', '   ');
  fill('Цель', '0');
  click('Добавить');
  screen.getByText('Введите название');
  screen.getByText('Введите целевое значение больше 0');
  expect(save).not.toHaveBeenCalled();
});

it('за день записывает 3 + 5 как одну отметку, блокирует минус, корректно сбрасывает нулём', async () => {
  const save = vi.fn(async (_: Diary) => {});
  render(<AppProvider profile={profile(save)}><Today /></AppProvider>);
  click('+ Добавить привычку');
  click('Пить воду');
  click('Добавить');
  await screen.findByText('0 из 1');
  click('Изменить значение: Пить воду');
  fill('Значение', '-1');
  expect((screen.getByRole('button', {name:'Сохранить'}) as HTMLButtonElement).disabled).toBe(true);
  fill('Значение', '3');
  click('Сохранить');
  await screen.findByText('3 / 8 стак.');
  for (let i=0; i<5; i++) click('Добавить 1 стак.');
  await screen.findByText('1 из 1');
  expect(save.mock.lastCall?.[0].entries).toEqual([expect.objectContaining({value:8})]);
  click('Изменить значение: Пить воду');
  fill('Значение', '0');
  click('Сохранить');
  await screen.findByText('0 из 1');
  expect(save.mock.lastCall?.[0].entries).toEqual([]);
});

it('блокирует вход по старому флагу и сохраняет отметку после повторного входа', async () => {
  sessionStorage.setItem('trekker_session', '1');
  const login = crypto.randomUUID();
  const password = crypto.randomUUID();
  const view = render(<App />);
  click('Создать профиль');
  fill('Логин', login);
  fill('Пароль', password);
  click('Создать и войти');
  await screen.findByText('Осталось сегодня');
  click('+ Добавить привычку');
  click('Чтение');
  click('Добавить');
  await screen.findByText('0 из 1');
  click('Выполнить');
  await screen.findByText('1 из 1');
  view.unmount();
  render(<App />);
  fill('Логин', login);
  fill('Пароль', password);
  click('Войти');
  await screen.findByText('1 из 1');
  click('Снять отметку');
  await screen.findByText('0 из 1');
  click('Выйти');
  expect(screen.queryByText('Чтение')).toBeNull();
  expect((await openProfile(login, password, 'login')).initial.entries).toEqual([]);
});

it('не показывает несохранённую порцию и повторяет запись ровно один раз', async () => {
  render(<App />);
  click('Создать профиль');
  fill('Логин', crypto.randomUUID());
  fill('Пароль', crypto.randomUUID());
  click('Создать и войти');
  await screen.findByText('Осталось сегодня');
  click('+ Добавить привычку');
  click('Пить воду');
  click('Добавить');
  await screen.findByText('0 из 1');
  const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (this: IDBObjectStore) {
    this.transaction.abort();
    return {} as IDBRequest<IDBValidKey>;
  });
  click('Добавить 1 стак.');
  await screen.findByRole('alert');
  screen.getByText('0 / 8 стак.');
  click('Повторить');
  await screen.findByText('1 / 8 стак.');
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  expect(put).toHaveBeenCalledTimes(2);
});
