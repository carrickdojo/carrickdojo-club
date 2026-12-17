// Sionna dances: the body bounces, the arms swing and the lights on the base flash in turn.
import { defineAct } from '#lib/mascot/define-act.ts';

export default defineAct({
	id: 'dance',
	title: 'Dance',
	author: 'The mentors',
	kind: 'act',
	weight: 2,
	duration: 3500,
	bubble: 'Bíp bóp!',
	bubbleMs: 1400,
	steps: [
		{
			part: 'robot',
			keyframes: [
				{ transform: 'rotate(-4deg) translateY(0px)' },
				{ transform: 'rotate(4deg) translateY(-18px)' }
			],
			duration: 350,
			iterations: 10,
			alternate: true
		},
		{
			part: 'arm-front',
			keyframes: [{ transform: 'rotate(15deg)' }, { transform: 'rotate(-45deg)' }],
			duration: 350,
			iterations: 10,
			alternate: true
		},
		{
			part: 'arm-back',
			keyframes: [{ transform: 'rotate(-8deg)' }, { transform: 'rotate(8deg)' }],
			duration: 350,
			iterations: 10,
			alternate: true
		},
		{
			part: 'head',
			keyframes: [{ transform: 'rotate(-7deg)' }, { transform: 'rotate(7deg)' }],
			duration: 700,
			iterations: 5,
			alternate: true
		},
		{
			part: 'antenna',
			keyframes: [{ transform: 'rotate(-15deg)' }, { transform: 'rotate(15deg)' }],
			duration: 175,
			iterations: 20,
			alternate: true
		},
		// The three dots on the base light up one after another
		...['base-dot-1', 'base-dot-2', 'base-dot-3'].map((part, index) => ({
			part,
			keyframes: [{ filter: 'brightness(1)' }, { filter: 'brightness(1.9)' }],
			duration: 350,
			at: index * 120,
			iterations: 9,
			alternate: true
		})),
		...['light-1', 'light-2'].map((part, index) => ({
			part,
			keyframes: [{ transform: 'scale(1)' }, { transform: 'scale(1.4)' }],
			duration: 175,
			at: index * 175,
			iterations: 18,
			alternate: true
		}))
	]
});
