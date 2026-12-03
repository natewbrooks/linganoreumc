import { useId } from 'react';
import { FaTrash } from 'react-icons/fa';
export default function RemoveButton({ disabled, reason, onClick, label, children }) {
	const id = useId();
	return (
		<span
			className='relative inline-flex group/remove'
			tabIndex={disabled ? 0 : undefined}
			aria-label={disabled ? children : undefined}
			aria-describedby={disabled ? id : undefined}>
			<button
				type='button'
				disabled={disabled}
				aria-label={label}
				aria-describedby={disabled ? id : undefined}
				onClick={onClick}
				className='flex items-center gap-2 text-red py-2 disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none'>
				<FaTrash aria-hidden='true' />
				{children}
			</button>
			{disabled && (
				<span
					id={id}
					role='tooltip'
					className='absolute bottom-full left-0 z-20 mb-2 w-56 bg-darkred text-bkg p-2 text-sm shadow opacity-0 pointer-events-none group-hover/remove:opacity-100 group-focus/remove:opacity-100'>
					{reason}
				</span>
			)}
		</span>
	);
}
