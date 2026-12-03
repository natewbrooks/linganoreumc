'use client';
import { FaArrowRotateRight, FaCloud } from 'react-icons/fa6';

export default function LoadError({ label }) {
	return (
		<div role='alert' className='my-6 w-full rounded-xl border border-darkred/15 bg-bkg p-6 text-center font-dm text-darkred shadow-sm sm:p-10'>
			<FaCloud aria-hidden='true' className='mx-auto mb-4 text-3xl text-red/70' />
			<h2 className='text-xl'>We couldn’t load {label}</h2>
			<p className='mx-auto mt-2 max-w-md text-sm text-darkred/75'>
				Please reload the page to try again. If it still won’t load, wait a moment and try again.
			</p>
			<button
				type='button'
				onClick={() => window.location.reload()}
				className='mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-red px-5 py-3 text-bkg hover:bg-darkred focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red'>
				<FaArrowRotateRight aria-hidden='true' />
				Reload page
			</button>
		</div>
	);
}
