'use client';
import React from 'react';
import Link from 'next/link';
import { formatShortDate, formatTime } from '../../helper/textFormat';

function SermonItem({ sermon }) {
	// Format lastEditDate
	const editDateObj = new Date(sermon.lastEditDate);
	const localEditDate = editDateObj.toLocaleDateString('en-US', {
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		timeZone: 'America/New_York',
	});
	const localEditTime = editDateObj.toLocaleTimeString('en-US', {
		hour: '2-digit',
		minute: '2-digit',
		hour12: true,
		timeZone: 'America/New_York',
	});

	// Format publishDate (only date, no time)
	const formattedPublishDate = sermon.publishDate ? formatShortDate(sermon.publishDate) : 'N/A';

	return (
		<Link href={`/sermons/${sermon.id}`} className='entry-content font-dm outline-0 clickable'>
			{/* Top Info Panel */}
			<div className='entry-meta text-xs text-darkred bg-accent px-4 py-0.5 w-fit -skew-x-[30deg] flex flex-col md:flex-row md:items-center md:space-x-4'>
				<span className=' skew-x-[30deg]'>Published: {formattedPublishDate}</span>
				<span className='hidden md:inline-block skew-x-[30deg]'>
					Last edited: {localEditDate} @ {localEditTime}
				</span>
			</div>

			{/* Main Content Row */}
			<div className='entry-row bg-tp -skew-x-[30deg] relative text-base '>
				{/* ID Panel */}
				<div className='entry-id text-bkg text-center bg-darkred'>
					<p className='hidden md:block skew-x-[30deg] whitespace-nowrap'>sid: {sermon.id}</p>
					<p className='block md:hidden skew-x-[30deg] whitespace-nowrap'>{sermon.id}</p>
				</div>

				{/* Title Panel */}
				<div className='entry-title text-bkg bg-red text-center'>
					<p className='skew-x-[30deg]'>{sermon.title}</p>
				</div>

				{/* Body */}
				<div className='entry-body text-darkred'>
					<div
						className='skew-x-[30deg] prose prose-sm line-clamp-1 whitespace-nowrap overflow-hidden'
						dangerouslySetInnerHTML={{ __html: sermon.body }}
					/>
				</div>
			</div>
		</Link>
	);
}

export default SermonItem;
