// Run against a local production server with PLAYWRIGHT_MODULE pointing to Playwright.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
	const browser = await chromium.launch({
		headless: true,
		executablePath: process.env.CHROMIUM_PATH,
	});
	try {
		const page = await browser.newPage();
		const errors = [];
		const writes = [];
		page.on('pageerror', (error) => errors.push(error.message));
		page.on('dialog', () => {
			throw new Error('Unexpected browser dialog');
		});
		await page.route('**/*', async (route) => {
			const req = route.request();
			const url = new URL(req.url());
			if (
				!url.pathname.includes('/admin/') &&
				!url.pathname.includes('/settings/') &&
				url.hostname === '127.0.0.1'
			)
				return route.continue();
			if (req.resourceType() === 'document') return route.continue();
			if (url.pathname.endsWith('/admin/auth/login'))
				return route.fulfill({ json: { user: { id: 1, username: 'admin', role: 'admin' } } });
			if (req.method() !== 'GET') {
				writes.push({
					path: url.pathname.slice(url.pathname.indexOf('/admin/')),
					body: req.postDataJSON(),
				});
				return route.fulfill({ json: { message: 'Saved' } });
			}
			if (url.pathname.endsWith('/admin/users'))
				return route.fulfill({
					json: [
						{ id: 1, username: 'admin', role: 'admin' },
						{ id: 2, username: 'testuser', role: 'user' },
					],
				});
			return route.fulfill({ json: url.pathname.includes('/settings/') ? {} : [] });
		});
		await page.goto('http://127.0.0.1:3001/manage/users');
		await page.getByText('testuser', { exact: true }).waitFor();
		const add = page.getByText('Add', { exact: true }).locator('../..');
		const addTransform = await add.evaluate((el) => getComputedStyle(el).transform);
		await add.hover();
		await page.waitForTimeout(300);
		assert.equal(
			await add.evaluate((el) => getComputedStyle(el).transform),
			addTransform,
			'Add hover preserves skew',
		);
		const row = page
			.locator('div.relative')
			.filter({ has: page.getByText('testuser', { exact: true }) })
			.last();
		const key = row.locator('button').last();
		const before = await key.evaluate((el) => getComputedStyle(el).transform);
		await key.hover();
		await page.waitForTimeout(300);
		assert.equal(
			await key.evaluate((el) => getComputedStyle(el).transform),
			before,
			'Hover preserves skew',
		);
		await key.click();
		let dialog = page.getByRole('dialog');
		await dialog.getByPlaceholder('New password', { exact: true }).fill('new-secret');
		await dialog.getByLabel('Confirm new password').fill('wrong');
		assert.equal(
			await dialog.getByRole('button', { name: 'Confirm', exact: true }).isDisabled(),
			true,
		);
		await dialog.getByText('Passwords do not match.').waitFor();
		await dialog.getByLabel('Confirm new password').fill('new-secret');
		await dialog.getByText('Passwords match.').waitFor();
		await dialog.getByRole('button', { name: 'Confirm', exact: true }).click();
		await dialog.waitFor({ state: 'hidden' });
		assert.deepEqual(writes.pop(), {
			path: '/admin/users/2/password',
			body: { password: 'new-secret' },
		});
		await key.click();
		await page.mouse.click(5, 5);
		await dialog.waitFor({ state: 'hidden' });
		await key.click();
		await page.keyboard.press('Escape');
		await dialog.waitFor({ state: 'hidden' });
		await page.goto('http://127.0.0.1:3001/manage/account');
		for (const [password, strength] of [
			['', 'Enter a new password'],
			['123456789', 'Very weak'],
			['aaaaaaaaaaaaaaaaaaaa', 'Very weak'],
			['P@ssw0rd!', 'Weak'],
			['RiverStone7', 'Good'],
			['RiverStone7Trail', 'Strong'],
			['RiverStone7Trail!Cloud', 'Strong'],
		]) {
			await page.getByPlaceholder('New password', { exact: true }).fill(password);
			assert.equal(await page.getByRole('meter').getAttribute('aria-valuetext'), strength);
		}
		assert.equal(
			await page
				.getByLabel('Confirm new password')
				.evaluate((el) => getComputedStyle(el.parentElement).transform),
			await page
				.getByPlaceholder('New password', { exact: true })
				.evaluate((el) => getComputedStyle(el.parentElement).transform),
		);
		await page.getByPlaceholder('Current password').fill('old-secret');
		await page.getByPlaceholder('New password', { exact: true }).fill('new-secret');
		await page.getByLabel('Confirm new password').fill('wrong');
		assert.equal(await page.getByRole('button', { name: 'Confirm Changes' }).isDisabled(), true);
		await page.getByLabel('Confirm new password').fill('new-secret');
		await page.getByRole('button', { name: 'Confirm Changes' }).click();
		await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
		assert.equal(writes.length, 0);
		await page.getByRole('button', { name: 'Confirm Changes' }).click();
		await page.getByRole('dialog').getByRole('button', { name: 'Confirm', exact: true }).click();
		await page.getByText('Password updated.', { exact: true }).waitFor();
		assert.deepEqual(writes.pop(), {
			path: '/admin/users/self/password',
			body: { currentPassword: 'old-secret', newPassword: 'new-secret' },
		});
		assert.deepEqual(errors, []);
		console.log(
			'PASS: hover, password matching, reset requests, cancellation, backdrop and Escape dismissal',
		);
	} finally {
		await browser.close();
	}
})().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
