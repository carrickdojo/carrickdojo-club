// When Sionna may appear. The rules are here so they are easy to find and to change.
export const TIMING = {
	// The home page, when it loads: she comes this soon (milliseconds, min and max)
	homeMin: 300,
	homeMax: 1000,
	// The first visit of the day: wait this long after the page loads (milliseconds, min and max)
	firstMin: 8000,
	firstMax: 15000,
	// After that, on a long visit: wait this long between appearances
	laterMin: 4 * 60_000,
	laterMax: 7 * 60_000,
	// If now is a bad moment (someone is typing), try again after this
	retry: 10_000
} as const;

// Pages where Sionna never appears: forms where a person needs to concentrate, and the account
// pages. Matched against the page's route name, such as '/(public)/signin'.
const QUIET = ['signin', 'forgot-password', 'reset-password', '/account', '/review'];

export const quietRoute = (routeId: string | null): boolean =>
	QUIET.some((word) => (routeId ?? '').includes(word));

export const prefersLessMotion = (): boolean =>
	window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// True if a person is typing in a form field right now
export function typing(): boolean {
	const element = document.activeElement;
	return (
		element instanceof HTMLInputElement ||
		element instanceof HTMLTextAreaElement ||
		element instanceof HTMLSelectElement ||
		(element instanceof HTMLElement && element.isContentEditable)
	);
}

export const between = (min: number, max: number): number => min + Math.random() * (max - min);
