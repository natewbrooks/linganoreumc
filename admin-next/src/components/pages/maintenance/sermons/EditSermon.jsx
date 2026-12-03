'use client';
import LoadError from '@/components/ui/LoadError';
import React, { useEffect, useState } from 'react';
import SermonForm from '@/components/sermons/SermonForm';

function EditSermon({ id }) {
	const [editData, setEditData] = useState(null);
	const [error, setError] = useState(null);

	useEffect(() => {
		fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/sermons/${id}`)
			.then((res) => {
				if (!res.ok) throw new Error('Failed to fetch sermon');
				return res.json();
			})
			.then((data) => {
				setEditData({
					id: data.id,
					title: data.title,
					description: data.description,
					body: data.body,
					videoURL: data.videoURL,
					publishDate: data.publishDate,
					lastEditDate: data.lastEditDate,
					isArchived: data.isArchived,
				});
			})
			.catch((err) => {
				console.error('Error fetching sermon:', err);
				setError(err.message);
			});
	}, [id]);

	if (error) return <LoadError label='this sermon' />;
	if (!editData)
		return (
			<div className={`italic text-center text-sm font-dm text-darkred`}>
				Loading sermon details...
			</div>
		);

	return (
		<div className='flex flex-col w-full min-h-[800px]'>
			<SermonForm key={editData.id} mode='edit' initialData={editData} />
		</div>
	);
}

export default EditSermon;
