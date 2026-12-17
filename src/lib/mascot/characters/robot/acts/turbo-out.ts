// A rare, speedy exit: Sionna crouches, then zooms off leaving a trail of dust.
import { defineAct } from '#lib/mascot/define-act.ts';

export default defineAct({
	id: 'turbo-out',
	title: 'Turbo out',
	author: 'The mentors',
	kind: 'exit',
	weight: 1,
	duration: 1400,
	bubble: 'Brrrm!',
	bubbleMs: 900,
	props: [
		{ id: 'trail-1', kind: 'circle', colour: 'grey', x: 90, y: 635, size: 36 },
		{ id: 'trail-2', kind: 'circle', colour: 'grey', x: 150, y: 640, size: 48 },
		{ id: 'trail-3', kind: 'circle', colour: 'grey', x: 220, y: 635, size: 36 }
	],
	steps: [
		// A crouch, then lean hard into the run
		{
			part: 'robot',
			keyframes: [
				{ transform: 'scaleY(1) rotate(0deg)' },
				{ transform: 'scaleY(0.9) rotate(0deg)' },
				{ transform: 'scaleY(1) rotate(10deg)' }
			],
			duration: 500,
			easing: 'ease-out'
		},
		{
			part: 'robot',
			keyframes: [
				{ transform: 'rotate(10deg) translateY(0px)' },
				{ transform: 'rotate(10deg) translateY(-5px)' }
			],
			duration: 100,
			at: 500,
			iterations: 8,
			alternate: true
		},
		{
			part: 'tread-roll',
			keyframes: [{ transform: 'translateY(0px)' }, { transform: 'translateY(26px)' }],
			duration: 110,
			at: 300,
			iterations: 10,
			easing: 'linear'
		},
		{
			part: 'antenna',
			keyframes: [{ transform: 'rotate(-25deg)' }, { transform: 'rotate(5deg)' }],
			duration: 120,
			iterations: 11,
			alternate: true
		},
		...['trail-1', 'trail-2', 'trail-3'].map((id, index) => ({
			part: id,
			keyframes: [
				{ opacity: 0.7, transform: 'translateX(0px) scale(0.6)' },
				{ opacity: 0, transform: `translateX(${-70 - index * 30}px) translateY(-25px) scale(2)` }
			],
			duration: 600,
			at: 450 + index * 120,
			easing: 'ease-out' as const
		}))
	]
});
