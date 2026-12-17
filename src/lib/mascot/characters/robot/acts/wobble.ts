// When someone clicks or taps Sionna: a giggling wobble.
import { defineAct } from '#lib/mascot/define-act.ts';

export default defineAct({
	id: 'wobble',
	title: 'Wobble',
	author: 'The mentors',
	kind: 'click',
	weight: 1,
	bubble: 'Ha ha!',
	bubbleMs: 900,
	steps: [
		{
			part: 'robot',
			keyframes: [{ transform: 'rotate(-7deg)' }, { transform: 'rotate(7deg)' }],
			duration: 120,
			iterations: 8,
			alternate: true
		},
		{
			part: 'arm-front',
			keyframes: [{ transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }],
			duration: 100,
			iterations: 10,
			alternate: true
		},
		{
			part: 'mouth',
			keyframes: [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0.6)' }],
			duration: 120,
			iterations: 8,
			alternate: true
		}
	]
});
