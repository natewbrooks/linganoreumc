import { FaLock } from 'react-icons/fa';
import { useMemo } from 'react';
import zxcvbn from 'zxcvbn';

export default function PasswordStrength({ password }) {
	// Dropbox recommends limiting estimation to 100 characters to keep typing responsive.
	const score = useMemo(() => (password ? zxcvbn(password.slice(0, 100)).score : 0), [password]);
	const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];
	const colors = ['bg-red', 'bg-orange-600', 'bg-yellow-600', 'bg-lime-700', 'bg-green-700'];
	return (
		<div className='flex items-center gap-2'>
			<FaLock aria-hidden='true' className='shrink-0 text-darkred' size={12} />
			<div
				role='meter'
				aria-label='Estimated password strength'
				aria-valuemin={0}
				aria-valuemax={4}
				aria-valuenow={score}
				aria-valuetext={password ? labels[score] : 'Enter a new password'}
				className='h-1.5 w-full bg-bkg-tp skew-x-[30deg] overflow-hidden'>
				<div
					className={`h-full transition-[width] ${colors[score]}`}
					style={{ width: `${password ? (score + 1) * 20 : 0}%` }}
				/>
			</div>
		</div>
	);
}
