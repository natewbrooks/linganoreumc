import React from 'react';

export default function Filter({ filter, setFilter, filterOptions }) {
	return (
		<div className='relative w-full'>
			{/* Skewed background shape, behind text */}

			{/* Scrollable filter options (not skewed for clarity) */}
			<div className='relative z-10 overflow-x-auto whitespace-nowrap px-4'>
				<div className='flex font-dm text-sm space-x-2'>
					{filterOptions.map((option) => (
						<button
							type='button'
							aria-pressed={filter === option}
							key={option}
							onClick={() => setFilter(option)}
							className={`transition px-3 py-1 cursor-pointer ${
								filter === option ? 'text-red underline underline-offset-4' : 'text-darkred/80'
							}`}>
							{option.charAt(0).toUpperCase() + option.slice(1)}
						</button>
					))}
				</div>
			</div>
		</div>
	);
}
