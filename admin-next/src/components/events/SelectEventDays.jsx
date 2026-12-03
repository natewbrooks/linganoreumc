import React, { useState } from 'react';
import { FaPlus } from 'react-icons/fa';
import RemoveButton from '../ui/RemoveButton';
import TimeInput from '../ui/TimeInput';

function SelectEventDays({ dateTimeData = [], setDateTimeData }) {
	const [skippedDates, setSkippedDates] = useState({});
	const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
	const dayLabels = {
		MON: 'Mondays',
		TUE: 'Tuesdays',
		WED: 'Wednesdays',
		THU: 'Thursdays',
		FRI: 'Fridays',
		SAT: 'Saturdays',
		SUN: 'Sundays',
	};

	const getNextWeekdayDate = (abbr) => {
		const dayMap = { SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6 };
		const targetDay = dayMap[abbr];
		const today = new Date();

		for (let i = 1; i <= 7; i++) {
			const next = new Date(today);
			next.setDate(today.getDate() + i);
			if (next.getDay() === targetDay) {
				return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(
					next.getDate(),
				).padStart(2, '0')}`;
			}
		}
		return null;
	};

	const getAbbrFromDate = (dateStr) => {
		const [year, month, day] = dateStr.split('-').map(Number);
		const date = new Date(year, month - 1, day); // Month is 0-based
		const weekday = date.getDay();

		return ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][weekday];
	};

	const formatDateInEST = (dateStr) => {
		const [year, month, day] = dateStr.split('-').map(Number);
		const utcDate = new Date(Date.UTC(year, month - 1, day, 5)); // 5 AM UTC = midnight EST

		return new Intl.DateTimeFormat('en-US', {
			timeZone: 'America/New_York',
			month: 'short',
			day: 'numeric',
			year: 'numeric',
		}).format(utcDate);
	};

	const dayDataMap = {};
	for (const entry of dateTimeData) {
		if (!entry.date) continue;
		const abbr = entry.abbr || getAbbrFromDate(entry.date);
		if (!dayDataMap[abbr]) {
			dayDataMap[abbr] = { ...entry };
		}
	}

	const selectedDays = Object.keys(dayDataMap);

	const applyUpdate = (updatedMap) => {
		const ordered = days.filter((abbr) => updatedMap[abbr]).map((abbr) => updatedMap[abbr]);
		setDateTimeData(ordered);
	};

	const addDaysToDate = (dateStr, days) => {
		const [year, month, day] = dateStr.split('-').map(Number);
		const date = new Date(year, month - 1, day);
		date.setDate(date.getDate() + days);

		return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
			date.getDate(),
		).padStart(2, '0')}`;
	};

	const skipDate = (abbr) => {
		const updated = { ...dayDataMap };
		if (updated[abbr]?.date) {
			const previous = updated[abbr].date;
			const next = addDaysToDate(previous, 7);
			setSkippedDates((current) => ({
				...current,
				[abbr]: { ...current[abbr], [next]: previous },
			}));
			updated[abbr].date = next;
			applyUpdate(updated);
		}
	};

	const toggleDay = (abbr) => {
		const updated = { ...dayDataMap };

		if (updated[abbr]) {
			if (selectedDays.length <= 1) return;
			delete updated[abbr];
		} else {
			updated[abbr] = {
				abbr,
				date: getNextWeekdayDate(abbr),
				times: [{ startTime: '', endTime: '' }],
				isCancelled: false,
			};
		}

		applyUpdate(updated);
	};

	const addTimeField = (abbr) => {
		const updated = { ...dayDataMap };
		updated[abbr].times.push({ startTime: '', endTime: '' });
		applyUpdate(updated);
	};

	const removeTimeField = (abbr, index) => {
		if (dayDataMap[abbr].times.length <= 1) return;
		const updated = { ...dayDataMap };
		updated[abbr].times.splice(index, 1);
		applyUpdate(updated);
	};

	const handleStartTimeChange = (abbr, timeIndex, value) => {
		const updated = { ...dayDataMap };
		if (!updated[abbr]?.times?.[timeIndex]) return;
		updated[abbr].times[timeIndex].startTime = value;
		applyUpdate(updated);
	};

	const handleEndTimeChange = (abbr, timeIndex, value) => {
		const updated = { ...dayDataMap };
		if (!updated[abbr]?.times?.[timeIndex]) return;
		updated[abbr].times[timeIndex].endTime = value;
		applyUpdate(updated);
	};

	return (
		<div className='w-full max-w-xl space-y-4'>
			<p className='text-sm'>
				Choose at least one day and one start time per day. End times are optional.
			</p>
			<div className='flex flex-wrap gap-2'>
				{days.map((day) => (
					<button
						key={day}
						type='button'
						aria-pressed={selectedDays.includes(day)}
						disabled={selectedDays.length === 1 && selectedDays.includes(day)}
						onClick={() => toggleDay(day)}
						className={`px-2 py-2 ${selectedDays.includes(day) ? 'bg-red text-white' : 'bg-tp'} disabled:cursor-default`}>
						{day}
					</button>
				))}
			</div>
			{days
				.filter((day) => selectedDays.includes(day))
				.map((abbr) => {
					const entry = dayDataMap[abbr];
					return (
						<fieldset key={abbr} className='border-l-4 border-red pl-3 space-y-3'>
							<legend className='font-semibold'>{dayLabels[abbr]}</legend>
							<div className='flex flex-wrap gap-3 items-center'>
								<span className='text-sm' aria-live='polite'>
									Next occurrence: {formatDateInEST(entry.date)}
								</span>
								<button type='button' className='text-red underline' onClick={() => skipDate(abbr)}>
									Skip {formatDateInEST(entry.date)}
								</button>
								{skippedDates[abbr]?.[entry.date] && (
									<button
										type='button'
										className='text-red underline'
										onClick={() => {
											const updated = {
												...dayDataMap,
												[abbr]: { ...entry, date: skippedDates[abbr][entry.date] },
											};
											applyUpdate(updated);
										}}>
										Undo skip
									</button>
								)}
							</div>
							{entry.times.map((time, index) => (
								<div key={index} className='flex flex-wrap items-end gap-3'>
									<TimeInput
										label={`Start time ${index + 1}`}
										required
										value={time.startTime || ''}
										onChange={(value) => handleStartTimeChange(abbr, index, value)}
									/>
									<TimeInput
										label={`End time ${index + 1} (optional)`}
										value={time.endTime || ''}
										onChange={(value) => handleEndTimeChange(abbr, index, value)}
									/>
									<RemoveButton
										disabled={entry.times.length <= 1}
										reason='Each date needs at least one start time.'
										onClick={() => removeTimeField(abbr, index)}>
										Remove time
									</RemoveButton>
								</div>
							))}
							<button
								type='button'
								onClick={() => addTimeField(abbr)}
								className='flex items-center gap-2 bg-bkg-tp px-3 py-2'>
								<FaPlus aria-hidden='true' />
								Add time
							</button>
						</fieldset>
					);
				})}
		</div>
	);
}
export default SelectEventDays;
