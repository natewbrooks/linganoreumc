export function displayTime(value) {
	if (!value) return '';
	const [hours, minutes] = value.split(':').map(Number);
	return `${hours % 12 || 12}${minutes ? `:${String(minutes).padStart(2, '0')}` : ''} ${hours < 12 ? 'AM' : 'PM'}`;
}
export function parseTime(value) {
	if (!value.trim()) return '';
	const match = value.trim().match(/^(1[0-2]|0?[1-9])(?::([0-5][0-9]))?\s*(am|pm)$/i);
	if (!match) return null;
	const hours = (Number(match[1]) % 12) + (match[3].toLowerCase() === 'pm' ? 12 : 0);
	return `${String(hours).padStart(2, '0')}:${match[2] || '00'}`;
}
