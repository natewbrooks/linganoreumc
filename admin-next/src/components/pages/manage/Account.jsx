'use client';
import { useDialog } from '@/contexts/DialogContext';
import { useAuth } from '@/contexts/AuthContext';
import { useState } from 'react';
import ConfirmPassword from '@/components/ui/ConfirmPassword';
import NotFound from '../misc/NotFound';

function Account() {
	const { confirmAction } = useDialog();
	const { user, updateOwnPassword, updateOwnUsername } = useAuth();

	const [username, setUsername] = useState(user?.username || '');
	const [currentPassword, setCurrentPassword] = useState('');
	const [newPassword, setNewPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [feedback, setFeedback] = useState('');

	if (!user) return <NotFound />;

	return (
		<div className='flex justify-center items-center w-full font-dm'>
			<div className='flex flex-col space-y-4 w-[280px]'>
				<div className='flex flex-col space-y-2'>
					<h1 className='text-2xl'>My Account</h1>

					<div>
						<p className='font-medium'>Username:</p>
						<div className='bg-tp w-full skew-x-[30deg] mt-1'>
							<input
								type='text'
								value={username}
								onChange={(e) => setUsername(e.target.value)}
								className='py-1 w-full -skew-x-[30deg] px-4 outline-none'
							/>
						</div>
					</div>
				</div>

				<div className='flex flex-col w-full space-y-2'>
					<label htmlFor='current-password' className='font-medium'>
						Current password:
					</label>
					<div className='bg-tp w-full skew-x-[30deg]'>
						<input
							id='current-password'
							type='password'
							autoComplete='current-password'
							placeholder='Current password'
							value={currentPassword}
							onChange={(e) => setCurrentPassword(e.target.value)}
							className='py-1 w-full -skew-x-[30deg] px-4 outline-none'
						/>
					</div>
				</div>

				<div className='flex flex-col w-full space-y-2'>
					<label htmlFor='new-password' className='font-medium'>
						New password:
					</label>
					<div className='bg-tp w-full skew-x-[30deg]'>
						<input
							id='new-password'
							type='password'
							autoComplete='new-password'
							placeholder='New password'
							value={newPassword}
							onChange={(e) => setNewPassword(e.target.value)}
							className='py-1 w-full -skew-x-[30deg] px-4 outline-none'
						/>
					</div>
					<ConfirmPassword
						password={newPassword}
						value={confirmPassword}
						onChange={setConfirmPassword}
					/>
				</div>

				{feedback && <div className='text-sm text-red'>{feedback}</div>}

				<div className='flex w-full justify-end'>
					<button
						disabled={
							Boolean(currentPassword || newPassword || confirmPassword) &&
							(!currentPassword || !newPassword || newPassword !== confirmPassword)
						}
						onClick={async () => {
							const usernameChanged = username.trim() !== user.username;
							const passwordChanged = Boolean(currentPassword || newPassword || confirmPassword);
							if (
								passwordChanged &&
								(!currentPassword || !newPassword || newPassword !== confirmPassword)
							) {
								setFeedback('Enter your current password and matching new passwords.');
								return;
							}

							if (!usernameChanged && !passwordChanged) {
								setFeedback('No changes to submit.');
								return;
							}

							const confirm = await confirmAction('Apply changes to your account?');
							if (!confirm) return;

							let resultMessages = [];

							if (usernameChanged) {
								const res = await updateOwnUsername(username);
								if (!res.success) return setFeedback(`Username: ${res.error}`);
								resultMessages.push('Username updated');
							}

							if (passwordChanged) {
								const res = await updateOwnPassword(currentPassword, newPassword);
								if (!res.success) return setFeedback(`Password: ${res.error}`);
								resultMessages.push('Password updated');
								setCurrentPassword('');
								setNewPassword('');
								setConfirmPassword('');
							}

							setFeedback(resultMessages.join('. ') + '.');
						}}
						className='px-3 py-1 bg-red text-white -skew-x-[30deg] clickable   '>
						<div className='skew-x-[30deg]'>Confirm Changes</div>
					</button>
				</div>
			</div>
		</div>
	);
}

export default Account;
