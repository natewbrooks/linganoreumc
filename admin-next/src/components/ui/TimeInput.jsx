import { useEffect, useState } from 'react';
import { displayTime, parseTime } from '@/helper/timeInput.mjs';
export default function TimeInput({ value, onChange, label, required = false }) {
	const [text, setText] = useState(displayTime(value));
	useEffect(() => {
		setText(displayTime(value));
	}, [value]);
	return (
		<label className='flex flex-col gap-1 text-sm'>
			{label}
			<input
				type='text'
				aria-label={label}
				required={required}
				placeholder='7:30 AM'
				value={text}
				className='w-32 max-w-full bg-tp border-l-4 border-red px-2 py-2'
				onChange={(event) => {
					const input = event.target;
					setText(input.value);
					const parsed = parseTime(input.value);
					input.setCustomValidity(parsed === null ? 'Use a time such as 7 AM or 7:30 PM.' : '');
					if (parsed !== null) onChange(parsed);
				}}
				onBlur={() => {
					const parsed = parseTime(text);
					if (parsed !== null) setText(displayTime(parsed));
				}}
			/>
		</label>
	);
}
