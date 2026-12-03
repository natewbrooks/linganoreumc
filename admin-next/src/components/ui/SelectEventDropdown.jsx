import React, { useState, useEffect } from 'react';
import { FaPlus, FaSearch, FaCalendarAlt, FaClock } from 'react-icons/fa';
import { useEvents } from '../../contexts/EventsContext';
import { displayTime } from '@/helper/timeInput.mjs';
import Modal from './Modal';

export default function SelectEventDropdown({
	eventType,
	initialSelectedEventID = '',
	onSelectedEventIDChange,
	onXButtonClick,
}) {
	const { events, loading } = useEvents();
	const [enabled, setEnabled] = useState(false);
	const [searchTerm, setSearchTerm] = useState('');
	const [details, setDetails] = useState(null);
	const [error, setError] = useState('');
	const [retry, setRetry] = useState(0);
	useEffect(() => {
		if (!enabled) return;
		const controller = new AbortController();
		setDetails(null);
		setError('');
		const base = process.env.NEXT_PUBLIC_API_BASE_URL;
		Promise.all(
			['/events/dates/all', '/events/times/all', '/media/images/events/'].map(async (path) => {
				const res = await fetch(base + path, { signal: controller.signal });
				if (!res.ok) throw new Error('Could not load event previews.');
				const data = await res.json();
				if (!Array.isArray(data)) throw new Error('Could not load event previews.');
				return data;
			}),
		)
			.then(([dates, times, images]) => setDetails({ dates, times, images }))
			.catch((err) => {
				if (!controller.signal.aborted) setError(err.message);
			});
		return () => controller.abort();
	}, [enabled, retry]);
	const filtered = events.filter((ev) => {
		const matches =
			!eventType ||
			(eventType === 'recurring' && ev.isRecurring) ||
			(eventType === 'featured' && ev.isFeatured) ||
			(eventType === 'archived' && ev.isArchived);
		return (
			matches &&
			(ev.title.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
				String(ev.id).includes(searchTerm.trim()))
		);
	});
	const title = eventType
		? eventType[0].toUpperCase() + eventType.slice(1) + ' Events'
		: 'All Events';
	return (
		<div className='relative w-full'>
			<button
				type='button'
				onClick={() => setEnabled(true)}
				className='text-left border-l-4 border-red bg-tp px-2 py-1 min-h-8 w-full pr-9'>
				{initialSelectedEventID ? (
					events.find((ev) => String(ev.id) === String(initialSelectedEventID))?.title ||
					'(Event not found)'
				) : (
					<span className='text-black/50'>Select event...</span>
				)}
			</button>
			{!!initialSelectedEventID && (
				<button
					type='button'
					aria-label='Clear selected event'
					onClick={() => onXButtonClick?.()}
					className='absolute right-2 top-2 text-black/50'>
					<FaPlus className='rotate-45' aria-hidden='true' />
				</button>
			)}
			{enabled && (
				<Modal title={title} wide onClose={() => setEnabled(false)}>
					<div className='flex gap-4 items-center'>
						<label className='flex items-center gap-2 bg-tp px-3 py-2 flex-1 min-w-0'>
							<FaSearch aria-hidden='true' />
							<input
								aria-label='Search events'
								placeholder='Search by name or ID…'
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								className='w-full min-w-0 outline-none'
							/>
						</label>
						<button type='button' onClick={() => setEnabled(false)} className='underline'>
							Close
						</button>
					</div>
					<p className='text-sm'>Choose an event to feature on the home page.</p>
					{error ? (
						<div role='alert'>
							<p>{error}</p>
							<button
								type='button'
								className='underline text-red'
								onClick={() => setRetry((value) => value + 1)}>
								Try again
							</button>
						</div>
					) : !details || loading ? (
						<div role='status' className='grid sm:grid-cols-2 gap-4'>
							<span className='sr-only'>Loading events…</span>
							{[0, 1, 2, 3].map((i) => (
								<div key={i} className='h-56 bg-tp animate-pulse' />
							))}
						</div>
					) : (
						<div className='grid sm:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto overscroll-contain p-1'>
							{filtered.map((ev) => {
								const images = details.images.filter(
									(img) => String(img.eventID) === String(ev.id),
								);
								const thumbnail = images.find((img) => img.isThumbnail) || images[0];
								const dates = details.dates
									.filter((date) => String(date.eventID) === String(ev.id))
									.sort((a, b) => a.date.localeCompare(b.date));
								const selected = String(initialSelectedEventID) === String(ev.id);
								return (
									<button
										key={ev.id}
										type='button'
										aria-pressed={selected}
										onClick={() => {
											onSelectedEventIDChange?.(ev.id);
											setEnabled(false);
										}}
										className={`text-left border-2 ${selected ? 'border-red' : 'border-transparent'} bg-tp hover:border-red focus-visible:outline-2 focus-visible:outline-red overflow-hidden`}>
										<div className='aspect-[16/7] bg-darkred/10 flex items-center justify-center'>
											{thumbnail ? (
												<img
													src={thumbnail.photoURL || thumbnail.url}
													alt=''
													loading='lazy'
													className='w-full h-full object-cover'
												/>
											) : (
												<FaCalendarAlt aria-hidden='true' className='text-3xl text-darkred/50' />
											)}
										</div>
										<div className='p-4 space-y-2'>
											<div className='flex justify-between gap-2'>
												<span className='text-xl'>{ev.title}</span>
												<span className='text-sm'>#{ev.id}</span>
											</div>
											{!!ev.isArchived && <span className='text-red text-sm'>Archived</span>}
											{dates.map((date) => {
												const dateLabel = new Date(
													date.date.slice(0, 10) + 'T12:00:00',
												).toLocaleDateString(
													undefined,
													ev.isRecurring
														? { weekday: 'long' }
														: { month: 'short', day: 'numeric', year: 'numeric' },
												);
												const times = details.times.filter(
													(time) => String(time.eventDateID) === String(date.id),
												);
												return (
													<div key={date.id} className='text-sm flex gap-2 items-start'>
														<FaClock aria-hidden='true' className='mt-1 shrink-0' />
														<span className={date.isCancelled ? 'line-through' : ''}>
															{ev.isRecurring ? 'Every ' : ''}
															{dateLabel}
															<br />
															{times.length
																? times
																		.map(
																			(time) =>
																				displayTime(time.startTime) +
																				(time.endTime ? ' – ' + displayTime(time.endTime) : ''),
																		)
																		.join(', ')
																: 'Time not set'}
															{date.isCancelled ? ' (cancelled)' : ''}
														</span>
													</div>
												);
											})}
											{!dates.length && <p className='text-sm'>Schedule not set</p>}
											{selected && <p className='text-red text-sm'>Selected</p>}
										</div>
									</button>
								);
							})}
							{!filtered.length && (
								<p className='col-span-full py-8 text-center'>No events found.</p>
							)}
						</div>
					)}
				</Modal>
			)}
		</div>
	);
}
