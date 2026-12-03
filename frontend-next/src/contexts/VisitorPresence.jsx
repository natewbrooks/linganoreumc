'use client';
import { useEffect } from 'react';

export default function VisitorPresence() {
	useEffect(() => {
		const base = process.env.NEXT_PUBLIC_API_BASE_URL;
		if (!base) return;
		let visitorId;
		try {
			visitorId = localStorage.getItem('linganore-visitor');
			if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(visitorId || '')) {
				visitorId = crypto.randomUUID();
				localStorage.setItem('linganore-visitor', visitorId);
			}
		} catch {
			visitorId = crypto.randomUUID();
		}
		const tabId = crypto.randomUUID();
		let sequence = 0;
		let timer;
		const send = (visible) => {
			const body = JSON.stringify({ visitorId, tabId, visible, sequence: ++sequence });
			if (
				!visible &&
				navigator.sendBeacon?.(`${base}/presence`, new Blob([body], { type: 'text/plain' }))
			)
				return;
			fetch(`${base}/presence`, {
				method: 'POST',
				headers: { 'Content-Type': 'text/plain' },
				body,
				keepalive: true,
			}).catch(() => {});
		};
		const update = () => {
			clearInterval(timer);
			const visible = document.visibilityState === 'visible';
			send(visible);
			if (visible) timer = setInterval(() => send(true), 15_000);
		};
		const leave = () => {
			clearInterval(timer);
			send(false);
		};
		document.addEventListener('visibilitychange', update);
		window.addEventListener('pagehide', leave);
		window.addEventListener('pageshow', update);
		update();
		return () => {
			document.removeEventListener('visibilitychange', update);
			window.removeEventListener('pagehide', leave);
			window.removeEventListener('pageshow', update);
			leave();
		};
	}, []);
	return null;
}
