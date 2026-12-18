// Handing a project in: for an achievement, a belt, or to present to the room. The server and the
// browser both use this, so it holds no secrets.
import { ACHIEVEMENTS } from '#lib/achievements.ts';

export type SubmissionTarget = 'achievement' | 'belt' | 'presentation';
export type SubmissionStatus = 'pending' | 'approved' | 'changes' | 'presented' | 'withdrawn';

export const TARGETS: { id: SubmissionTarget; label: string; help: string }[] = [
	{
		id: 'achievement',
		label: 'An achievement',
		help: 'A mentor looks at your project and may give you the achievement.'
	},
	{
		id: 'belt',
		label: 'A belt',
		help: 'A mentor looks at your project as part of giving you a belt.'
	},
	{
		id: 'presentation',
		label: 'Presenting it',
		help: 'A mentor tests it and shows it on the big screen at the end of a session.'
	}
];

export const NOTE_MAX = 200;
// The most a member can have waiting at once
export const MAX_PENDING = 10;

export const isTarget = (value: unknown): value is SubmissionTarget =>
	TARGETS.some((item) => item.id === value);

// The achievements a member can hand a project in for: the ones a mentor gives. The others are
// given by the site on its own (they have an `auto` trigger).
export const SUBMIT_ACHIEVEMENTS = ACHIEVEMENTS.filter((item) => !item.auto);

// The words for a submission, such as "Waiting for a mentor" or "Approved"
export function statusLabel(status: SubmissionStatus, target: SubmissionTarget): string {
	if (status === 'pending')
		return target === 'presentation' ? 'Waiting to present' : 'Waiting for a mentor';
	if (status === 'approved') return 'Approved';
	if (status === 'presented') return 'Presented';
	if (status === 'changes') return 'Sent back to you';
	return 'Withdrawn';
}
