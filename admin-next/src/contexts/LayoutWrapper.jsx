'use client';

import { useState } from 'react';
import LiveVisitorCount from '@/components/ui/LiveVisitorCount';
import Navigation from '@/components/nav/Navigation';
import MobileNavigation from '@/components/nav/MobileNavigation';

export default function LayoutWrapper({ children }) {
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	return (
		<div className='flex flex-col'>
			{/* Sticky nav + banner */}
			<div className={`bg-darkred sticky top-0 z-30 mb-20`}>
				<div className='h-12 flex items-center justify-end px-6 md:px-40'>
					<LiveVisitorCount />
				</div>
				<div className={`hidden md:block`}>
					<Navigation />
				</div>
				<div className={`block md:hidden`}>
					<MobileNavigation open={mobileMenuOpen} setOpen={setMobileMenuOpen} />
				</div>
				<div className={`absolute top-full left-6 md:left-32 mt-4 md:mt-8 w-max bg-bkg ${mobileMenuOpen ? 'hidden md:block' : ''}`}>
					<h3 className='text-darkred font-dm text-xl'>Admin Dashboard</h3>
				</div>
			</div>

			<div className={`flex flex-row overflow-hidden min-[1080px]:overflow-visible px-2`}>
				<div className={`justify-center flex w-full h-full`}>
					<div className={`  w-full h-full max-w-[800px] 2xl:max-w-[1000px] px-4 mx-auto`}>
						{children}
					</div>
				</div>
			</div>
		</div>
	);
}
