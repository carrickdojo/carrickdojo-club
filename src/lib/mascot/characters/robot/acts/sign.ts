// Sionna holds up a sign. It only appears at the weekend and on Mondays, as a reminder that the
// club meets on Tuesdays. It does not know about holiday breaks (see src/content/sessions.md), so
// keep the words general.
import { defineAct } from '#lib/mascot/define-act.ts';

export default defineAct({
	id: 'sign',
	title: 'Sign',
	author: 'The mentors',
	kind: 'act',
	weight: 4,
	days: ['sat', 'sun', 'mon'],
	duration: 3600,
	props: [{ id: 'board', kind: 'sign', text: 'See you Tuesday!', x: 446, y: -22 }],
	steps: [
		// The arm lifts the sign up and holds it
		{
			part: 'arm-front',
			keyframes: [
				{ transform: 'rotate(0deg)' },
				{ transform: 'rotate(-60deg)' },
				{ transform: 'rotate(-60deg)' },
				{ transform: 'rotate(0deg)' }
			],
			duration: 3300,
			at: 100
		},
		{
			part: 'board',
			keyframes: [
				{ opacity: 0, transform: 'translateY(40px) scale(0.6)' },
				{ opacity: 1, transform: 'translateY(0px) scale(1)' }
			],
			duration: 400,
			at: 300,
			easing: 'ease-out'
		},
		// A gentle sway while it is held
		{
			part: 'board',
			keyframes: [{ transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }],
			duration: 700,
			at: 800,
			iterations: 3,
			alternate: true
		},
		{
			part: 'board',
			keyframes: [{ opacity: 1 }, { opacity: 0 }],
			duration: 300,
			at: 3100
		},
		{
			part: 'head',
			keyframes: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(4deg)' }],
			duration: 600,
			iterations: 5,
			alternate: true
		}
	]
});
