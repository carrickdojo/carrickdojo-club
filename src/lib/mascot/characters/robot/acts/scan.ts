// A scanner beam sweeps across while Sionna's chest panel glows and its head turns side to side.
import { defineAct } from '#lib/mascot/define-act.ts';

export default defineAct({
	id: 'scan',
	title: 'Scan',
	author: 'The mentors',
	kind: 'act',
	weight: 2,
	duration: 3200,
	bubble: 'Scanning...',
	bubbleMs: 2600,
	props: [{ id: 'beam', kind: 'rect', colour: 'teal', x: 300, y: 330, w: 34, h: 560 }],
	steps: [
		{ part: 'beam', keyframes: [{ opacity: 0 }, { opacity: 0.55 }], duration: 250 },
		// Left, right, left, right across the picture
		{
			part: 'beam',
			keyframes: [{ transform: 'translateX(-190px)' }, { transform: 'translateX(190px)' }],
			duration: 800,
			iterations: 4,
			alternate: true,
			easing: 'ease-in-out'
		},
		{ part: 'beam', keyframes: [{ opacity: 0.55 }, { opacity: 0 }], duration: 300, at: 2900 },
		{
			part: 'chest-panel',
			keyframes: [{ filter: 'brightness(1)' }, { filter: 'brightness(1.7)' }],
			duration: 400,
			iterations: 7,
			alternate: true
		},
		{
			part: 'head',
			keyframes: [{ transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }],
			duration: 800,
			iterations: 4,
			alternate: true
		},
		{
			part: 'eyes',
			keyframes: [{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }],
			duration: 400,
			iterations: 8,
			alternate: true
		}
	]
});
