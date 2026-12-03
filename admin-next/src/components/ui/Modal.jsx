'use client';
import { useEffect, useRef, useId } from 'react';

export default function Modal({ title, onClose, children, wide = false }) {
	const ref = useRef(null);
	const titleId = useId();
	useEffect(() => {
		const dialog = ref.current;
		dialog.showModal();
		return () => dialog.close();
	}, []);
	return (
		<dialog
			ref={ref}
			aria-labelledby={titleId}
			onCancel={(event) => {
				event.preventDefault();
				onClose();
			}}
			onClick={(event) => {
				if (event.target === event.currentTarget) onClose();
			}}
			className={`m-auto max-h-[90vh] ${wide ? 'w-[min(56rem,calc(100%-2rem))]' : 'w-[min(28rem,calc(100%-2rem))]'} overflow-auto overscroll-contain bg-transparent p-0 backdrop:bg-black/75`}>
			<div className='bg-bkg text-darkred p-6 shadow-lg font-dm space-y-4'>
				<h2 id={titleId} className='text-xl'>
					{title}
				</h2>
				{children}
			</div>
		</dialog>
	);
}
