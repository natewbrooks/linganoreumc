// Run against the local admin server; all API responses are mocked.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');

(async () => {
 const browser = await chromium.launch({headless: true, executablePath: process.env.CHROMIUM_PATH});
 try {
  for (const [pagePath, failedPath, label, failureType] of [
   ['/events', '/events/all', 'events'],
   ['/events', '/events/dates/1', 'events'],
   ['/events', '/events/times/1', 'events'],
   ['/sermons', '/sermons/all', 'sermons'],
   ['/events/1', '/events/1', 'this event'],
   ['/sermons/1', '/sermons/1', 'this sermon'],
   ['/events', '/events/all', 'this page', 'render'],
   ['/events', '/admin/auth/login', 'this page', 'root'],
  ]) {
   const page = await browser.newPage({viewport: {width: 390, height: 844}});
   const errors = [];
   let failing = true;
   let recoveredRequests = 0;
   let documents = 0;
   page.on('pageerror', error => errors.push(error.message));
   await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.resourceType() === 'document') {
     documents++;
     return route.continue();
    }
    if (url.origin === 'http://127.0.0.1:3001' &&
        (url.pathname.startsWith('/_next/') || !['xhr', 'fetch'].includes(req.resourceType())))
     return route.continue();
    const path = url.pathname.replace(/^.*\/undefined/, '').replace(/\/$/, '');
    if (path === failedPath) {
     if (failing) return route.fulfill(failureType
      ? {json: failureType === 'root' ? {user: {id: 1, username: {}, role: 'admin'}} : {}}
      : {status: 500, json: {error: 'read ECONNRESET'}});
     recoveredRequests++;
    }
    let data = [];
    if (path.endsWith('/admin/auth/login')) data = {user: {id: 1, username: 'admin', role: 'admin'}};
    else if (path.includes('/settings/')) data = {};
    else if (path === '/events/all') data = [{id: 1, title: 'Sunday Worship', description: '<p>Welcome</p>'}];
    else if (path === '/events/1') data = {id: 1, title: 'Sunday Worship', description: '<p>Welcome</p>'};
    else if (path === '/sermons/1') data = {id: 1, title: 'Sunday Message', description: '', body: '<p>Welcome</p>', videoURL: '', publishDate: '2026-12-06', isArchived: false};
    else if (path === '/events/dates/1') data = [{id: 1, eventID: 1, date: '2026-12-06'}];
    else if (path === '/events/times/1') data = [{id: 1, startTime: '09:30:00'}];
    return route.fulfill({json: data});
   });
   await page.goto('http://127.0.0.1:3001' + pagePath);
   const alert = page.getByRole('alert').filter({hasText: `We couldn’t load ${label}`});
   await alert.waitFor();
   assert.doesNotMatch(await alert.innerText(), /500|Axios|ECONNRESET/);
   const button = alert.getByRole('button', {name: 'Reload page'});
   await button.focus();
   assert.equal(await button.evaluate(el => el === document.activeElement), true);
   if (failedPath === '/events/all') await page.screenshot({path: '/tmp/linganore-load-error.png', fullPage: true});
   await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname.replace(/^.*\/undefined/, '').replace(/\/$/, '') === failedPath && response.status() === (failureType ? 200 : 500)),
    button.click(),
   ]);
   await alert.waitFor();
   failing = false;
   await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname.replace(/^.*\/undefined/, '').replace(/\/$/, '') === failedPath && response.status() === 200),
    button.press('Enter'),
   ]);
   await page.waitForFunction(() => !document.querySelector('[role="alert"]') && !document.querySelector('[aria-label^="Loading "]'));
   if (pagePath === '/events/1') await page.getByText('Update Event', {exact: true}).waitFor();
   if (pagePath === '/sermons/1') await page.getByText('Update Sermon', {exact: true}).waitFor();
   assert.ok(recoveredRequests > 0, 'Reload requests the failed data again');
   assert.equal(documents, 3, 'Reload refreshes the current page');
   assert.deepEqual(errors, [], 'No unhandled browser errors');
   console.log('PASS ' + failedPath + ': friendly error and keyboard reload recovery');
   await page.close();
  }
 } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode = 1;});
