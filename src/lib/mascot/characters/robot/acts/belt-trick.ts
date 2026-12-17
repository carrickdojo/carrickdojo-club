// Sionna holds up a belt that changes colour: white, yellow, blue... all the way to black.
import { BELTS } from '#lib/belts.ts';
import { defineAct } from '#lib/mascot/define-act.ts';

// Each belt shows for this long, one after another
const EACH = 420;

export default defineAct({
	id: 'belt-trick',
	title: 'Belt trick',
	author: 'The mentors',
	kind: 'act',
	weight: 2,
	duration: BELTS.length * EACH + 800,
	// "Maith thú" is Irish for well done (said "mah hoo")
	bubble: 'Maith thú!',
	bubbleMs: 1800,
	// One belt prop for each colour, all in the same place above the raised hand
	props: BELTS.map((belt) => ({
		id: `belt-${belt.id}`,
		kind: 'belt' as const,
		belt: belt.id,
		x: 480,
		y: 150,
		size: 230
	})),
	steps: [
		{
			part: 'arm-front',
			keyframes: [
				{ transform: 'rotate(0deg)' },
				{ transform: 'rotate(-35deg)' },
				{ transform: 'rotate(-35deg)' },
				{ transform: 'rotate(0deg)' }
			],
			duration: BELTS.length * EACH + 600,
			at: 100
		},
		...BELTS.flatMap((belt, index) => [
			// Show this belt for its turn, then hide it, with a little pop as it appears
			{
				part: `belt-${belt.id}`,
				keyframes: [
					{ opacity: 1, transform: 'scale(0.6) rotate(-10deg)' },
					{ opacity: 1, transform: 'scale(1) rotate(0deg)' }
				],
				duration: 160,
				at: 400 + index * EACH
			},
			{
				part: `belt-${belt.id}`,
				keyframes: [{ opacity: 1 }, { opacity: 0 }],
				duration: 60,
				at: 400 + (index + 1) * EACH - 60
			}
		]),
		{
			part: 'head',
			keyframes: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-5deg)' }],
			duration: 500,
			iterations: 4,
			alternate: true
		}
	]
});
