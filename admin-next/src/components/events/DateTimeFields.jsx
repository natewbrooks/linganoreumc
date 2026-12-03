import React from 'react';
import { FaPlus } from 'react-icons/fa';
import RemoveButton from '../ui/RemoveButton';
import TimeInput from '../ui/TimeInput';

export default function DateTimeFields({ dateTimeData, setDateTimeData }) {
	const updateDate = (index, changes) =>
		setDateTimeData((current) =>
			current.map((entry, i) => (i === index ? { ...entry, ...changes } : entry)),
		);
	const updateTime = (dateIndex, timeIndex, changes) =>
		setDateTimeData((current) =>
			current.map((entry, i) =>
				i === dateIndex
					? {
							...entry,
							times: entry.times.map((time, j) =>
								j === timeIndex ? { ...time, ...changes } : time,
							),
						}
					: entry,
			),
		);
	return (
		<div className='w-full max-w-xl space-y-5'>
			<p className='text-sm text-darkred'>
				Keep at least one date and one start time per date. End times are optional.
			</p>
			{dateTimeData.map((entry, dateIndex) => (
				<fieldset
					key={entry.eventDateID || dateIndex}
					className='border-l-4 border-red pl-3 space-y-3'>
					<legend className='font-semibold'>Date {dateIndex + 1}</legend>
					<div className='flex flex-wrap items-end gap-3'>
						<label className='flex flex-col gap-1 text-sm'>
							Date
							<input
								type='date'
								required
								value={entry.date?.slice(0, 10) || ''}
								className='w-48 max-w-full bg-tp px-2 py-2'
								onChange={(event) => updateDate(dateIndex, { date: event.target.value })}
							/>
						</label>
						<RemoveButton
							disabled={dateTimeData.length <= 1}
							reason='An event needs at least one date.'
							onClick={() => {
								if (dateTimeData.length > 1)
									setDateTimeData((current) => current.filter((_, i) => i !== dateIndex));
							}}>
							Remove date
						</RemoveButton>
					</div>
					<label className='flex items-center gap-2 text-sm'>
						<input
							type='checkbox'
							className='size-5 accent-red'
							checked={Boolean(entry.isCancelled)}
							onChange={(event) => updateDate(dateIndex, { isCancelled: event.target.checked })}
						/>
						Mark this date canceled
					</label>
					{entry.times.map((time, timeIndex) => (
						<div key={timeIndex} className='flex flex-wrap items-end gap-3'>
							<TimeInput
								label={`Start time ${timeIndex + 1}`}
								required
								value={time.startTime || ''}
								onChange={(startTime) => updateTime(dateIndex, timeIndex, { startTime })}
							/>
							<TimeInput
								label={`End time ${timeIndex + 1} (optional)`}
								value={time.endTime || ''}
								onChange={(endTime) => updateTime(dateIndex, timeIndex, { endTime })}
							/>
							<RemoveButton
								disabled={entry.times.length <= 1}
								reason='Each date needs at least one start time.'
								label={`Remove time ${timeIndex + 1} from date ${dateIndex + 1}`}
								onClick={() => {
									if (entry.times.length > 1)
										updateDate(dateIndex, { times: entry.times.filter((_, i) => i !== timeIndex) });
								}}>
								Remove time
							</RemoveButton>
						</div>
					))}
					<button
						type='button'
						onClick={() =>
							updateDate(dateIndex, { times: [...entry.times, { startTime: '', endTime: '' }] })
						}
						className='flex items-center gap-2 bg-bkg-tp px-3 py-2'>
						<FaPlus aria-hidden='true' />
						Add time
					</button>
				</fieldset>
			))}
			<button
				type='button'
				onClick={() =>
					setDateTimeData((current) => [
						...current,
						{ date: '', times: [{ startTime: '', endTime: '' }], isCancelled: false },
					])
				}
				className='flex items-center gap-2 bg-red text-white px-3 py-2'>
				<FaPlus aria-hidden='true' />
				Add date
			</button>
		</div>
	);
}
