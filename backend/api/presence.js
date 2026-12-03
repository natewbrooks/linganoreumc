import express from 'express';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TTL = 45_000;

export function createPresence() {
	// shortcut: presence is held in one API process; use shared storage before running multiple replicas.
	const tabs = new Map();
	const subscribers = new Set();
	let lastCount = 0;
	const count = () =>
		new Set(
			[...tabs.values()]
				.filter((tab) => tab.visible && Date.now() - tab.seen < TTL)
				.map((tab) => tab.visitorId),
		).size;
	const send = (res, message) => {
		if (!res.write(message)) res.end();
	};
	const publish = () => {
		const nextCount = count();
		if (nextCount === lastCount) return;
		lastCount = nextCount;
		for (const res of subscribers) send(res, `data: ${JSON.stringify({ count: nextCount })}\n\n`);
	};
	const sweep = () => {
		for (const [id, tab] of tabs) if (Date.now() - tab.seen >= TTL) tabs.delete(id);
		publish();
	};
	const heartbeat = (req, res) => {
		const { visitorId, tabId, visible, sequence } = req.body || {};
		if (
			typeof visitorId !== 'string' ||
			!UUID.test(visitorId) ||
			typeof tabId !== 'string' ||
			!UUID.test(tabId) ||
			typeof visible !== 'boolean' ||
			!Number.isSafeInteger(sequence) ||
			sequence < 1
		) {
			return res.status(400).json({ error: 'Invalid presence update' });
		}
		const previous = tabs.get(tabId);
		if (previous && (previous.visitorId !== visitorId || sequence <= previous.sequence))
			return res.sendStatus(204);
		if (!previous && tabs.size >= 10_000) return res.sendStatus(503);
		tabs.set(tabId, { visitorId, visible, sequence, seen: Date.now() });
		publish();
		return res.sendStatus(204);
	};
	const stream = (req, res) => {
		if (subscribers.size >= 100) return res.sendStatus(503);
		res.set({
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache, no-transform',
			Connection: 'keep-alive',
			'X-Accel-Buffering': 'no',
		});
		res.flushHeaders();
		subscribers.add(res);
		const expiresIn = Math.max(0, req.user.exp * 1000 - Date.now());
		const expiry = setTimeout(() => res.end(), expiresIn);
		expiry.unref();
		res.on('close', () => {
			clearTimeout(expiry);
			subscribers.delete(res);
		});
		send(res, `retry: 5000\ndata: ${JSON.stringify({ count: count() })}\n\n`);
	};
	const timer = setInterval(() => {
		sweep();
		for (const res of subscribers) send(res, ': keep-alive\n\n');
	}, 15_000);
	timer.unref();
	return {
		heartbeat,
		stream,
		sweep,
		close: () => {
			clearInterval(timer);
			for (const res of subscribers) res.end();
		},
	};
}

const presence = createPresence();
export const publicPresence = express.Router();
publicPresence.post(
	'/',
	express.json({ type: ['application/json', 'text/plain'], limit: '1kb' }),
	presence.heartbeat,
);
export const adminPresence = express.Router();
adminPresence.get('/', presence.stream);
