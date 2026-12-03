import React, { useState } from 'react';
import SelectImageDropdown from './SelectImageDropdown';

export default function SelectImageSingle({
	label = 'Image',
	image = { url: '', active: false },
	onChangeImage,
	availableUploads = [],
	setAvailableUploads,
	uploadEndpoint,
	customUploadFunction,
	folderFilter = `${process.env.NEXT_PUBLIC_API_BASE_URL}/media/images`,
}) {
	const [uploadError, setUploadError] = useState('');
	const [uploading, setUploading] = useState(false);
	const handleFileSelect = async (imageFile) => {
		if (!imageFile || uploading) return;
		setUploading(true);
		setUploadError('');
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
			}
			throw new Error('Image upload failed. Please try again.');
		} catch (err) {
			console.error(`Error uploading ${label.toLowerCase()}:`, err);
			setUploadError(err.message);
		} finally {
			setUploading(false);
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
			setAvailableUploads((prev) =>
				prev.filter((item) => {
					const path = typeof item === 'string' ? item : item.filePath;
					return path.split('/').pop() !== filename;
				}),
			);
			if (image.url?.split('/').pop() === filename) onChangeImage({ url: '', active: false });
		} catch (error) {
			console.error('Error deleting image:', error);
			setUploadError(error.message || 'Could not delete image.');
		}
	};

	return (
		<div className='w-full'>
			<SelectImageDropdown
				label={label}
				availableUploads={availableUploads}
				images={[image]}
				initialSelectedImage={
					image.url?.split('/').pop()
						? `${process.env.NEXT_PUBLIC_API_BASE_URL}/media/images/${image.url.split('/').pop()}`
						: ''
				}
				onSelectedImageChange={(selectedUrl) => onChangeImage({ ...image, url: selectedUrl })}
				onRemoveImage={() => onChangeImage({ url: '', active: false })}
				onFileSelect={handleFileSelect}
				handleDeleteImage={handleDeleteImage}
				folderFilter={folderFilter}
				uploadError={uploadError}
			/>
		</div>
	);
}
