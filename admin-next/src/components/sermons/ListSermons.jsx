'use client';
import LoadError from '@/components/ui/LoadError';
import EntrySkeleton from '@/components/ui/EntrySkeleton';
import EntryActions from '@/components/ui/EntryActions';
import { useDialog } from '@/contexts/DialogContext';
import React, { useState } from 'react';
import { useSermons } from '@/contexts/SermonsContext';
import { FaPlus, FaArchive, FaCheck } from 'react-icons/fa';
import { FaTrashCan, FaXmark } from 'react-icons/fa6';
import Link from 'next/link';
import SearchAndFilter from '../ui/Search';
import SermonItem from './SermonItem';
import SkewedSelectToggle from '../ui/SkewedSelectToggle';
import Filter from '../ui/Filter';
import Search from '../ui/Search';

function ListSermons() {
	const { confirmAction, showAlert } = useDialog();
	const { sermons, deleteSermon, updateSermon, loading, error } = useSermons();
	const [filter, setFilter] = useState('all');
	const [searchTerm, setSearchTerm] = useState('');
	const [selectedSermons, setSelectedSermons] = useState([]);
	const [deleting, setDeleting] = useState(false);
	const [archiving, setArchiving] = useState(false);

	const filterOptions = ['all', 'recent', 'archived'];

	const handleDeleteSelectedSermons = async () => {
		if (selectedSermons.length === 0 || deleting) return;

		if (!(await confirmAction('Are you sure you want to permanently delete the selected sermons?')))
			return;

		setDeleting(true);
		try {
			for (const sermonID of selectedSermons) {
				await deleteSermon(sermonID);
			}
			await showAlert(`Deleted ${selectedSermons.length} sermon(s).`);
			setSelectedSermons([]);
		} catch (err) {
			console.error('Error deleting sermons:', err);
		} finally {
			setDeleting(false);
		}
	};

	const handleArchiveSelectedSermons = async () => {
		if (selectedSermons.length === 0) return;

		setArchiving(true);
		try {
			const isUnarchiving = filter === 'archived';

			for (const sermonID of selectedSermons) {
				const sermon = sermons.find((s) => s.id === sermonID);
				if (!sermon) continue;

				await updateSermon(sermonID, {
					...sermon,
					isArchived: !isUnarchiving,
				});
			}

			setSelectedSermons([]);
		} catch (error) {
			await showAlert(error.message || 'Could not update selected entries.');
		} finally {
			setArchiving(false);
		}
	};

	const filteredSermons = Array.isArray(sermons)
		? sermons.filter((sermon) => {
				// Explicitly exclude archived sermons unless the filter is 'archived'
				if (filter !== 'archived' && sermon.isArchived) return false;

				const matchesFilter =
					filter === 'all' || (filter === 'archived' && sermon.isArchived) || filter === 'recent'; // recent includes all unarchived, already filtered above

				const matchesSearch =
					sermon.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
					sermon.description.toLowerCase().includes(searchTerm.toLowerCase());

				return matchesFilter && matchesSearch;
			})
		: [];

	return (
		<div className='flex flex-col space-y-6 px-4 pb-8'>
			{/* Header */}
			<div className={`flex flex-col space-y-4`}>
				<div className='flex flex-row items-center justify-between'>
					<div className='flex flex-col'>
						<div className='font-dm text-2xl'>
							{filter.charAt(0).toUpperCase() + filter.slice(1)} Sermons (
							{loading ? '…' : filteredSermons.length})
						</div>
						<div className='font-dm text-md'>Select a sermon to edit</div>
					</div>
				</div>

				{/* Filters + Actions */}
				<div className={`flex flex-col space-y-1 space-x-1`}>
					<div className='flex flex-row justify-between'>
						<Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} />

						<div className='flex space-x-1 items-center h-[32px]'>
							<div
								onClick={handleDeleteSelectedSermons}
								className={`${
									selectedSermons.length > 0 && !deleting
										? 'bg-red text-bkg clickable-r-skew   '
										: 'text-darkred/50 bg-bkg-tp cursor-not-allowed skew-r'
								} transition font-dm text-md h-full text-center w-fit px-3 py-1 `}>
								<div className='flex space-x-1 h-full skew-l items-center'>
									<FaTrashCan size={16} />
								</div>
							</div>
							<div
								onClick={handleArchiveSelectedSermons}
								className={`${
									selectedSermons.length > 0 && !archiving
										? 'bg-red text-bkg clickable-r-skew   '
										: 'text-darkred/50 bg-bkg-tp cursor-not-allowed'
								} transition font-dm text-md h-full text-center w-fit px-3 py-1 skew-r`}>
								<div className='flex space-x-1 h-full skew-l items-center'>
									<FaArchive size={16} />
								</div>
							</div>
							<Link
								href={'/sermons/new'}
								className='clickable-r-skew    font-dm text-bkg text-md text-end h-full w-fit bg-red px-3 py-1'>
								<div className='flex space-x-1 skew-l items-center'>
									<FaPlus size={16} />
									<div>Add</div>
								</div>
							</Link>
						</div>
					</div>
					<Filter filterOptions={filterOptions} filter={filter} setFilter={setFilter} />
				</div>
				<div
					onClick={() => {
						const allSelected = filteredSermons.every((sermon) =>
							selectedSermons.includes(sermon.id),
						);
						setSelectedSermons(
							allSelected
								? [] // Deselect all
								: filteredSermons.map((sermon) => sermon.id), // Select all filtered
						);
					}}
					className={`font-dm text-darkred hover:opacity-50 cursor-pointer `}>
					{selectedSermons.length === filteredSermons.length ? 'Deselect' : 'Select'} all sermons
				</div>
			</div>

			{/* Sermon List */}
			<div className='entry-list my-2 flex flex-col space-y-4 min-h-[800px] pl-[10px] pr-[30px]'>
				{error ? (
					<LoadError label='sermons' />
				) : loading ? (
					<EntrySkeleton label='sermons' />
				) : filteredSermons.length > 0 ? (
					filteredSermons.map((sermon) => (
						<div key={sermon.id} className='entry-list-row flex items-center justify-start'>
							<div className='absolute -left-5 min-[1080px]:-left-7 top-8'>
								<SkewedSelectToggle
									id={sermon.id}
									selectedList={selectedSermons}
									setSelectedList={setSelectedSermons}
								/>
							</div>

							<SermonItem sermon={sermon} />
							<EntryActions
								kind='sermon'
								entry={sermon}
								onArchive={() =>
									updateSermon(sermon.id, { ...sermon, isArchived: !sermon.isArchived })
								}
							/>
						</div>
					))
				) : (
					<div className='w-full flex justify-center items-center'>
						<span className='italic font-dm text-darkred'>
							No {filter === 'all' ? '' : filter} sermons.
						</span>
					</div>
				)}
			</div>
		</div>
	);
}

export default ListSermons;
