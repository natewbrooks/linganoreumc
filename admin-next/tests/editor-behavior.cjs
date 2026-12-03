// Local browser check. All API reads and writes are intercepted.
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
 const browser = await chromium.launch({headless: true, executablePath: process.env.CHROMIUM_PATH});
 try {
  for (const [kind, height] of [['events', 300], ['sermons', 400]]) {
   const page = await browser.newPage({viewport: {width: 1280, height: 1100}});
   const writes = [];
   page.on('dialog', () => {throw new Error('Unexpected native dialog')});
   await page.route('**/*', async route => {
    const req = route.request(); const url = new URL(req.url());
    if (url.origin === 'http://127.0.0.1:3001' &&
        (req.resourceType() === 'document' || url.pathname.startsWith('/_next/') || !['xhr', 'fetch', 'eventsource'].includes(req.resourceType()))) return route.continue();
    if (req.method() !== 'GET') writes.push(req.url());
    const path = url.pathname.replace(/^.*\/undefined/, '').replace(/\/$/, '');
    let data = [];
    if (path === '/admin/auth/login') data = {user: {id: 1, username: 'admin', role: 'admin'}};
    else if (path.includes('/settings/')) data = {};
    else if (path === '/events/1') data = {id: 1, title: 'Worship', description: '<p>Original text</p>'};
    else if (path === '/events/dates/1') data = [{id: 1, eventID: 1, date: '2026-12-06', isCancelled: 0}];
    else if (path === '/events/times/1') data = [{id: 1, startTime: '09:30:00', endTime: null}];
    else if (path === '/sermons/1') data = {id: 1, title: 'Message', description: '', body: '<p>Original text</p>', videoURL: '', publishDate: '2026-12-06'};
    return route.fulfill({json: data});
   });
   const detail = `http://127.0.0.1:3001/${kind}/1`;
   await page.goto(detail);
   await page.locator('.ProseMirror').waitFor();
   await page.getByRole('link', {name: 'Return', exact: true}).click();
   await page.waitForURL(`**/${kind}`);
   assert.equal(await page.getByRole('dialog').count(), 0, 'Clean Return needs no confirmation');
   await page.goto(detail);
   const editor = page.locator('.ProseMirror');
   await editor.waitFor();
   if (kind === 'events') {
    const date = page.locator('fieldset').filter({has: page.locator('legend', {hasText: 'Date 1'})}).last();
    assert.equal(await date.locator('legend').evaluate(el => el.nextElementSibling.querySelector('input')?.type), 'checkbox', 'Cancellation sits directly below Date 1');
   }
   const area = page.locator('.resize-y');
   await area.scrollIntoViewIfNeeded();
   const before = await area.boundingBox();
   assert.equal(Math.round(before.height), height);
   assert.equal(await area.evaluate(el => getComputedStyle(el).resize), 'vertical');
   await page.mouse.move(before.x + before.width - 3, before.y + before.height - 3);
   await page.mouse.down();
   await page.mouse.move(before.x + before.width - 3, before.y + before.height + 97, {steps: 10});
   await page.mouse.up();
   assert.ok((await area.boundingBox()).height > before.height + 50, 'Native resize grows editor');
   assert.equal(await editor.innerText(), 'Original text', 'Resize preserves content');
   await editor.fill('Unsaved text');
   await page.getByRole('link', {name: 'Return', exact: true}).click();
   const dialog = page.getByRole('dialog');
   await dialog.waitFor();
   assert.ok((await dialog.innerText()).includes('You have unsaved changes, are you sure you want to discard them?'));
   await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
   assert.equal(page.url(), detail);
   assert.equal(await editor.innerText(), 'Unsaved text');
   await page.getByRole('link', {name: 'Return', exact: true}).click();
   await page.getByRole('dialog').getByRole('button', {name: 'Confirm', exact: true}).click();
   await page.waitForURL(`**/${kind}`);
   assert.deepEqual(writes, [], 'Discard and resize never save data');
   console.log(`PASS ${kind}: ${height}px editor, drag resize, clean Return, cancel and confirm discard`);
   await page.close();
  }
 } finally {await browser.close()}
})().catch(error => {console.error(error); process.exitCode = 1});
