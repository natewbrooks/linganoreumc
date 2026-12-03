import React, { useEffect, useState, useRef } from 'react';
import { useEvents } from '../../contexts/EventsContext';
import { useDialog } from '@/contexts/DialogContext';
import SelectImageGrid from '../ui/SelectImageGrid';

export default function SelectEventImages({
	eventID,
	eventImages = [],
	onChangeEventImages = () => {},
}) {
	const { uploadEventImage, deleteEventImage } = useEvents();
	const [availableUploads, setAvailableUploads] = useState([]);
	const [localImages, setLocalImages] = useState([]);
	const fileInput = useRef(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const { confirmAction } = useDialog();

	useEffect(() => {
		setLocalImages(eventImages);
		setAvailableUploads(eventImages.map((img) => ({ filePath: img.url })));
	}, [eventID]);

	const handleEventImagesChange = (updatedImages) => {
		setLocalImages(updatedImages);
		onChangeEventImages(updatedImages);
	};

	const handleToggleActive = async (index) => {
		const updated = localImages.map((img, i) => ({
			...img,
			active: i === index,
		}));
		handleEventImagesChange(updated);
	};

	const uploadHandler = async (file) => {
		const uploadedPath = await uploadEventImage(file, eventID);
		if (uploadedPath) {
			setAvailableUploads((prev) => [{ filePath: uploadedPath }, ...prev]);
			return uploadedPath;
		}
		return null;
	};

	const addFile = async (event) => {
		const file = event.target.files?.[0];
		event.target.value = '';
		if (!file || busy) return;
		setBusy(true);
		setError('');
		try {
			const url = await uploadHandler(file);
			if (!url) throw new Error('Image upload failed. Please try again.');
			handleEventImagesChange([...localImages, { url, active: localImages.length === 0 }]);
		} catch (err) {
			setError(err.message || 'Image upload failed.');
		} finally {
			setBusy(false);
		}
	};
	const removeImage = async (index) => {
		if (busy) return;
		const image = localImages[index];
		if (image.url && !(await confirmAction('Permanently remove this event image?'))) return;
		setBusy(true);
		setError('');
		try {
			if (image.url && !(await deleteEventImage(image.url.split('/').pop())))
				throw new Error('Could not remove image. Please try again.');
			const remaining = localImages.filter((_, i) => i !== index);
			if (remaining.length && !remaining.some((img) => img.active))
				remaining[0] = { ...remaining[0], active: true };
			handleEventImagesChange(remaining);
			setAvailableUploads((current) => current.filter((img) => img.filePath !== image.url));
		} catch (err) {
			setError(err.message);
		} finally {
			setBusy(false);
		}
	};
	return (
		<div>
			<input
				ref={fileInput}
				type='file'
				accept='image/*'
				className='hidden'
				aria-label='Upload event image'
				onChange={addFile}
			/>
			{error && (
				<p role='alert' className='text-red'>
					{error}
				</p>
			)}
			{busy && <p role='status'>Updating images…</p>}

			<SelectImageGrid
				label='Event Images'
				description='Selected image determines the event thumbnail.'
				images={localImages}
				onChangeImages={handleEventImagesChange}
				availableUploads={availableUploads}
				setAvailableUploads={setAvailableUploads}
				folderFilter={`${process.env.NEXT_PUBLIC_API_BASE_URL}/media/images/events/${eventID}/`}
				customUploadFunction={uploadHandler}
				toggleableActive={true}
				showDeleteButton={true}
				onAddImage={() => fileInput.current?.click()}
				onRemoveImage={removeImage}
				busy={busy}
				onToggleActive={handleToggleActive}
			/>
		</div>
	);
}
