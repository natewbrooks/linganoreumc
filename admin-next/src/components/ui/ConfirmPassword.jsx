import dynamic from 'next/dynamic';

const PasswordStrength = dynamic(() => import('./PasswordStrength'));

export default function ConfirmPassword({ password, value, onChange }) {
	const matches = Boolean(password) && password === value;
	return (
		<div className='space-y-1'>
			<label className='block bg-tp w-full skew-x-[30deg]'>
				<span className='sr-only'>Confirm new password</span>
				<input
					type='password'
					placeholder='Confirm new password'
					autoComplete='new-password'
					value={value}
					onChange={(event) => onChange(event.target.value)}
					className='py-1 w-full -skew-x-[30deg] px-4 outline-none'
					required
					aria-invalid={Boolean(value) && !matches}
				/>
			</label>
			<PasswordStrength password={password} />
			{(password || value) && (
				<p role='status' className={matches ? 'text-green-700 text-sm' : 'text-red text-sm'}>
					{matches ? 'Passwords match.' : 'Passwords do not match.'}
				</p>
			)}
		</div>
	);
}
