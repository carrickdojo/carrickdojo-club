// Small helpers shared by the server code: checking data, and working with Irish time.

// True if the value is a plain object such as { a: 1 }, and not null, a list or a string.
// Content files and API replies can hold anything, so we check before reading a setting from them.
// The `value is Record<...>` part tells TypeScript the value is safe to read after this check.
export function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// The text in one box of a submitted form, or '' if it is missing. A form box can also hold an
// uploaded file, so we check that it is text before using it.
export function formText(data: FormData, key: string): string {
	const value = data.get(key);
	return typeof value === 'string' ? value : '';
}

/**
 * '2026-11-24 19:00' in Irish time becomes an exact moment, allowing for summer time.
 */
export function dublinTime(local: string): Date {
	// Read the time as if it were UTC first, then work out how far Ireland is from UTC on that date
	// (0 in winter, +1 hour in summer) and shift by that amount.
	const asUtc = new Date(`${local.replace(' ', 'T')}:00Z`);
	const offset = new Intl.DateTimeFormat('en-GB', {
		timeZone: 'Europe/Dublin',
		timeZoneName: 'longOffset'
	})
		.formatToParts(asUtc)
		.find((part) => part.type === 'timeZoneName')?.value; // 'GMT' or 'GMT+01:00'

	// Turn 'GMT+01:00' into a number of minutes. The regular expression picks out the sign (+ or -),
	// the hours and the minutes. Plain 'GMT' has no match, which means no shift.
	const match = offset?.match(/([+-])(\d{2}):(\d{2})/);
	const minutes = match
		? (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3]))
		: 0;

	return new Date(asUtc.getTime() - minutes * 60_000);
}

/**
 * Today's date in Ireland, e.g. '2026-11-24'.
 */
export function todayInDublin(): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Dublin' }).format(new Date());
}
