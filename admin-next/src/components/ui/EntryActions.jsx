'use client';
import { useState } from 'react';
import Link from 'next/link';
import { FaPen, FaArchive, FaBoxOpen } from 'react-icons/fa';
import { useDialog } from '@/contexts/DialogContext';
export default function EntryActions({ kind, entry, onArchive }) {
	const { confirmAction, showAlert } = useDialog();
	const [busy, setBusy] = useState(false);
	const action = entry.isArchived ? 'Restore' : 'Archive';
	const archive = async () => {
		if (busy) return;
		setBusy(true);
		try {
			if (await confirmAction(`${action} ${kind} "${entry.title}"?`)) await onArchive(entry.id);
		} catch (error) {
			await showAlert(error.message || `Could not ${action.toLowerCase()} ${kind}.`);
		} finally {
			setBusy(false);
		}
	};
	return (
		<div className='entry-actions'>
			<Link
				href={`/${kind}s/${entry.id}`}
				aria-label={`Edit ${kind}: ${entry.title}`}
				className='bg-bkg-tp text-darkred clickable-l-skew'>
				<FaPen className='skew-r' />
			</Link>
			<button
				type='button'
				disabled={busy}
				onClick={archive}
				aria-label={`${action} ${kind}: ${entry.title}`}
				className='bg-red text-white clickable-l-skew disabled:opacity-50'>
				{entry.isArchived ? <FaBoxOpen className='skew-r' /> : <FaArchive className='skew-r' />}
			</button>
		</div>
	);
}
