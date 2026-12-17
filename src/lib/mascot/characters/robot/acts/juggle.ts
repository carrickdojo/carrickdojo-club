// Code symbols pop out above Sionna's head and circle round it.
import { defineAct } from '#lib/mascot/define-act.ts';
import type { Keyframe } from '#lib/mascot/types.ts';

// Where something circling the head is at each point of the circle: 12 points, starting a bit
// round the circle (`offset`, from 0 to 1) so that the symbols are spread out.
const orbit = (offset: number): Keyframe[] =>
	Array.from({ length: 13 }, (_, index) => {
		const angle = ((index / 12 + offset) % 1) * Math.PI * 2;
		const x = Math.round(Math.cos(angle) * 220);
		const y = Math.round(Math.sin(angle) * 70);
		return { transform: `translate(${x}px, ${y}px)` };
	});

const symbols = [
	{ id: 'sym-1', text: '{ }', colour: 'orange' as const },
	{ id: 'sym-2', text: '</>', colour: 'teal' as const },
	{ id: 'sym-3', text: ';', colour: 'pink' as const }
];

export default defineAct({
	id: 'juggle',
	title: 'Code juggling',
	author: 'The mentors',
	kind: 'act',
	weight: 2,
	duration: 3800,
	// "Cód" is Irish for code
	bubble: 'Cód!',
	bubbleMs: 1500,
	props: symbols.map((symbol) => ({
		id: symbol.id,
		kind: 'text' as const,
		text: symbol.text,
		colour: symbol.colour,
		x: 300,
		y: -20,
		size: 120
	})),
	steps: [
		...symbols.flatMap((symbol, index) => [
			// Fade in, circle twice, fade out
			{
				part: symbol.id,
				keyframes: [{ opacity: 0 }, { opacity: 1 }],
				duration: 300,
				at: index * 100
			},
			{
				part: symbol.id,
				keyframes: orbit(index / 3),
				duration: 1700,
				iterations: 2,
				easing: 'linear' as const
			},
			{
				part: symbol.id,
				keyframes: [{ opacity: 1 }, { opacity: 0 }],
				duration: 300,
				at: 3200 + index * 100
			}
		]),
		// Sionna watches them go round
		{
			part: 'head',
			keyframes: [{ transform: 'rotate(-4deg)' }, { transform: 'rotate(4deg)' }],
			duration: 850,
			iterations: 4,
			alternate: true
		},
		{
			part: 'arm-front',
			keyframes: [{ transform: 'rotate(-20deg)' }, { transform: 'rotate(-35deg)' }],
			duration: 425,
			iterations: 8,
			alternate: true
		}
	]
});
