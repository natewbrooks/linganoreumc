'use client';
import { useEffect } from 'react';
import LoadError from '@/components/ui/LoadError';

export default function PageError({ error }) {
	useEffect(() => {
		console.error('Admin application error:', error);
	}, [error]);

	return (
		<main className='mx-auto w-full max-w-2xl p-6'>
			<LoadError label='this page' />
		</main>
	);
}
