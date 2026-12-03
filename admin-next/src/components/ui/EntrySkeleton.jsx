export default function EntrySkeleton({ label, metadata = true }) {
	return (
		<div role='status' aria-label={`Loading ${label}`} className='space-y-4'>
			<span className='sr-only'>Loading {label}…</span>
			{Array.from({ length: 5 }, (_, index) => (
				<div
					key={index}
					aria-hidden='true'
					className='entry-list-row flex items-center motion-safe:animate-pulse'>
					{metadata && (
						<div className='absolute -left-5 min-[1080px]:-left-7 top-8'>
							<div className='relative top-1 -left-4 h-4 w-5 -skew-x-[30deg] border-2 border-darkred/10 bg-darkred/20' />
						</div>
					)}
					<div className='entry-content'>
						{metadata && <div className='entry-meta w-44 bg-darkred/10 -skew-x-[30deg]' />}
						<div className='entry-row bg-tp -skew-x-[30deg]'>
							<div className='entry-id h-full bg-darkred/20' />
							<div className='entry-title w-1/3 h-full bg-darkred/10' />
							<div className='entry-body'>
								<div className='h-3 w-full bg-darkred/10' />
							</div>
						</div>
					</div>
					{metadata && (
						<div className='entry-actions'>
							<div className='h-10 w-8 bg-darkred/10 -skew-x-[30deg]' />
							<div className='h-10 w-8 bg-darkred/10 -skew-x-[30deg]' />
						</div>
					)}
				</div>
			))}
		</div>
	);
}
