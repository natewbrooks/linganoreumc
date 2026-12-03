'use client';
import { useEffect, useState } from 'react';
import { FaUsers } from 'react-icons/fa';
import { useAuth } from '@/contexts/AuthContext';

export default function LiveVisitorCount() {
	const { user } = useAuth();
	const [count, setCount] = useState(null);
	const [offline, setOffline] = useState(false);
	useEffect(() => {
		if (!user) return;
		const stream = new EventSource(`${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/presence`, {
			withCredentials: true,
		});
		stream.onmessage = (event) => {
			try {
				const data = JSON.parse(event.data);
				if (Number.isInteger(data.count) && data.count >= 0) {
					setCount(data.count);
					setOffline(false);
				}
			} catch {
				setOffline(true);
			}
		};
		stream.onerror = () => {
			setOffline(true);
			setCount(null);
		};
		return () => stream.close();
	}, [user]);
	if (!user) return null;
	return (
		<div className='flex'>
			<span
				role='status'
				className='inline-flex items-center gap-2 text-sm text-bkg'
				title='Visible public-site browsers. Multiple tabs in one browser count once; disconnected sessions expire within a minute.'>
				<FaUsers aria-hidden='true' />
				Public site:{' '}
				{offline ? 'count unavailable' : count === null ? 'connecting…' : `${count} online`}
				<span
					aria-hidden='true'
					className={`size-2 rounded-full ${offline || count === null ? 'bg-gray-400' : 'bg-green-400'}`}
				/>
			</span>
		</div>
	);
}
