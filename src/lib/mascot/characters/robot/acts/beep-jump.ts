// When someone clicks or taps Sionna: a jump, a head spin, flashing lights and a "bíp".
import { defineAct } from '#lib/mascot/define-act.ts';

export default defineAct({
	id: 'beep-jump',
	title: 'Beep and jump',
	author: 'The mentors',
	kind: 'click',
	weight: 2,
	bubble: 'Bíp!',
	bubbleMs: 900,
	steps: [
		{
			part: 'robot',
			keyframes: [
				{ transform: 'translateY(0px) scaleY(0.92)' },
				{ transform: 'translateY(-80px) scaleY(1.05)' },
				{ transform: 'translateY(0px) scaleY(0.95)' },
				{ transform: 'translateY(0px) scaleY(1)' }
			],
			duration: 650,
			easing: 'ease-out'
		},
		{
			part: 'head',
			keyframes: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
			duration: 600,
			at: 100
		},
		...['light-1', 'light-2'].map((part, index) => ({
			part,
			keyframes: [{ filter: 'brightness(1)' }, { filter: 'brightness(2)' }],
			duration: 150,
			at: index * 150,
			iterations: 4,
			alternate: true
		}))
	]
});
