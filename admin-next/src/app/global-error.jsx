'use client';
import './globals.css';
import PageError from './error';

export default function GlobalError({ error }) {
	return (
		<html lang='en'>
			<body className='flex min-h-screen items-center bg-bkg text-darkred'>
				<PageError error={error} />
			</body>
		</html>
	);
}
