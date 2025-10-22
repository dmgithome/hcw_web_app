import { test } from '@playwright/test';

const url = 'http://127.0.0.1:3200';

let logs: string[] = [];

test('capture console logs', async ({ page }) => {
  page.on('console', msg => {
    logs.push(`[console:${msg.type()}] ${msg.text()}`);
  });
  page.on('pageerror', error => {
    logs.push(`[pageerror] ${error.message}`);
  });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(4000);
  if (logs.length) {
    console.log('---Captured Logs Start---');
    for (const log of logs) {
      console.log(log);
    }
    console.log('---Captured Logs End---');
  } else {
    console.log('No console logs captured.');
  }
});
