import LoadError from '@/components/ui/LoadError';
import React, { useState, useEffect } from 'react';
import { FaClock } from 'react-icons/fa';
import Link from 'next/link';
import { useEvents } from '../../contexts/EventsContext';
import { formatShortDate, formatTime } from '../../helper/textFormat';

function EventItem({ event, eventDates }) {
	const { fetchEventTimesByDateId, getLongDayOfWeek } = useEvents();
	const [timesMap, setTimesMap] = useState({});
	const [error, setError] = useState(null);

	useEffect(() => {
		eventDates.forEach((dateObj) => {
			if (!timesMap[dateObj.id]) {
				fetchEventTimesByDateId(dateObj.id)
					.then((data) => {
						setTimesMap((prevMap) => ({ ...prevMap, [dateObj.id]: data || [] }));
					})
					.catch((err) => setError(err.message));
			}
		});
	}, [eventDates, fetchEventTimesByDateId]);

	if (error) {
		return <LoadError label='event times' />;
	}
	const loadingTimes = eventDates.some((date) => !timesMap[date.id]);

	return (
		<Link href={`/events/${event.id}`} className='entry-content font-dm clickable'>
			{/* Date/Time row */}
			<div
				aria-busy={loadingTimes}
				className={`entry-meta text-xs text-darkred px-4 py-0.5 -skew-x-[30deg] relative flex items-center space-x-2 ${loadingTimes ? 'w-44 bg-darkred/10 motion-safe:animate-pulse' : 'w-max bg-accent'}`}>
				{!loadingTimes && eventDates.map((dateObj, idx) => {
					const times = timesMap[dateObj.id] || [];
					if (!times.length) return null;

					const date = event.isRecurring
						? `${getLongDayOfWeek(dateObj.date) + 'S'}`
						: formatShortDate(dateObj.date);

					const timesString = times
						.map((t) => t?.startTime && formatTime(t.startTime))
						.filter(Boolean)
						.join(', ');

					return (
						<React.Fragment key={dateObj.id}>
							<span className={`skew-x-[30deg] whitespace-nowrap`}>
								{idx > 0 && <span className='pr-2'>|</span>}
								<span className={` ${dateObj.isCancelled ? 'line-through' : ''}`}>
									{date} <span>@ {timesString}</span>
								</span>
							</span>
						</React.Fragment>
					);
				})}
			</div>

			<div className='entry-row bg-tp -skew-x-[30deg] relative text-base '>
				<div className='entry-id text-bkg text-center bg-darkred'>
					<p className='block md:hidden skew-x-[30deg] whitespace-nowrap'>{event.id}</p>
					<p className='hidden md:block skew-x-[30deg] whitespace-nowrap'>eid: {event.id}</p>
				</div>
				<div className='entry-title text-bkg bg-red text-center'>
					<p className='skew-x-[30deg]'>{event.title}</p>
				</div>

				<div className='entry-body text-darkred'>
					<div
						className='skew-x-[30deg] prose prose-sm line-clamp-1 overflow-hidden text-ellipsis whitespace-nowrap'
						dangerouslySetInnerHTML={{ __html: event.description }}
					/>
				</div>
			</div>
		</Link>
	);
}

export default EventItem;
