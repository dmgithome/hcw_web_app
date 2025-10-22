const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const logs = [];
  page.on('console', msg => logs.push(`[console:${msg.type()}] ${msg.text()}`));
  page.on('pageerror', error => logs.push(`[pageerror] ${error.message}`));
  page.on('requestfailed', req => logs.push(`[requestfailed] ${req.url()} - ${req.failure()?.errorText}`));
  await page.goto('http://127.0.0.1:3200', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(35000);
  const state = await page.evaluate(() => {
    const app = document.querySelector('#app');
    return {
      appHtmlSnippet: app ? app.innerHTML.slice(0, 200) : null,
      hash: window.location.hash
    };
  });
  console.log('State info:', JSON.stringify(state, null, 2));
  if (logs.length) {
    console.log('---Captured Logs Start---');
    for (const log of logs) console.log(log);
    console.log('---Captured Logs End---');
  } else {
    console.log('No console logs captured.');
  }
  await browser.close();
})();
