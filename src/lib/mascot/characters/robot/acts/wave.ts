// Sionna waves hello, blinks, and tilts its head.
import { defineAct } from '#lib/mascot/define-act.ts';

export default defineAct({
	id: 'wave',
	title: 'Wave',
	author: 'The mentors',
	kind: 'act',
	weight: 3,
	// Stay at least this long, so there is time to read the bubble
	duration: 2600,
	// "Dia duit" is Irish for hello (said "DEE-ah gwit")
	bubble: 'Dia duit, ninja!',
	steps: [
		// The arm goes up and waves three times, then comes down
		{
			part: 'arm-front',
			keyframes: [
				{ transform: 'rotate(0deg)' },
				{ transform: 'rotate(-55deg)' },
				{ transform: 'rotate(-30deg)' },
				{ transform: 'rotate(-55deg)' },
				{ transform: 'rotate(-30deg)' },
				{ transform: 'rotate(-55deg)' },
				{ transform: 'rotate(0deg)' }
			],
			duration: 2000
		},
		{
			part: 'head',
			keyframes: [
				{ transform: 'rotate(0deg)' },
				{ transform: 'rotate(5deg)' },
				{ transform: 'rotate(0deg)' }
			],
			duration: 2000
		},
		// Blinking: the eyes squash flat and spring back
		...['eye-left', 'eye-right'].flatMap((part) =>
			[400, 1500].map((at) => ({
				part,
				keyframes: [
					{ transform: 'scaleY(1)' },
					{ transform: 'scaleY(0.1)' },
					{ transform: 'scaleY(1)' }
				],
				duration: 220,
				at
			}))
		),
		{
			part: 'antenna',
			keyframes: [{ transform: 'rotate(-12deg)' }, { transform: 'rotate(12deg)' }],
			duration: 260,
			iterations: 8,
			alternate: true
		}
	]
});
