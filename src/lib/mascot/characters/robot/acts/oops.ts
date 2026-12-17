// Oops! Sionna trips, sparks fly, its head spins dizzily, and it dusts itself off.
import { defineAct } from '#lib/mascot/define-act.ts';

// Where the sparks fly to: x and y, relative to where each starts, on the base
const sparks = [
	{ x: -130, y: -150, colour: 'yellow' as const },
	{ x: 110, y: -190, colour: 'orange' as const },
	{ x: -40, y: -230, colour: 'yellow' as const },
	{ x: 190, y: -120, colour: 'orange' as const },
	{ x: -190, y: -90, colour: 'orange' as const }
];

export default defineAct({
	id: 'oops',
	title: 'Oops',
	author: 'The mentors',
	kind: 'act',
	weight: 1,
	duration: 3000,
	// "Úps" is how Irish says oops
	bubble: 'Úps!',
	bubbleMs: 1500,
	props: sparks.map((spark, index) => ({
		id: `spark-${index + 1}`,
		kind: 'circle' as const,
		colour: spark.colour,
		x: 200 + index * 30,
		y: 600,
		size: 16
	})),
	steps: [
		// The trip: tip forward, bounce, wobble, and stand up again
		{
			part: 'robot',
			keyframes: [
				{ transform: 'rotate(0deg) translateY(0px)' },
				{ transform: 'rotate(16deg) translateY(8px)' },
				{ transform: 'rotate(-5deg) translateY(0px)' },
				{ transform: 'rotate(3deg) translateY(0px)' },
				{ transform: 'rotate(0deg) translateY(0px)' }
			],
			duration: 1400
		},
		{
			part: 'head',
			keyframes: [
				{ transform: 'rotate(0deg)' },
				{ transform: 'rotate(-14deg)' },
				{ transform: 'rotate(10deg)' },
				{ transform: 'rotate(-6deg)' },
				{ transform: 'rotate(0deg)' }
			],
			duration: 1800,
			at: 200
		},
		// The eyes spin round, one each
		...['eye-left', 'eye-right'].map((part) => ({
			part,
			keyframes: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
			duration: 500,
			at: 700,
			iterations: 2,
			easing: 'linear' as const
		})),
		{
			part: 'antenna',
			keyframes: [{ transform: 'rotate(-30deg)' }, { transform: 'rotate(30deg)' }],
			duration: 150,
			at: 200,
			iterations: 10,
			alternate: true
		},
		// Dusting itself off with the front arm
		{
			part: 'arm-front',
			keyframes: [
				{ transform: 'rotate(0deg)' },
				{ transform: 'rotate(-20deg)' },
				{ transform: 'rotate(10deg)' },
				{ transform: 'rotate(-20deg)' },
				{ transform: 'rotate(10deg)' },
				{ transform: 'rotate(0deg)' }
			],
			duration: 1100,
			at: 1700
		},
		...sparks.flatMap((spark, index) => [
			{
				part: `spark-${index + 1}`,
				keyframes: [
					{ opacity: 1, transform: 'translate(0px, 0px) scale(1)' },
					{ opacity: 0, transform: `translate(${spark.x}px, ${spark.y}px) scale(0.3)` }
				],
				duration: 700,
				at: 250 + index * 40,
				easing: 'ease-out' as const
			}
		])
	]
});
