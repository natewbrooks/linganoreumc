// Run against the local production server; API responses are mocked and delayed.
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
 const browser = await chromium.launch({headless: true, executablePath: process.env.CHROMIUM_PATH});
 try {
  for (const width of [390, 900, 1280]) for (const kind of ['events', 'sermons']) {
   const page = await browser.newPage({viewport: {width, height: 900}});
   let releaseList, releaseTimes;
   const listReady = new Promise(resolve => {releaseList = resolve});
   const timesReady = new Promise(resolve => {releaseTimes = resolve});
   await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === 'http://127.0.0.1:3001' &&
        (req.resourceType() === 'document' || url.pathname.startsWith('/_next/') || !['xhr', 'fetch', 'eventsource'].includes(req.resourceType()))) return route.continue();
    const path = url.pathname.replace(/^.*\/undefined/, '').replace(/\/$/, '');
    if (path === `/${kind}/all`) await listReady;
    if (path === '/events/times/1') await timesReady;
    let data = [];
    if (path === '/admin/auth/login') data = {user: {id: 1, username: 'admin', role: 'admin'}};
    else if (path.includes('/settings/')) data = {};
    else if (path === '/events/all') data = [{id: 1, title: 'Worship', description: '<p>Welcome</p>'}];
    else if (path === '/sermons/all') data = [{id: 1, title: 'Message', description: '<p>Welcome</p>', publishDate: '2026-12-06', lastEditDate: '2026-12-06'}];
    else if (path === '/events/dates/1') data = [{id: 1, date: '2026-12-06'}];
    else if (path === '/events/times/1') data = [{id: 1, startTime: '09:30:00'}];
    return route.fulfill({json: data});
   });
   await page.goto(`http://127.0.0.1:3001/${kind}`);
   const skeleton = page.getByRole('status', {name: `Loading ${kind}`});
   await skeleton.waitFor();
   assert.equal(await skeleton.locator('.entry-list-row > .absolute').count(), 5);
   const row = skeleton.locator('.entry-list-row').first();
   const checkbox = await row.locator(':scope > .absolute > div').boundingBox();
   const placeholderWidth = await row.locator('.entry-meta').evaluate(el => el.offsetWidth);
   const description = await row.locator('.entry-body').evaluate(el => {
    const style = getComputedStyle(el);
    return {bar: el.firstElementChild.offsetWidth, available: el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)};
   });
   assert.ok(Math.abs(description.bar - description.available) <= 1, 'Description bar fills its column');
   await page.screenshot({path: `/tmp/linganore-skeleton-${kind}-${width}.png`, fullPage: true});
   releaseList();
   await skeleton.waitFor({state: 'detached'});
   const loadedRow = page.locator('.entry-list-row').first();
   await loadedRow.locator('a.entry-content').waitFor();
   assert.ok(await loadedRow.locator('.entry-meta').evaluate(el => el.offsetWidth) >= placeholderWidth, `Date strip never shrinks below skeleton width: skeleton=${placeholderWidth}, loaded=${await loadedRow.locator('.entry-meta').evaluate(el => el.offsetWidth)}`);
   const loadedCheckbox = await loadedRow.locator(':scope > .absolute > div').boundingBox();
   for (const prop of ['x', 'y', 'width', 'height']) assert.ok(Math.abs(checkbox[prop] - loadedCheckbox[prop]) <= 1, `Checkbox ${prop} matches loaded row`);
   releaseTimes();
   if (kind === 'events') await loadedRow.locator('.entry-meta').getByText('12/06/2026', {exact: false}).waitFor();
   assert.ok(await loadedRow.locator('.entry-meta').evaluate(el => el.offsetWidth) >= placeholderWidth);
   const dimensions = await loadedRow.evaluate(el => {
    const list = el.closest('.entry-list');
    const style = getComputedStyle(list);
    return {row: el.offsetWidth, available: list.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)};
   });
   assert.ok(Math.abs(dimensions.row - dimensions.available) <= 1, 'Row fills available list width');
   const actions = loadedRow.locator('.entry-actions');
   await loadedRow.hover();
   const actionBox = await actions.boundingBox();
   const rowBox = await loadedRow.boundingBox();
   if (width >= 1080) assert.ok(actionBox.x >= rowBox.x + rowBox.width - 1, 'Actions sit outside row width');
   assert.ok(actionBox.x + actionBox.width <= width, 'Actions stay in viewport');
   console.log(`PASS ${kind} ${width}px: checkbox alignment, full-width description, stable date width`);
   await page.close();
  }
 } finally {await browser.close()}
})().catch(error => {console.error(error); process.exitCode = 1});
