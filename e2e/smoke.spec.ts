import { test, expect } from '@playwright/test';
import { account, enter, button, add } from './helpers';

test('Создать привычку, отметить и проверить после перезагрузки', async ({page, baseURL}) => {
  test.setTimeout(150_000);
  const target = new URL(baseURL!);
  const sha = process.env.GITHUB_SHA;
  await test.step('Открыть именно проверенную версию', async () => {
    if (!sha) {
      await page.goto(target.href);
      return;
    }
    await expect(async () => {
      target.searchParams.set('build', sha + '-' + Date.now());
      const response = await page.goto(target.href, { timeout: 12_000 });
      expect(response?.ok()).toBe(true);
      await expect(page.locator('meta[name="build-sha"]')).toHaveAttribute('content', sha, {timeout: 2000});
    }).toPass({ timeout: 100_000, intervals: [1500, 3000, 5000] });
  });

  const user = account();
  await test.step('Создать локальный профиль и ежедневное чтение', async () => {
    await enter(page, user, true);
    await add(page, 'Чтение');
    await expect(page.getByText('0 из 1')).toBeVisible();
  });
  await test.step('Отметить и увидеть завершённую задачу', async () => {
    await button(page, 'Выполнить').click();
    await expect(page.getByText('1 из 1')).toBeVisible();
    await expect(button(page, 'Снять отметку')).toHaveAttribute('aria-pressed', 'true');
  });
  await test.step('Перезагрузить, разблокировать и проверить отметку', async () => {
    await page.reload();
    await enter(page, user);
    await expect(page.getByRole('region', {name:'Выполнено сегодня'})).toContainText('Чтение');
    await expect(page.getByText('1 из 1')).toBeVisible();
  });
});
