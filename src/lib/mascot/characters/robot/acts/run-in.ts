// How Sionna arrives: runs in from the side, slows down and skids to a stop in the middle.
// The travel itself (along the footer) is done by the stage. This act is the body language:
// the tracks roll, the body bobs, the head and antenna wobble and the arm swings.
import { defineAct } from '#lib/mascot/define-act.ts';

export default defineAct({
	id: 'run-in',
	title: 'Run in',
	author: 'The mentors',
	kind: 'entrance',
	weight: 1,
	// The trip from the side to the middle takes 3.2 seconds
	duration: 3200,
	props: [
		// Three puffs of dust when Sionna skids to a stop
		{ id: 'dust-1', kind: 'circle', colour: 'grey', x: 120, y: 640, size: 34 },
		{ id: 'dust-2', kind: 'circle', colour: 'grey', x: 210, y: 645, size: 46 },
		{ id: 'dust-3', kind: 'circle', colour: 'grey', x: 300, y: 640, size: 34 }
	],
	steps: [
		// The tracks roll: the pattern slides down 26px, over and over
		{
			part: 'tread-roll',
			keyframes: [{ transform: 'translateY(0px)' }, { transform: 'translateY(26px)' }],
			duration: 240,
			iterations: 14,
			easing: 'linear'
		},
		{
			part: 'robot',
			keyframes: [{ transform: 'translateY(0px)' }, { transform: 'translateY(-7px)' }],
			duration: 200,
			iterations: 16,
			alternate: true
		},
		{
			part: 'head',
			keyframes: [{ transform: 'rotate(-2deg)' }, { transform: 'rotate(3deg)' }],
			duration: 320,
			iterations: 10,
			alternate: true
		},
		{
			part: 'antenna',
			keyframes: [{ transform: 'rotate(-10deg)' }, { transform: 'rotate(10deg)' }],
			duration: 240,
			iterations: 13,
			alternate: true
		},
		{
			part: 'arm-front',
			keyframes: [{ transform: 'rotate(8deg)' }, { transform: 'rotate(-8deg)' }],
			duration: 320,
			iterations: 10,
			alternate: true
		},
		// Leans back as it skids to a stop
		{
			part: 'robot',
			keyframes: [
				{ transform: 'rotate(0deg)' },
				{ transform: 'rotate(-6deg)' },
				{ transform: 'rotate(2deg)' },
				{ transform: 'rotate(0deg)' }
			],
			duration: 700,
			at: 2500
		},
		...['dust-1', 'dust-2', 'dust-3'].map((id, index) => ({
			part: id,
			keyframes: [
				{ opacity: 0.8, transform: 'translateX(0px) scale(0.5)' },
				{ opacity: 0, transform: `translateX(${-40 - index * 20}px) translateY(-30px) scale(1.8)` }
			],
			duration: 700,
			at: 2500 + index * 80,
			easing: 'ease-out' as const
		}))
	]
});
