import useFormHistory from '@/hooks/useFormHistory';
import EditToolbar from '@/components/ui/EditToolbar';
import { useDialog } from '@/contexts/DialogContext';
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useEvents } from '../../contexts/EventsContext';
import DateTimeFields from './DateTimeFields';
import TextInput from '../ui/TextInput';
import BodyTextInput from '../ui/BodyTextInput';
import SelectEventImages from './SelectEventImages';
import SelectEventDays from './SelectEventDays';
import RichTextEditor from '../ui/RichTextEditor';

function EventForm({ mode = 'create', initialData = null, setParentEventID = null }) {
	const { showAlert } = useDialog();
	const router = useRouter();
	const {
		events,
		createEvent,
		updateEvent,
		createEventDate,
		updateEventDate,
		deleteEventDate,
		createEventTime,
		updateEventTime,
		deleteEventTimes,
		fetchEventDatesById,
		fetchEventTimesByDateId,
		setThumbnailImage,
	} = useEvents();

	const [title, setTitle] = useState('');
	const [description, setDescription] = useState('');
	const [isRecurring, setIsRecurring] = useState(false);
	const [isFeatured, setIsFeatured] = useState(false);
	const [dateTimeData, setDateTimeData] = useState([]);
	const [eventID, setEventID] = useState(null);
	const [eventImages, setEventImages] = useState([]);
	const originalDateIDsRef = useRef([]);
	const savedImagesRef = useRef(initialData?.eventImages || []);

	const [saving, setSaving] = useState(false);
	const history = useFormHistory(
		{ title, description, isRecurring, isFeatured, dateTimeData },
		(snapshot) => {
			setTitle(snapshot.title);
			setDescription(snapshot.description);
			setIsRecurring(snapshot.isRecurring);
			setIsFeatured(snapshot.isFeatured);
			setDateTimeData(snapshot.dateTimeData);
		},
		mode === 'edit' && Boolean(eventID),
	);

	useEffect(() => {
		if (mode === 'edit' && initialData) {
			setTitle(initialData.title || '');
			setDescription(initialData.description || '');
			setIsRecurring(initialData.isRecurring || false);
			setIsFeatured(initialData.isFeatured || false);
			setEventID(initialData.id || null);

			if (initialData.eventDateData?.length) {
				const converted = initialData.eventDateData.map((dateEntry) => {
					const times =
						(dateEntry.times || []).length > 0
							? dateEntry.times.map((t) =>
									typeof t === 'string'
										? { startTime: t, endTime: '' }
										: { startTime: t.startTime, endTime: t.endTime },
								)
							: [{ startTime: '', endTime: '' }];

					return {
						eventDateID: dateEntry.eventDateID,
						date: dateEntry.date,
						isCancelled: dateEntry.isCancelled || false,
						times,
					};
				});

				setDateTimeData(converted);

				originalDateIDsRef.current = converted.map((d) => d.eventDateID).filter(Boolean);
			} else {
				setDateTimeData([{ date: '', times: [{ startTime: '', endTime: '' }] }]);
			}

			if (initialData.eventImages) {
				setEventImages(initialData.eventImages);
			}
		}
	}, [mode, initialData]);

	useEffect(() => {
		if (mode === 'create') {
			const createDraft = async () => {
				try {
					const draft = await createEvent({
						title: 'Untitled Draft',
						description: '',
						isRecurring: false,
						isFeatured: false,
						isDraft: true,
					});
					if (draft?.eventID) {
						setEventID(draft.eventID);
						setParentEventID(draft.eventID);
					}
				} catch (err) {
					console.error('Failed to create draft event:', err);
				}
			};

			createDraft();
			setDateTimeData([{ date: '', times: [{ startTime: '', endTime: '' }] }]);
		}
	}, [mode]);

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (saving) return;

		if (!title || !description || dateTimeData.some((d) => !d.date)) {
			await showAlert('Please fill in title, description, and all date fields.');
			return;
		}

		const hasAtLeastOneTime =
			dateTimeData.length > 0 &&
			dateTimeData.every(
				(d) => Array.isArray(d.times) && d.times.some((t) => (t?.startTime?.trim?.() || '') !== ''),
			);

		if (!hasAtLeastOneTime) {
			await showAlert('Add at least one date and a start time for every date.');
			return;
		}

		setSaving(true);
		try {
			const titleExists = events.some(
				(event) => event.title.toLowerCase() === title.trim().toLowerCase(),
			);

			if (mode === 'create' && titleExists) {
				await showAlert(
					'An event with this title already exists. Please choose a different title.',
				);
				return;
			}

			const sortedDateTimeData = [...dateTimeData]
				.filter((d) => !!d.date)
				.sort((a, b) => new Date(a.date) - new Date(b.date))
				.map((dateObj) => ({
					...dateObj,
					isCancelled: !!dateObj.isCancelled,
					times: [...dateObj.times].sort((a, b) =>
						(a.startTime || '').localeCompare(b.startTime || ''),
					),
				}));

			setDateTimeData(sortedDateTimeData);

			let finalEventID = eventID;

			if (mode === 'create') {
				if (!eventID) {
					await showAlert('Event ID not initialized.');
					return;
				}
				// Update draft to finalize it
				await updateEvent(eventID, {
					title,
					description,
					isRecurring,
					isFeatured,
					isDraft: false,
				});
			} else {
				await updateEvent(eventID, {
					title,
					description,
					isRecurring,
					isFeatured,
				});
			}

			for (const dateEntry of sortedDateTimeData) {
				const { date, times, isCancelled = false, eventDateID } = dateEntry;
				let finalDateID = eventDateID;

				if (!eventDateID) {
					const newDate = await createEventDate(finalEventID, date, isCancelled);
					if (!newDate || !newDate.eventDateID) {
						throw new Error('Could not save the new date. Existing dates were kept.');
					}
					finalDateID = newDate.eventDateID;
					dateEntry.eventDateID = finalDateID;
				} else {
					await updateEventDate(eventDateID, date, isCancelled);
					await deleteEventTimes(eventDateID);
				}

				for (const { startTime, endTime } of times) {
					if (finalDateID && startTime && startTime.trim() !== '') {
						await createEventTime(finalDateID, startTime, endTime || null);
					} else {
						console.error('Invalid data for creating event time:', { finalDateID, startTime });
					}
				}
			}

			if (mode === 'edit') {
				const updatedEventDateIDs = sortedDateTimeData.map((d) => d.eventDateID).filter(Boolean);
				const deletedDateIDs = originalDateIDsRef.current.filter(
					(originalID) => !updatedEventDateIDs.includes(originalID),
				);
				for (const id of deletedDateIDs) {
					await deleteEventDate(id);
				}
			}

			if (eventImages && eventImages.length > 0) {
				let selectedImage = null;

				if (eventImages.length === 1) {
					selectedImage = eventImages[0];
				} else {
					selectedImage = eventImages.find((img) => img.active);
				}

				if (selectedImage?.url) {
					const filename = selectedImage.url.split('/').pop();
					if (filename) {
						await setThumbnailImage(finalEventID, filename);
					}
				}
			}

			originalDateIDsRef.current = sortedDateTimeData
				.map((entry) => entry.eventDateID)
				.filter(Boolean);
			savedImagesRef.current = eventImages;
			setDateTimeData(sortedDateTimeData);
			history.markSaved({
				title,
				description,
				isRecurring,
				isFeatured,
				dateTimeData: sortedDateTimeData,
			});

			await showAlert(
				mode === 'create' ? 'Event created successfully!' : 'Event updated successfully!',
			);
			if (mode === 'create') router.push('/events');
		} catch (err) {
			console.error(err);
			await showAlert('Error occurred while saving the event.');
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className='w-full'>
			<form className='flex flex-col font-dm px-4 min-h-[800px] pb-12' onSubmit={handleSubmit}>
				<fieldset disabled={saving} className='contents'>
					{mode === 'edit' && (
						<EditToolbar
							kind='Event'
							history={history}
							saving={saving}
							dirty={
								history.dirty ||
								JSON.stringify(eventImages) !== JSON.stringify(savedImagesRef.current)
							}
						/>
					)}
					<div className='flex flex-col '>
						<span className='font-dm text-md'>Details</span>
						<div className='flex flex-col space-y-2 md:px-4 py-3'>
							<TextInput
								title='Title'
								toggleHeader={true}
								value={title}
								type='text'
								maxLength={40}
								onChange={(e) => setTitle(e.target.value)}
							/>
							{/* <BodyTextInput
							title='Description'
							value={description}
							maxLength={110}
							onChange={(e) => setDescription(e.target.value)}
						/> */}
							<RichTextEditor title={`Description`} value={description} onChange={setDescription} initialHeight={300} />
							<div className='flex flex-row flex-wrap items-center gap-x-6 gap-y-3 mt-2'>
								<div className='flex items-center gap-2 text-sm'>
									<input
										type='checkbox'
										id='recurring-event'
										checked={isRecurring}
										onChange={(e) => setIsRecurring(e.target.checked)}
										className='event-option-checkbox'
									/>
									<label htmlFor='recurring-event' className='cursor-pointer'>
										Recurring Event?
									</label>
								</div>
								<div className='flex items-center gap-2 text-sm'>
									<input
										type='checkbox'
										id='featured-event'
										checked={isFeatured}
										onChange={(e) => setIsFeatured(e.target.checked)}
										className='event-option-checkbox'
									/>
									<label htmlFor='featured-event' className='cursor-pointer'>
										Featured Event?
									</label>
								</div>
							</div>
						</div>
					</div>

					<div className='flex flex-col space-y-3'>
						<span className='font-dm text-md'>Dates & Times</span>

						{!isRecurring ? (
							<>
								<div className='flex flex-col space-y-4 max-w-xl'>
									<DateTimeFields
										dateTimeData={dateTimeData}
										setDateTimeData={setDateTimeData}
										deleteEventDate={deleteEventDate}
									/>
								</div>
							</>
						) : (
							<SelectEventDays
								dateTimeData={dateTimeData}
								setDateTimeData={setDateTimeData}
								deleteEventDate={deleteEventDate}
							/>
						)}
					</div>

					{eventID && (
						<div className='flex flex-col mt-6'>
							<span className='font-dm text-md'>Event Images</span>
							<span className='font-dm text-xs md:text-sm text-black'>
								* Checked image determines the event thumbnail
							</span>

							<div className='flex flex-col space-y-4 md:px-4 py-3'>
								<SelectEventImages
									eventID={eventID}
									eventImages={eventImages}
									onChangeEventImages={setEventImages}
								/>
							</div>
						</div>
					)}

					<div className='flex w-full justify-end space-x-4 mt-8'>
						<button
							type='reset'
							className='outline-none clickable px-3 py-1'
							onClick={() =>
								setDateTimeData([{ date: '', times: [{ startTime: '', endTime: '' }] }])
							}>
							Reset Fields
						</button>
						<button
							type='submit'
							disabled={saving}
							className='bg-red text-bkg px-3 py-1 outline-none clickable-r-skew'>
							<div className={`skew-l`}>{mode === 'create' ? 'Create Event' : 'Update Event'}</div>
						</button>
					</div>
				</fieldset>
			</form>
		</div>
	);
}

export default EventForm;
