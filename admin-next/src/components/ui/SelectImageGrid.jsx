import React, { useState } from 'react';
import SelectImageDropdown from '../ui/SelectImageDropdown';
import { FaPlus } from 'react-icons/fa6';

export default function SelectImageGrid({
	label = 'Image',
	images = [],
	onChangeImages,
	availableUploads = [],
	setAvailableUploads,
	uploadEndpoint,
	customUploadFunction,
	folderFilter = `${process.env.NEXT_PUBLIC_API_BASE_URL}/media/images/`,
	toggleableActive = false,
	showDeleteButton = true,
	onToggleActive,
	onAddImage,
	onRemoveImage,
	busy = false,
}) {
	const [adding, setAdding] = useState(false);
	const [uploading, setUploading] = useState(false);
	const [uploadError, setUploadError] = useState('');

	const handleFileSelect = async (imageFile) => {
		if (!imageFile || uploading) return;
		setUploadError('');
		setUploading(true);

		try {
			let uploadedPath = null;

			if (customUploadFunction) {
				uploadedPath = await customUploadFunction(imageFile);
			} else if (uploadEndpoint) {
				const formData = new FormData();
				formData.append('image', imageFile);
				const res = await fetch(uploadEndpoint, {
					method: 'POST',
					credentials: 'include',
					body: formData,
				});
				const data = await res.json();
				if (res.ok && data?.filePath) uploadedPath = data.filePath;
			}

			if (uploadedPath) {
				setAvailableUploads((prev) => {
					return [
						{ filePath: uploadedPath },
						...prev.filter(
							(item) => (typeof item === 'string' ? item : item.filePath) !== uploadedPath,
						),
					];
				});

				return uploadedPath;
			} else {
				throw new Error('Image upload failed. Please try again.');
			}
		} catch (error) {
			console.error(`Error uploading ${label.toLowerCase()}:`, error);
			setUploadError(error.message);
		} finally {
			setUploading(false);
		}
	};

	const removeImage = (index) => {
		// Only protect removal if toggleableActive is true (i.e., headers)
		if (toggleableActive && images.length <= 1) return;
		const updated = images.filter((_, i) => i !== index);
		onChangeImages(updated);
	};

	const setActiveForIndex = (index) => {
		if (onToggleActive) {
			onToggleActive(index);
		} else {
			const updated = images.map((img, i) => ({
				...img,
				active: i === index,
			}));
			onChangeImages(updated);
		}
	};

	const handleDeleteImage = async (filename) => {
		try {
			const response = await fetch(
				`${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/media/images/${filename}`,
				{
					method: 'DELETE',
					credentials: 'include',
				},
			);
			if (!response.ok) throw new Error('Failed to delete image');

			const cleanName = filename.split('/').pop();

			setAvailableUploads((prev) =>
				prev.filter((item) => {
					const path = typeof item === 'string' ? item : item.filePath;
					return path.split('/').pop() !== cleanName;
				}),
			);

			const updated = images.filter((img) => img?.url?.split('/').pop() !== cleanName);
			onChangeImages(updated);
		} catch (error) {
			setUploadError(error.message || 'Could not delete image.');
		}
	};

	return (
		<div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 w-full'>
			{images.map((image, index) => (
				<div key={index} className='flex items-center w-full'>
					<SelectImageDropdown
						label={label}
						availableUploads={availableUploads}
						images={images}
						toggleableActive={toggleableActive}
						initialSelectedImage={
							image.url?.split('/').pop()
								? `${process.env.NEXT_PUBLIC_API_BASE_URL}/media/images/${image.url
										.split('/')
										.pop()}`
								: ''
						}
						onSelectedImageChange={(selectedUrl) => {
							const updated = [...images];
							updated[index] = { ...updated[index], url: selectedUrl };
							onChangeImages(updated);
						}}
						onRemoveImage={() => (onRemoveImage ? onRemoveImage(index) : removeImage(index))}
						onFileSelect={handleFileSelect}
						handleDeleteImage={handleDeleteImage}
						active={!!image.active}
						disableRemove={
							busy ||
							(!onRemoveImage && ((toggleableActive && images.length === 1) || !showDeleteButton))
						}
						onSelectActive={toggleableActive ? () => setActiveForIndex(index) : undefined}
						folderFilter={folderFilter}
						uploadError={uploadError}
					/>
				</div>
			))}

			{uploading && (
				<p role='status' className='col-span-full'>
					Uploading image…
				</p>
			)}
			{uploadError && !adding && (
				<p role='alert' className='col-span-full text-red'>
					{uploadError}
				</p>
			)}
			{adding && (
				<SelectImageDropdown
					pickerOnly
					label={label}
					availableUploads={availableUploads}
					folderFilter={folderFilter}
					onClose={() => setAdding(false)}
					uploadError={uploadError}
					onFileSelect={handleFileSelect}
					handleDeleteImage={handleDeleteImage}
					onSelectedImageChange={(url) => {
						if (!images.some((image) => image.url?.split('/').pop() === url.split('/').pop()))
							onChangeImages([...images, { url, active: toggleableActive && images.length === 0 }]);
					}}
				/>
			)}

			<button
				type='button'
				className='w-full h-full min-h-[100px] clickable flex items-center justify-center border-2 border-dashed border-darkred transition-all'
				disabled={busy || uploading}
				onClick={() => (onAddImage ? onAddImage() : setAdding(true))}>
				<div className='font-dm text-sm flex flex-row space-x-2 items-center justify-center w-full'>
					<span>{`Add ${label}...`}</span>
				</div>
			</button>
		</div>
	);
}
