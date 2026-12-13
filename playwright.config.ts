import { defineConfig, devices } from '@playwright/test';

const publicUrl = process.env.SMOKE_URL;
const localUrl = 'http://127.0.0.1:4175/';
const smoke = process.env.npm_lifecycle_event === 'smoke';

if (smoke && (!publicUrl || new URL(publicUrl).protocol !== 'https:')) {
  throw new Error('Для smoke укажите SMOKE_URL с адресом опубликованного сайта по HTTPS.');
}

export default defineConfig({
  testDir: './e2e',
  forbidOnly: true,
  reporter: 'list',
  use: {
    baseURL: smoke ? publicUrl : localUrl,
    locale: 'ru-RU',
    timezoneId: 'Europe/Moscow',
    trace: 'off',
    screenshot: 'off',
  },
  webServer: smoke ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4175 --strictPort --bypass-lock',
    url: localUrl,
    reuseExistingServer: false,
  },
  projects: smoke ? [
    { name: 'public', use: { browserName: 'chromium' }, testMatch: '**/smoke.spec.ts' },
  ] : [
    { name: 'desktop', use: { browserName: 'chromium' } },
    { name: 'mobile', use: { ...devices['iPhone 13'], browserName: 'webkit' } },
  ],
});
