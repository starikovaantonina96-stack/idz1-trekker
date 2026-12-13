import { test, expect } from '@playwright/test';
import { account, enter, add, button, fitsScreen } from './helpers';

test('Числовая цель, граница выполнения и повторный вход', async ({page}) => {
  const user = account();
  await page.goto('./');
  await enter(page, user, true);
  await add(page, 'Пить воду');
  await button(page, 'Изменить значение: Пить воду').click();
  await fitsScreen(page);
  await page.getByLabel('Значение', { exact:true }).fill('3');
  await button(page, 'Сохранить').click();
  await expect(page.getByText('3 / 8 стак.')).toBeVisible();
  for (let n = 4; n <= 8; n++) {
    await button(page, 'Добавить 1 стак.').click();
    await expect(page.getByText(n + ' / 8 стак.')).toBeVisible();
    await expect(page.getByText(n === 8 ? '1 из 1' : '0 из 1')).toBeVisible();
  }
  await page.reload();
  await enter(page, user);
  await expect(page.getByText('8 / 8 стак.')).toBeVisible();
  await fitsScreen(page);
  await button(page, 'Статистика').click();
  await expect(page.getByText('100%', { exact:true })).toBeVisible();
  await fitsScreen(page);
  await button(page, 'Привычки').click();
  await expect(page.getByText(/Дней с отметками: 1/)).toBeVisible();
  await fitsScreen(page);
});

test('Смена профиля A → B → A в одной вкладке и отказ при неверном пароле', async ({page}) => {
  const a = account();
  await page.goto('./');
  await enter(page, a, true);
  await add(page, 'Чтение');
  await button(page, 'Выполнить').click();
  await expect(page.getByText('1 из 1')).toBeVisible();
  await button(page, 'Выйти').click();
  await page.getByLabel('Логин').fill(a.name);
  await page.getByLabel('Пароль').fill(account().password);
  await button(page, 'Войти').click();
  await expect(page.getByRole('alert')).toContainText('Неверный логин или пароль');
  await enter(page, account(), true);
  await expect(page.getByText('Добавьте первую привычку, чтобы начать')).toBeVisible();
  await button(page, 'Статистика').click();
  await expect(page.getByRole('option')).toHaveCount(1);
  await expect(page.getByText('Чтение')).toHaveCount(0);
  await button(page, 'Привычки').click();
  await expect(page.getByText('Нет привычек')).toBeVisible();
  await button(page, 'Выйти').click();
  await enter(page, a);
  await expect(page.getByText('Чтение')).toBeVisible();
  await expect(page.getByText('1 из 1')).toBeVisible();
  await button(page, 'Снять отметку').click();
  await expect(page.getByText('0 из 1')).toBeVisible();
});
