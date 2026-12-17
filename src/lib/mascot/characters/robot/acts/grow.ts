// A rare surprise: Sionna grows enormous, wobbles, and shrinks back. It is picked very seldom.
import { defineAct } from '#lib/mascot/define-act.ts';

export default defineAct({
	id: 'grow',
	title: 'Super size',
	author: 'The mentors',
	kind: 'act',
	// Much lower than the others, so people see it once in a long while
	weight: 0.15,
	duration: 3200,
	steps: [
		{
			part: 'robot',
			keyframes: [
				{ transform: 'scale(1)' },
				{ transform: 'scale(2.3)' },
				{ transform: 'scale(2.3)' },
				{ transform: 'scale(2.1) rotate(-3deg)' },
				{ transform: 'scale(2.3) rotate(3deg)' },
				{ transform: 'scale(2.3)' },
				{ transform: 'scale(1)' }
			],
			duration: 3000,
			easing: 'ease-in-out'
		},
		{
			part: 'arm-front',
			keyframes: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-25deg)' }],
			duration: 400,
			at: 800,
			iterations: 4,
			alternate: true
		},
		{
			part: 'antenna',
			keyframes: [{ transform: 'rotate(-12deg)' }, { transform: 'rotate(12deg)' }],
			duration: 200,
			iterations: 14,
			alternate: true
		}
	]
});
