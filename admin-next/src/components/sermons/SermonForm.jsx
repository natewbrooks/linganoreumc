'use client';
import { localDate } from '@/helper/localDate.mjs';
import { FaRegCalendarAlt } from 'react-icons/fa';
import useFormHistory from '@/hooks/useFormHistory';
import EditToolbar from '@/components/ui/EditToolbar';
import { useDialog } from '@/contexts/DialogContext';
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import TextInput from '../ui/TextInput';
import BodyTextInput from '../ui/BodyTextInput';
import { useSermons } from '@/contexts/SermonsContext';
import RichTextEditor from '../ui/RichTextEditor';

function SermonForm({ mode = 'create', initialData = null }) {
	const { showAlert } = useDialog();
	const router = useRouter();
	const { createSermon, updateSermon, scrapeSermonDataFromURL } = useSermons();

	const [videoURL, setVideoURL] = useState('');
	const [title, setTitle] = useState('');
	const [description, setDescription] = useState('');
	const [body, setBody] = useState('');
	const [lastEditDate, setLastEditDate] = useState('');
	const [publishDate, setPublishDate] = useState(() => localDate());
	const publishDateInput = useRef(null);
	const [isArchived, setIsArchived] = useState(false);
	const [sermonID, setSermonID] = useState(null);

	const [saving, setSaving] = useState(false);
	const history = useFormHistory(
		{ title, description, body, videoURL, publishDate, isArchived },
		(snapshot) => {
			setTitle(snapshot.title);
			setDescription(snapshot.description);
			setBody(snapshot.body);
			setVideoURL(snapshot.videoURL);
			setPublishDate(snapshot.publishDate);
			setIsArchived(snapshot.isArchived);
		},
		mode === 'edit' && Boolean(sermonID),
	);

	useEffect(() => {
		if (mode === 'edit' && initialData) {
			setTitle(initialData.title || '');
			setDescription(initialData.description || '');
			setBody(initialData.body || '');
			setVideoURL(initialData.videoURL || '');
			setPublishDate(initialData.publishDate?.slice(0, 10) || localDate());
			setLastEditDate(initialData.lastEditDate || '');
			setIsArchived(initialData.isArchived || false);
			setSermonID(initialData.id || null);
		}
	}, [mode, initialData]);

	const handleScrape = async () => {
		if (!videoURL) {
			await showAlert('Please enter a YouTube URL');
			return;
		}

		try {
			const data = await scrapeSermonDataFromURL(videoURL);

			setTitle(data.title || '');
			setDescription(data.description || '');
			setBody(data.body || '');
			if (data.publishDate) {
				const formattedDate = new Date(data.publishDate).toISOString().split('T')[0];
				setPublishDate(formattedDate);
			}
		} catch (err) {
			console.error(err);
			await showAlert('Failed to scrape video metadata.');
		}
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (saving) return;

		if (!title || !description || !body) {
			await showAlert('Please fill in the title, description, and transcript.');
			return;
		}

		const sermonData = {
			title,
			description,
			body,
			videoURL: videoURL || null,
			publishDate,
			lastEditDate,
			isArchived,
		};

		setSaving(true);
		try {
			if (mode === 'edit' && sermonID) {
				await updateSermon(sermonID, sermonData);
			} else {
				const result = await createSermon(sermonData);
				setSermonID(result.sermonID || null);
			}

			history.markSaved({ title, description, body, videoURL, publishDate, isArchived });
			await showAlert('Sermon saved successfully');
			if (mode === 'create') router.push('/sermons');
		} catch (err) {
			console.error(err);
			await showAlert('Failed to save sermon');
		} finally {
			setSaving(false);
		}
	};

	const handleReset = () => {
		setTitle('');
		setDescription('');
		setBody('');
		setPublishDate(localDate());
		setVideoURL('');
		setIsArchived(false);
	};

	return (
		<form onSubmit={handleSubmit} className='flex flex-col space-y-4 font-dm px-4 h-full pb-12'>
			<fieldset disabled={saving} className='contents'>
				{mode === 'edit' && <EditToolbar kind='Sermon' history={history} saving={saving} />}
				{/* Scrape Section */}
				<div className={`mb-10`}>
					<div className='font-dm mb-1'>YouTube URL</div>
					<div className='flex space-x-1'>
						<div className={`flex space-x-1 items-center w-full bg-bkg-tp skew-r`}>
							<input
								value={videoURL}
								onChange={(e) => setVideoURL(e.target.value)}
								className={`font-dm px-4 h-[32px] outline-0 text-black text-md w-full skew-l`}
								placeholder='YouTube Video URL'
							/>
						</div>
						{/* {videoURL && (
						<button
							type='button'
							onClick={handleScrape}
							className='bg-darkred skew-l clickable-r-skew    text-white px-3'>
							<div className={`skew-l`}>Scrape</div>
						</button>
					)} */}
					</div>
					{/* <div className={`font-dm pl-4 text-sm text-darkred`}>
					Scrape information from a YouTube video, or manually input sermon information.
				</div> */}
				</div>

				<>
					<TextInput
						title='Title'
						toggleHeader={true}
						value={title}
						onChange={(e) => setTitle(e.target.value)}
					/>
					<BodyTextInput
						title='Description'
						minHeight={100}
						value={description}
						onChange={(e) => setDescription(e.target.value)}
					/>
					{/* <BodyTextInput
					title='Transcript'
					minHeight={300}
					value={body}
					onChange={(e) => setBody(e.target.value)}
				/> */}
					<RichTextEditor title={'Transcript'} value={body} onChange={setBody} />

					<div className='space-y-2'>
						<label htmlFor='publish-date' className='block text-sm'>
							Publish Date
						</label>
						<div className='flex flex-wrap items-center gap-3'>
							<input
								id='publish-date'
								ref={publishDateInput}
								type='date'
								required
								value={publishDate}
								onChange={(event) => setPublishDate(event.target.value)}
								className='w-48 max-w-full bg-tp border-l-4 border-red px-2 py-2'
							/>
							<button
								type='button'
								aria-pressed={publishDate === localDate()}
								className='px-3 py-2 bg-bkg-tp'
								onClick={() => setPublishDate(localDate())}>
								Today
							</button>
							<button
								type='button'
								aria-pressed={publishDate === localDate(-1)}
								className='px-3 py-2 bg-bkg-tp'
								onClick={() => setPublishDate(localDate(-1))}>
								Yesterday
							</button>
							<button
								type='button'
								className='flex items-center gap-2 px-3 py-2 text-red'
								onClick={() => {
									const input = publishDateInput.current;
									if (input.showPicker) input.showPicker();
									else input.focus();
								}}>
								<FaRegCalendarAlt aria-hidden='true' />
								Choose date
							</button>
						</div>
					</div>

					<div className='flex justify-end space-x-4 mt-8'>
						<button type='button' onClick={handleReset} className='px-3 py-1 clickable  '>
							Reset Fields
						</button>
						<button
							type='submit'
							disabled={saving}
							className='bg-red text-bkg px-3 py-1 clickable-r-skew'>
							<div className={`skew-l`}>{mode === 'edit' ? 'Update Sermon' : 'Save Sermon'}</div>
						</button>
					</div>
				</>
			</fieldset>
		</form>
	);
}

export default SermonForm;
