import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';

export const account = () => ({ name: randomUUID(), password: randomUUID() });
export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

export async function enter(page: Page, user: ReturnType<typeof account>, create = false) {
  if (create) await button(page, 'Создать профиль').click();
  await page.getByLabel('Логин').fill(user.name);
  await page.getByLabel('Пароль').fill(user.password);
  await button(page, create ? 'Создать и войти' : 'Войти').click();
  await expect(page.getByRole('heading', { name:'Сегодня', exact:true })).toBeVisible();
}

export async function add(page: Page, preset: string) {
  await button(page, '+ Добавить привычку').click();
  await button(page, preset).click();
  await button(page, 'Добавить').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText(preset, { exact:true })).toBeVisible();
}

export async function fitsScreen(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}
