'use client';
import { useEffect, useRef, useState } from 'react';

export default function useFormHistory(value, restore, ready) {
	const serialized = JSON.stringify(value);
	const current = useRef(null);
	const [history, setHistory] = useState({ baseline: null, past: [], future: [] });
	useEffect(() => {
		if (!ready || serialized === current.current) return;
		// shortcut: retain the latest 50 edits; expand if longer editing sessions need deeper undo.
		const previous = current.current;
		current.current = serialized;
		setHistory((state) =>
			previous === null
				? { baseline: serialized, past: [], future: [] }
				: { ...state, past: [...state.past, previous].slice(-50), future: [] },
		);
	}, [serialized, ready]);
	const undo = () => {
		if (!history.past.length) return;
		const target = history.past.at(-1);
		setHistory({
			...history,
			past: history.past.slice(0, -1),
			future: [current.current, ...history.future],
		});
		current.current = target;
		restore(JSON.parse(target));
	};
	const redo = () => {
		if (!history.future.length) return;
		const target = history.future[0];
		setHistory({
			...history,
			past: [...history.past, current.current],
			future: history.future.slice(1),
		});
		current.current = target;
		restore(JSON.parse(target));
	};
	const markSaved = (savedValue) => {
		const baseline = JSON.stringify(savedValue);
		current.current = baseline;
		setHistory({ baseline, past: [], future: [] });
	};
	return {
		markSaved,
		dirty: history.baseline !== null && serialized !== history.baseline,
		canUndo: history.past.length > 0,
		canRedo: history.future.length > 0,
		undo,
		redo,
	};
}
