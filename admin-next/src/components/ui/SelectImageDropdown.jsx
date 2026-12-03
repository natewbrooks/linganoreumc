import React, { useState, useRef, useEffect } from 'react';
import { FaCheck, FaMinus, FaSearch, FaTrash } from 'react-icons/fa';
import ImageWithDimensions from './ImageWithDimensions';
import Modal from './Modal';
import { useDialog } from '@/contexts/DialogContext';

export default function SelectImageDropdown({
	label,
	availableUploads,
	initialSelectedImage = '',
	onSelectedImageChange,
	onRemoveImage,
	onFileSelect,
	handleDeleteImage,
	active,
	disableRemove,
	onSelectActive,
	folderFilter,
	toggleableActive = false,
	uploadError,
	pickerOnly = false,
	onClose,
}) {
	const [enabled, setEnabled] = useState(pickerOnly);
	const [selectedImage, setSelectedImage] = useState(initialSelectedImage);
	const [searchTerm, setSearchTerm] = useState('');
	const [imageLoadFailed, setImageLoadFailed] = useState(false);
	const fileInputRef = useRef(null);
	const { confirmAction } = useDialog();
	useEffect(() => {
		setSelectedImage(initialSelectedImage);
	}, [initialSelectedImage]);
	const close = () => {
		setEnabled(false);
		onClose?.();
	};
	const filteredUploads = (Array.isArray(availableUploads) ? availableUploads : []).filter(
		(item) => {
			const path = typeof item === 'string' ? item : item.filePath;
			return (
				path &&
				(!folderFilter || path.startsWith(folderFilter)) &&
				path.split('/').pop().toLowerCase().includes(searchTerm.toLowerCase())
			);
		},
	);
	return (
		<>
			{!pickerOnly && (
				<div className='relative flex flex-col w-full items-center text-center'>
					<button
						type='button'
						aria-label={`Choose ${label || 'image'}`}
						className='font-dm relative border-l-4 border-red bg-tp clickable h-[100px] w-full flex items-center justify-center'
						onClick={() => setEnabled(true)}>
						{selectedImage ? (
							<ImageWithDimensions
								src={selectedImage}
								alt='Selected'
								imgClassName='w-full h-full object-cover'
								onError={() => setImageLoadFailed(true)}
								onLoad={() => setImageLoadFailed(false)}
							/>
						) : (
							<span className='text-black/50'>Select image...</span>
						)}
					</button>
					<div className='flex absolute top-0 right-0 gap-1 outline-4 bg-bkg outline-bkg'>
						{toggleableActive &&
							selectedImage &&
							(active ? (
								<span
									aria-label='Selected thumbnail'
									className='bg-green-700 size-8 flex items-center justify-center text-bkg'>
									<FaCheck size={16} aria-hidden='true' />
								</span>
							) : (
								<button
									type='button'
									aria-label='Use as thumbnail'
									onClick={onSelectActive}
									className='bg-gray-500 size-8 flex items-center justify-center text-bkg clickable'>
									<FaMinus size={16} aria-hidden='true' />
								</button>
							))}
						{(!selectedImage || imageLoadFailed || !disableRemove) && (
							<button
								type='button'
								aria-label='Remove image'
								onClick={onRemoveImage}
								className='bg-red text-bkg size-8 flex items-center justify-center clickable'>
								<FaTrash size={16} aria-hidden='true' />
							</button>
						)}
					</div>
				</div>
			)}
			<input
				type='file'
				accept='image/*'
				ref={fileInputRef}
				className='hidden'
				onChange={async (event) => {
					const file = event.target.files?.[0];
					event.target.value = '';
					if (!file) return;
					const path = await onFileSelect?.(file);
					if (path) {
						const url = `${process.env.NEXT_PUBLIC_API_BASE_URL}/media/images/${path.split('/').pop()}`;
						setSelectedImage(url);
						onSelectedImageChange?.(url);
						close();
					}
				}}
			/>
			{enabled && (
				<Modal title={label || 'Choose image'} onClose={close} wide>
					<div className='flex justify-between items-center gap-3'>
						<button
							type='button'
							className='text-red underline'
							onClick={() => fileInputRef.current?.click()}>
							Upload image
						</button>
						<button type='button' className='text-darkred underline' onClick={close}>
							Close
						</button>
					</div>
					<label className='flex items-center gap-2 bg-tp px-3 py-2'>
						<span className='sr-only'>Search images</span>
						<input
							value={searchTerm}
							onChange={(event) => setSearchTerm(event.target.value)}
							className='min-w-0 w-full outline-none'
							placeholder='Search images…'
						/>
						<FaSearch aria-hidden='true' />
					</label>
					{uploadError && (
						<p role='alert' className='text-red'>
							{uploadError}
						</p>
					)}
					<div className='grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[60vh] overflow-y-auto overscroll-contain'>
						{filteredUploads.map((item) => {
							const path = typeof item === 'string' ? item : item.filePath;
							const filename = path.split('/').pop();
							const url = `${process.env.NEXT_PUBLIC_API_BASE_URL}/media/images/${filename}`;
							return (
								<div key={path} className='relative border-2 border-red'>
									<button
										type='button'
										aria-label={`Select ${filename}`}
										className='block w-full'
										onClick={() => {
											setSelectedImage(url);
											onSelectedImageChange?.(url);
											close();
										}}>
										<img src={url} alt={filename} className='object-cover aspect-[4/3] w-full' />
									</button>
									{handleDeleteImage && (
										<button
											type='button'
											aria-label={`Delete ${filename}`}
											className='absolute top-0 right-0 bg-red text-bkg p-1 cursor-pointer transition-colors duration-150 hover:bg-darkred hover:text-accent focus-visible:bg-darkred focus-visible:text-accent focus-visible:outline-2 focus-visible:outline-accent'
											onClick={async () => {
												if (await confirmAction(`Permanently delete image "${filename}"?`))
													await handleDeleteImage(filename);
											}}>
											<FaTrash size={14} aria-hidden='true' />
										</button>
									)}
								</div>
							);
						})}
					</div>
					{!filteredUploads.length && <p className='text-darkred'>No images found.</p>}
				</Modal>
			)}
		</>
	);
}
