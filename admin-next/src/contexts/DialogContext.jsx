'use client';
import { createContext, useContext, useRef, useState } from 'react';
import Modal from '@/components/ui/Modal';

const DialogContext = createContext();
export function DialogProvider({ children }) {
	const [dialog, setDialog] = useState(null);
	const pending = useRef(null);
	const show = (message, confirm) =>
		new Promise((resolve) => {
			pending.current?.(false);
			pending.current = resolve;
			setDialog({ message, confirm });
		});
	const close = (accepted) => {
		pending.current?.(accepted);
		pending.current = null;
		setDialog(null);
	};
	return (
		<DialogContext.Provider
			value={{
				confirmAction: (message) => show(message, true),
				showAlert: (message) => show(message, false),
			}}>
			{children}
			{dialog && (
				<Modal title={dialog.confirm ? 'Please confirm' : 'Notice'} onClose={() => close(false)}>
					<p>{dialog.message}</p>
					<div className='flex justify-end gap-3'>
						{dialog.confirm && (
							<button
								autoFocus
								onClick={() => close(false)}
								className='px-3 py-1 bg-bkg-tp clickable-l-skew'>
								<span className='block skew-r'>Cancel</span>
							</button>
						)}
						<button
							autoFocus={!dialog.confirm}
							onClick={() => close(true)}
							className='px-3 py-1 bg-red text-white clickable-l-skew'>
							<span className='block skew-r'>{dialog.confirm ? 'Confirm' : 'OK'}</span>
						</button>
					</div>
				</Modal>
			)}
		</DialogContext.Provider>
	);
}
export const useDialog = () => useContext(DialogContext);
