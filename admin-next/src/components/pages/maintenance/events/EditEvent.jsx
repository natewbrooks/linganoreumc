'use client';
import LoadError from '@/components/ui/LoadError';
import React, { useEffect, useState } from 'react';
import EventForm from '@/components/events/EventForm';
import { useEvents } from '@/contexts/EventsContext';

function EditEvent({ id }) {
	const { fetchEventById, fetchEventDatesById, fetchEventTimesByDateId, fetchEventImages } =
		useEvents();

	const [editData, setEditData] = useState(null);
	const [error, setError] = useState(null);

	useEffect(() => {
		const loadEventData = async () => {
			try {
				const [event, dates, images] = await Promise.all([
					fetchEventById(id),
					fetchEventDatesById(id),
					fetchEventImages(id),
				]);
				if (!event) throw new Error('Failed to fetch event');

				if (!Array.isArray(dates)) throw new Error('Failed to fetch event dates');

				const timesPerDate = await Promise.all(dates.map((d) => fetchEventTimesByDateId(d.id)));

				const formattedImages = Array.isArray(images)
					? images.map((img) => ({
							url: typeof img.url === 'string' ? img.url : String(img.url),
							active: img.isThumbnail === true,
						}))
					: [];

				const mergedData = {
					id: event.id,
					title: event.title,
					description: event.description,
					isRecurring: event.isRecurring,
					isFeatured: event.isFeatured,
					eventImages: formattedImages,
					eventDateData: dates.map((d, i) => ({
						eventDateID: d.id,
						date: d.date,
						isCancelled: !!d.isCancelled,
						times: (timesPerDate[i] || []).map((t) => ({
							eventTimeID: t.id,
							startTime: t.startTime,
							endTime: t.endTime,
						})),
					})),
				};

				setEditData(mergedData);
			} catch (err) {
				console.error('Error loading event data:', err);
				setError(err.message);
			}
		};

		loadEventData();
	}, [id, fetchEventById, fetchEventDatesById, fetchEventTimesByDateId, fetchEventImages]);

	if (error) return <LoadError label='this event' />;
	if (!editData)
		return (
			<div className={`italic text-center text-sm font-dm text-darkred`}>
				Loading event details...
			</div>
		);

	return (
		<div className='flex flex-col w-full'>
			<EventForm key={editData.id} mode='edit' initialData={editData} />
		</div>
	);
}

export default EditEvent;
