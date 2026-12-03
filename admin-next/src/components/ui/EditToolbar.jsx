import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDialog } from '@/contexts/DialogContext';
import { FaArrowLeft, FaUndo, FaRedo } from 'react-icons/fa';
export default function EditToolbar({
	kind,
	title,
	history,
	saving,
	dirty = history.dirty,
	onSave,
	saveLabel = 'Update',
}) {
	const router = useRouter();
	const { confirmAction } = useDialog();
	return (
		<div className='grid grid-cols-2 sm:grid-cols-[1fr_auto_1fr] items-center gap-3 mb-4'>
			<div className='justify-self-start row-start-2 sm:row-start-1'>
				{kind && (
					<Link
						href={`/${kind.toLowerCase()}s`}
						onNavigate={async (event) => {
							if (!dirty && !saving) return;
							event.preventDefault();
							if (saving) return;
							if (await confirmAction('You have unsaved changes, are you sure you want to discard them?'))
								router.push(`/${kind.toLowerCase()}s`);
						}}
						className='inline-block bg-red text-bkg px-3 py-1 clickable-r-skew'>
						<span className='flex items-center gap-2 skew-l'>
							<FaArrowLeft aria-hidden='true' />
							Return
						</span>
					</Link>
				)}
			</div>
			<h1 className='text-2xl text-center col-span-2 row-start-1 sm:col-span-1 sm:col-start-2'>
				{title || `Edit ${kind}`}
			</h1>
			<div className='flex flex-wrap items-center justify-end gap-3 row-start-2 col-start-2 sm:row-start-1 sm:col-start-3'>
				<button
					type='button'
					aria-label='Undo form edit'
					title='Undo form edit'
					onClick={history.undo}
					disabled={saving || !history.canUndo}
					className='bg-bkg-tp text-darkred px-3 py-2 clickable-r-skew disabled:opacity-40 disabled:cursor-not-allowed'>
					<FaUndo className='skew-l' />
				</button>
				<button
					type='button'
					aria-label='Redo form edit'
					title='Redo form edit'
					onClick={history.redo}
					disabled={saving || !history.canRedo}
					className='bg-bkg-tp text-darkred px-3 py-2 clickable-r-skew disabled:opacity-40 disabled:cursor-not-allowed'>
					<FaRedo className='skew-l' />
				</button>
				{dirty && (
					<button
						type={onSave ? 'button' : 'submit'}
						onClick={onSave}
						disabled={saving}
						className='bg-red text-bkg px-3 py-1 clickable-r-skew disabled:opacity-40'>
						<span className='block skew-l'>{saving ? 'Saving…' : saveLabel}</span>
					</button>
				)}
			</div>
		</div>
	);
}
