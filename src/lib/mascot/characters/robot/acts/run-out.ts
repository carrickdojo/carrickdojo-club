// How Sionna leaves: a quick lean forward, then off along the footer with a wave goodbye.
import { defineAct } from '#lib/mascot/define-act.ts';

export default defineAct({
	id: 'run-out',
	title: 'Run out',
	author: 'The mentors',
	kind: 'exit',
	weight: 3,
	duration: 3000,
	// "Slán" is Irish for goodbye
	bubble: 'Slán!',
	bubbleMs: 1400,
	steps: [
		{
			part: 'robot',
			keyframes: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(5deg)' }],
			duration: 300,
			easing: 'ease-out'
		},
		{
			part: 'tread-roll',
			keyframes: [{ transform: 'translateY(0px)' }, { transform: 'translateY(26px)' }],
			duration: 240,
			at: 250,
			iterations: 11,
			easing: 'linear'
		},
		{
			part: 'robot',
			keyframes: [{ transform: 'translateY(0px)' }, { transform: 'translateY(-7px)' }],
			duration: 200,
			at: 250,
			iterations: 13,
			alternate: true
		},
		{
			part: 'arm-front',
			keyframes: [{ transform: 'rotate(-30deg)' }, { transform: 'rotate(-55deg)' }],
			duration: 220,
			iterations: 6,
			alternate: true
		},
		{
			part: 'antenna',
			keyframes: [{ transform: 'rotate(-10deg)' }, { transform: 'rotate(10deg)' }],
			duration: 240,
			iterations: 12,
			alternate: true
		}
	]
});
