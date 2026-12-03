const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
	const browser = await chromium.launch({
		headless: true,
		executablePath: process.env.CHROMIUM_PATH,
	});
	try {
		const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
		const errors = [],
			writes = [];
		page.on('pageerror', (e) => errors.push(e.message));
		const event = {
			id: 1,
			title: 'Prayer',
			description: '<p>Morning prayer</p>',
			isRecurring: false,
			isFeatured: false,
		};
		const sermon = {
			id: 1,
			title: 'Grace',
			description: 'Sermon description',
			body: '<p>Sermon transcript</p>',
			publishDate: '2026-12-06',
			videoURL: '',
			isArchived: false,
		};
		await page.route('**/*', async (route) => {
			const req = route.request(),
				url = new URL(req.url()),
				path = url.pathname;
			if (url.port !== '5000') return route.continue();
			if (req.method() !== 'GET') {
				writes.push({ path, body: req.postDataJSON() });
				return route.fulfill({ json: { message: 'Saved' } });
			}
			let data = [];
			if (path === '/admin/auth/login')
				data = { user: { id: 1, username: 'admin', role: 'admin' } };
			else if (path === '/events/all') data = [event];
			else if (path === '/sermons/all') data = [sermon];
			else if (path === '/events/1') data = event;
			else if (path === '/sermons/1') data = sermon;
			else if (path === '/events/dates/1')
				data = [{ id: 11, date: '2026-12-06', isCancelled: false }];
			else if (path === '/events/times/11') data = [{ startTime: '07:00:00', endTime: '07:30:00' }];
			else if (path.includes('/settings/')) data = {};
			await route.fulfill({ json: data });
		});
		for (const kind of ['event', 'sermon']) {
			await page.goto(`http://localhost:3001/${kind}s/1`);
			const title = page.getByPlaceholder('Title', { exact: true });
			await title.waitFor();
			const initial = await title.inputValue();
			const update = page.getByRole('button', { name: 'Update', exact: true });
			const undo = page.getByRole('button', { name: 'Undo form edit' }),
				redo = page.getByRole('button', { name: 'Redo form edit' });
			assert.equal(await update.count(), 0);
			assert.equal(await undo.isDisabled(), true);
			await title.fill('Changed title');
			await update.waitFor();
			await undo.click();
			assert.equal(await title.inputValue(), initial);
			assert.equal(await update.count(), 0);
			await redo.click();
			assert.equal(await title.inputValue(), 'Changed title');
			await undo.click();
			await title.fill('Different title');
			assert.equal(await redo.isDisabled(), true, 'New edit clears redo');
			await undo.click();
			const rich = page.locator('.tiptap');
			const initialText = await rich.innerText();
			await rich.fill('Changed rich text');
			await undo.click();
			assert.equal(await rich.innerText(), initialText, 'Undo restores editor content');
			await redo.click();
			assert.equal(await rich.innerText(), 'Changed rich text');
			await undo.click();
			if (kind === 'event') {
				const recurring = page.getByRole('checkbox', { name: 'Recurring Event?' }),
					featured = page.getByRole('checkbox', { name: 'Featured Event?' });
				assert.equal(await recurring.evaluate(el => getComputedStyle(el).borderWidth), '0px');
    const a = await recurring.boundingBox(),
					b = await featured.boundingBox();
				assert.equal(a.y, b.y, 'Options are on one row');
				assert.equal(
					await recurring.evaluate((el) => getComputedStyle(el).backgroundColor),
					'rgba(0, 0, 0, 0.1)',
				);
				await featured.check();
				await undo.click();
				assert.equal(await featured.isChecked(), false);
				await page.getByRole('button', { name: 'Add time', exact: true }).click();
				assert.equal(await page.getByLabel('Start time 2', { exact: true }).count(), 1);
				await undo.click();
				assert.equal(await page.getByLabel('Start time 2', { exact: true }).count(), 0);
				const remove = page.getByRole('button', { name: 'Remove date', exact: true }).locator('..');
				await remove.hover();
				assert.equal(
					await remove.getByRole('tooltip').evaluate((el) => getComputedStyle(el).opacity),
					'1',
				);
				assert.match(await remove.getByRole('tooltip').textContent(), /at least one date/);
				await remove.focus();
				assert.equal(
					await remove.getByRole('tooltip').evaluate((el) => getComputedStyle(el).opacity),
					'1',
				);
			}
			await title.fill('Saved title');
			await update.click();
			await page.getByRole('dialog').waitFor();
			assert.ok(
				writes.some((w) => w.path === `/admin/${kind}s/update/1` && w.body.title === 'Saved title'),
			);
			await page.getByRole('dialog').getByRole('button', { name: 'OK', exact: true }).click();
			assert.ok(page.url().endsWith(`/${kind}s/1`));
			assert.equal(await update.count(), 0);
		}
		assert.deepEqual(errors, []);
		console.log(
			'PASS: dirty-only top Update, undo/redo, rich text restoration, date/time history, checkbox layout, removal tooltips, and top-button saving',
		);
	} finally {
		await browser.close();
	}
})().catch((e) => {
	console.error(e);
	process.exitCode = 1;
});
