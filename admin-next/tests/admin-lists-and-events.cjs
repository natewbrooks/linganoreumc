const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
	const { parseTime, displayTime } = await import('../src/helper/timeInput.mjs');
	for (const [input, stored, displayed] of [
		['7 AM', '07:00', '7 AM'],
		['7:30 PM', '19:30', '7:30 PM'],
		['12 AM', '00:00', '12 AM'],
		['12 PM', '12:00', '12 PM'],
		['07:05 AM', '07:05', '7:05 AM'],
	]) {
		assert.equal(parseTime(input), stored);
		assert.equal(displayTime(stored), displayed);
	}
	for (const input of ['13 AM', '7:99 PM', '7', '24:00']) assert.equal(parseTime(input), null);
	const browser = await chromium.launch({
		headless: true,
		executablePath: process.env.CHROMIUM_PATH,
	});
	try {
		const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
		const errors = [];
		const writes = [];
		const counts = {};
		let imageSaved = false;
		let gatePath = '';
		let release;
		let failurePath = '';
		const event = {
			id: 1,
			title: 'A very long event title '.repeat(8),
			description: '<p>Event details '.repeat(8) + '</p>',
			isRecurring: false,
			isFeatured: false,
			isArchived: false,
		};
		const sermon = {
			id: 1,
			title: 'A very long sermon title '.repeat(8),
			description: 'Sermon',
			body: '<p>Message</p>',
			publishDate: '2026-12-06',
			lastEditDate: '2026-12-01',
			isArchived: false,
		};
		page.on('pageerror', (e) => errors.push(e.message));
		await page.route('**/*', async (route) => {
			const req = route.request(),
				url = new URL(req.url()),
				path = url.pathname;
			if (url.port !== '5000') return route.continue();
			counts[path] = (counts[path] || 0) + 1;
			if (path === failurePath)
				return route.fulfill({ status: 500, json: { error: 'Test failure' } });
			if (path === gatePath && req.method() === 'GET')
				await new Promise((resolve) => {
					release = resolve;
				});
			if (req.method() !== 'GET') {
				writes.push({ method: req.method(), path });
				if (path === '/admin/events/dates/new') return route.fulfill({ json: { eventDateID: 12 } });
				if (path === '/admin/media/images/events/1') {
					imageSaved = true;
					return route.fulfill({
						json: { filePath: 'http://localhost:5000/media/images/events/1/test.png' },
					});
				}
				if (path === '/admin/media/images/test.png') imageSaved = false;
				return route.fulfill({ json: { message: 'Saved' } });
			}
			let data = [];
			if (path === '/admin/auth/login')
				data = { user: { id: 1, username: 'admin', role: 'admin' } };
			else if (path === '/events/all') data = [event];
			else if (path === '/events/1') data = event;
			else if (path === '/events/dates/1')
				data = [{ id: 11, date: '2026-12-06', isCancelled: false }];
			else if (path === '/events/times/11')
				data = [{ id: 111, startTime: '07:00:00', endTime: '07:30:00' }];
			else if (path === '/sermons/all') data = [sermon];
			else if (path === '/admin/users')
				data = [
					{ id: 1, username: 'admin', role: 'admin' },
					{ id: 2, username: 'LongUsername'.repeat(10), role: 'user' },
				];
			else if (path.includes('/settings/')) data = {};
			else if (path === '/media/images/events/1')
				data = imageSaved
					? [{ url: 'http://localhost:5000/media/images/events/1/test.png', isThumbnail: true }]
					: [];
			else if (path.endsWith('.png'))
				return route.fulfill({
					contentType: 'image/png',
					body: Buffer.from(
						'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a7m8AAAAASUVORK5CYII=',
						'base64',
					),
				});
			return route.fulfill({ json: data });
		});
		for (const [path, api, label] of [
			['events', '/events/all', 'events'],
			['sermons', '/sermons/all', 'sermons'],
			['manage/users', '/admin/users', 'users'],
		]) {
			gatePath = api;
			release = null;
			await page.goto('http://localhost:3001/' + path);
			const skeleton = page.getByRole('status', { name: 'Loading ' + label });
			await skeleton.waitFor();
			const before = await skeleton.locator('.entry-row').first().boundingBox();
			gatePath = '';
			release();
			await skeleton.waitFor({ state: 'hidden' });
			const loaded = page.locator('.entry-row').first();
			await loaded.waitFor();
			const after = await loaded.boundingBox();
			assert.equal(after.height, before.height);
			assert.ok(Math.abs(after.width - before.width) < 2, `${label} skeleton width`);
			if (label === 'events')
				assert.equal(counts['/events/dates/1'], 1, 'Only one date fetch per event');
			if (label !== 'users') {
				const title = page.locator('.entry-title').first();
				const wide = await title.boundingBox();
				const previous = await title.locator('p').textContent();
				await title.locator('p').evaluate((el) => {
					el.textContent = 'Prayer';
				});
				const narrow = await title.boundingBox();
				assert.ok(narrow.width < wide.width, 'Title panel sizes to its content');
				assert.equal(
					await title.evaluate((el) => getComputedStyle(el).justifyContent),
					'flex-start',
				);
				await title.locator('p').evaluate((el, text) => {
					el.textContent = text;
				}, previous);
				assert.equal(after.height, 40, 'Compact row height');

				const actions = page.locator('.entry-actions').first();
				await page.mouse.move(0, 0);
				assert.equal(await actions.evaluate((el) => getComputedStyle(el).opacity), '0');
				await page.locator('.entry-list-row').first().hover();
				const rowBox = await page.locator('.entry-row').first().boundingBox();
				const buttonBox = await actions.getByRole('button', { name: /Archive/ }).boundingBox();
				assert.equal(buttonBox.height, rowBox.height, 'Actions match row height');
				assert.ok(Math.abs(buttonBox.y - rowBox.y) < 1, 'Actions align with row');
				const wrapperBox = await page.locator('.entry-list-row').first().boundingBox();
				await page.mouse.move(wrapperBox.x + wrapperBox.width + 4, rowBox.y + 20);
				assert.equal(
					await actions.evaluate((el) => getComputedStyle(el).opacity),
					'1',
					'Gap keeps actions visible',
				);
				await page.mouse.move(wrapperBox.x + 40, wrapperBox.y - 4);
				assert.equal(
					await actions.evaluate((el) => getComputedStyle(el).opacity),
					'1',
					'Hover includes space above row',
				);

				assert.equal(await actions.evaluate((el) => getComputedStyle(el).opacity), '1');
				await actions.getByRole('button', { name: /Archive/ }).click();
				await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
				assert.equal(writes.length, 0);
			}
			if (label === 'events') await page.screenshot({ path: '/tmp/admin-event-list.png' });
			await page.setViewportSize({ width: 390, height: 844 });
			assert.ok(
				await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
				'No page overflow',
			);
			await page.setViewportSize({ width: 1440, height: 1000 });
		}
		await page.goto('http://localhost:3001/events/1');
		await page.getByLabel('Start time 1', { exact: true }).waitFor();
		assert.equal(await page.getByLabel('Start time 1', { exact: true }).inputValue(), '7 AM');
		assert.equal(
			await page.getByLabel('End time 1 (optional)', { exact: true }).inputValue(),
			'7:30 AM',
		);
		assert.equal(
			await page.getByRole('button', { name: 'Remove date', exact: true }).isDisabled(),
			true,
		);
		assert.equal(
			await page.getByRole('button', { name: 'Remove time 1 from date 1' }).isDisabled(),
			true,
		);
		await page.getByRole('button', { name: 'Add time', exact: true }).click();
		await page.getByRole('button', { name: 'Remove time 1 from date 1' }).click();
		assert.equal(
			await page.getByRole('button', { name: 'Remove time 1 from date 1' }).isDisabled(),
			true,
		);
		await page.getByRole('button', { name: 'Add date', exact: true }).click();
		await page.getByRole('button', { name: 'Remove date', exact: true }).first().click();
		assert.equal(writes.length, 0, 'Date removal is deferred until save');
		const chooserPromise = page.waitForEvent('filechooser');
		await page.getByRole('button', { name: 'Add Event Images...' }).click();
		const chooser = await chooserPromise;
		assert.equal(await page.getByRole('button', { name: 'Remove image', exact: true }).count(), 0);
		await chooser.setFiles({
			name: 'test.png',
			mimeType: 'image/png',
			buffer: Buffer.from(
				'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a7m8AAAAASUVORK5CYII=',
				'base64',
			),
		});
		await page.getByRole('button', { name: 'Remove image', exact: true }).waitFor();
		await page.getByRole('button', { name: 'Remove image', exact: true }).click();
		await page.getByRole('dialog').getByRole('button', { name: 'Confirm', exact: true }).click();
		await page
			.getByRole('button', { name: 'Remove image', exact: true })
			.waitFor({ state: 'hidden' });
		assert.equal(imageSaved, false);
		await page.reload();
		await page.getByRole('button', { name: 'Add Event Images...' }).waitFor();
		assert.equal(await page.getByRole('button', { name: 'Remove image', exact: true }).count(), 0);
		await page.screenshot({ path: '/tmp/admin-event-editor.png' });
		await page.getByRole('button', { name: 'Add date', exact: true }).click();
		await page.getByRole('button', { name: 'Remove date', exact: true }).first().click();
		await page.locator('input[type=date]').fill('2026-12-07');
		await page.getByLabel('Start time 1', { exact: true }).fill('7 AM');
		await page.getByRole('button', { name: 'Update Event', exact: true }).click();
		await page.getByRole('dialog').getByText('Event updated successfully!').waitFor();
		assert.ok(
			writes.findIndex((w) => w.path === '/admin/events/dates/new') <
				writes.findIndex((w) => w.path === '/admin/events/dates/delete/11'),
			'Replacement date is saved before removing the old date',
		);
		await page.getByRole('dialog').getByRole('button', { name: 'OK', exact: true }).click();
		assert.ok(page.url().endsWith('/events/1'));
		await page.getByRole('button', { name: 'Update', exact: true }).waitFor({ state: 'hidden' });

		await page.setViewportSize({ width: 390, height: 844 });
		assert.ok(
			await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
			'Editor does not overflow',
		);
		await page.goto('http://localhost:3001/events');
		await page.locator('.entry-list-row').first().hover();
		await page.getByRole('button', { name: /Archive event:/ }).click();
		await page.getByRole('dialog').getByRole('button', { name: 'Confirm', exact: true }).click();
		await page.getByText('No all events.').waitFor();
		assert.ok(writes.some((w) => w.method === 'PUT' && w.path === '/admin/events/update/1'));
		await page.getByRole('button', { name: 'Archived', exact: true }).click();
		await page.locator('.entry-list-row').first().hover();
		await page.getByRole('button', { name: /Restore event:/ }).click();
		await page.getByRole('dialog').getByRole('button', { name: 'Confirm', exact: true }).click();
		await page.getByText('No archived events.').waitFor();
		await page.goto('http://localhost:3001/sermons');
		await page.locator('.entry-list-row').first().hover();
		await page.getByRole('button', { name: /Archive sermon:/ }).click();
		await page.getByRole('dialog').getByRole('button', { name: 'Confirm', exact: true }).click();
		await page.locator('.entry-list-row').waitFor({ state: 'hidden' });
		await page.getByRole('button', { name: 'Archived', exact: true }).click();
		await page.locator('.entry-list-row').first().hover();
		await page.getByRole('button', { name: /Restore sermon:/ }).click();
		await page.getByRole('dialog').getByRole('button', { name: 'Confirm', exact: true }).click();
		await page.locator('.entry-list-row').waitFor({ state: 'hidden' });

		for (const [path, api] of [
			['events', '/events/all'],
			['sermons', '/sermons/all'],
			['manage/users', '/admin/users'],
		]) {
			failurePath = api;
			await page.goto('http://localhost:3001/' + path);
			await page.locator('p[role=alert]').waitFor();
			await page.getByRole('status', { name: /Loading/ }).waitFor({ state: 'hidden' });
		}
		assert.deepEqual(errors, []);
		console.log(
			'PASS: skeleton sizes, overflow, hover actions, archive cancellation, time formats, minimum dates/times, deferred removal, direct upload and last-image deletion',
		);
	} finally {
		await browser.close();
	}
})().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
