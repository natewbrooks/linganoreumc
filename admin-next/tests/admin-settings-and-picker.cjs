const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
	const browser = await chromium.launch({
		headless: true,
		executablePath: process.env.CHROMIUM_PATH,
	});
	try {
		const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
		const errors = [];
		let failSave = false;
		const writes = [];
		page.on('pageerror', (e) => errors.push(e.message));
		const event = {
			id: 1,
			title: 'Weekly service',
			description: '<p>Worship</p>',
			isRecurring: true,
			isFeatured: true,
		};
		await page.route('**/*', async (route) => {
			const req = route.request(),
				url = new URL(req.url()),
				path = url.pathname;
			if (url.port !== '5000') return route.continue();
			if (req.method() !== 'GET') {
				writes.push(path);
				return route.fulfill({
					status: failSave ? 500 : 200,
					json: failSave ? { error: 'Save failed for test' } : { message: 'Saved' },
				});
			}
			let data = [];
			if (path === '/admin/auth/login')
				data = { user: { id: 1, username: 'admin', role: 'admin' } };
			else if (path === '/settings/general') data = { contactInformation: { name: 'Church' } };
			else if (path === '/settings/home') data = { mottoBanner: { text: { title: 'Welcome' } } };
			else if (path === '/events/all') data = [event];
			else if (path === '/events/1') data = event;
			else if (path === '/events/dates/1')
				data = [{ id: 11, date: '2026-12-08', isCancelled: false }];
			else if (path === '/events/times/11') data = [{ startTime: '07:00:00', endTime: '07:30:00' }];
			else if (path === '/media/images/header/')
				data = [
					{ filePath: 'http://localhost:5000/media/images/header/one.png' },
					{ filePath: 'http://localhost:5000/media/images/header/two.png' },
				];
			else if (path.endsWith('.png'))
				return route.fulfill({
					contentType: 'image/png',
					body: Buffer.from(
						'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a7m8AAAAASUVORK5CYII=',
						'base64',
					),
				});
			await route.fulfill({ json: data });
		});
		for (const [section, placeholder] of [
			['general', 'Name'],
			['home', 'Title'],
		]) {
			await page.goto('http://localhost:3001/settings/' + section);
			const field = page.getByPlaceholder(placeholder, { exact: true }).first();
			await field.waitFor();
			const original = await field.inputValue();
			const saves = page.getByRole('button', { name: 'Save Settings', exact: true });
			assert.equal(await saves.count(), 1);
			assert.equal(await saves.first().isDisabled(), true);
			await field.fill('Changed setting');
			assert.equal(await saves.count(), 2);
			await page.getByRole('button', { name: 'Undo form edit' }).click();
			assert.equal(await field.inputValue(), original);
			assert.equal(await saves.count(), 1);
			await page.getByRole('button', { name: 'Redo form edit' }).click();
			assert.equal(await field.inputValue(), 'Changed setting');
			await saves.first().click();
			await page.getByRole('dialog').getByText('Settings saved successfully.').waitFor();
			await page.getByRole('dialog').getByRole('button', { name: 'OK', exact: true }).click();
			assert.ok(page.url().endsWith('/settings/' + section));
			assert.equal(await saves.count(), 1);
			assert.equal(await saves.first().isDisabled(), true);
			failSave = true;
			await field.fill('Unsaved setting');
			await saves.first().click();
			await page.getByRole('dialog').getByText('Save failed for test').waitFor();
			await page.getByRole('dialog').getByRole('button', { name: 'OK', exact: true }).click();
			assert.equal(await field.inputValue(), 'Unsaved setting');
			assert.equal(await saves.count(), 2);
			await page.getByRole('button', { name: 'Undo form edit' }).click();
			assert.equal(await field.inputValue(), 'Changed setting');
			assert.equal(await saves.count(), 1);
			failSave = false;
		}
		assert.equal(await page.getByRole('button', { name: 'Clear selected event', exact: true }).count(), 0);
		await page.getByText('Select event...', { exact: true }).first().click();
		await page.getByText('Weekly service', { exact: true }).click();
		assert.equal(await page.getByRole('button', { name: 'Clear selected event', exact: true }).count(), 1);
		await page.getByRole('button', { name: 'Clear selected event', exact: true }).click();
		assert.equal(await page.getByRole('button', { name: 'Clear selected event', exact: true }).count(), 0);
		const add = page.getByRole('button', { name: 'Add Header Images...', exact: true });
		await add.click();
		const dialog = page.getByRole('dialog', { name: 'Header Images' });
		await dialog.waitFor();
		assert.equal(
			await page.getByRole('button', { name: 'Choose Header Images', exact: true }).count(),
			0,
		);
		const box = await dialog.boundingBox();
		assert.ok(Math.abs(box.x + box.width / 2 - (await page.evaluate(() => document.body.getBoundingClientRect().width)) / 2) < 2, 'Image picker is centered');
		await page.mouse.click(5, 5);
		await dialog.waitFor({ state: 'hidden' });
		assert.equal(
			await page.getByRole('button', { name: 'Choose Header Images', exact: true }).count(),
			0,
		);
		await add.click();
		await page.keyboard.press('Escape');
		await dialog.waitFor({ state: 'hidden' });
		await add.click();
		await dialog.getByRole('button', { name: 'Select one.png', exact: true }).click();
		await dialog.waitFor({ state: 'hidden' });
		assert.equal(
			await page.getByRole('button', { name: 'Choose Header Images', exact: true }).count(),
			1,
		);
		assert.equal(
			await page
				.getByLabel('Selected thumbnail')
				.evaluate((el) => getComputedStyle(el).backgroundColor),
			'oklch(0.527 0.154 150.069)',
		);
		await add.click();
		await dialog.getByRole('button', { name: 'Select two.png', exact: true }).click();
		const thumb = page.getByRole('button', { name: 'Use as thumbnail' });
		const icon = await thumb.locator('svg').boundingBox(),
			parent = await thumb.boundingBox();
		assert.ok(Math.abs(icon.x + icon.width / 2 - parent.x - parent.width / 2) < 1);
		assert.ok(Math.abs(icon.y + icon.height / 2 - parent.y - parent.height / 2) < 1);
		await page.goto('http://localhost:3001/events/1');
		await page.getByText('Next occurrence: Dec 8, 2026', { exact: true }).waitFor();
		await page.getByRole('button', { name: 'Skip Dec 8, 2026', exact: true }).click();
		await page.getByText('Next occurrence: Dec 15, 2026', { exact: true }).waitFor();
		await page.getByRole('button', { name: 'Undo skip', exact: true }).click();
		await page.getByText('Next occurrence: Dec 8, 2026', { exact: true }).waitFor();
		assert.equal(await page.getByRole('button', { name: 'Update', exact: true }).count(), 0);
		await page.getByRole('button', { name: 'Skip Dec 8, 2026', exact: true }).click();
		await page.getByRole('button', { name: 'Undo form edit' }).click();
		await page.getByText('Next occurrence: Dec 8, 2026', { exact: true }).waitFor();
		await page.getByRole('button', { name: 'Redo form edit' }).click();
		await page.getByText('Next occurrence: Dec 15, 2026', { exact: true }).waitFor();
		await page.setViewportSize({ width: 390, height: 844 });
		assert.ok(
			await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
			'Toolbar fits mobile',
		);
		await page.goto('http://localhost:3001/events');
		const filter = page.getByRole('button', { name: 'Featured', exact: true });
		await filter.click();
  await page.waitForTimeout(250);
		const style = await filter.evaluate((el) => {
			const s = getComputedStyle(el);
			return {
				color: s.color,
				background: s.backgroundColor,
				decoration: s.textDecorationLine,
				transform: s.transform,
			};
		});
		assert.equal(style.color, 'rgb(173, 44, 63)');
		assert.equal(style.background, 'rgba(0, 0, 0, 0)');
		assert.equal(style.decoration, 'underline');
		assert.equal(style.transform, 'none');
		assert.deepEqual(errors, []);
		console.log(
			'PASS: settings dirty-save/undo/redo, failure retention, stay-on-page, centered direct image picker, thumbnail icons, empty clears, skip undo/redo, mobile toolbar, and plain active filters',
		);
	} finally {
		await browser.close();
	}
})().catch((e) => {
	console.error(e);
	process.exitCode = 1;
});
