// The words and rules of the mascot, in one place. Read this file first if you want to make an act.
//
//   mascot     the whole system (the folder src/lib/mascot)
//   character  who is animated. Today that is Sionna, the robot (characters/robot)
//   part       a piece of a character that can move, such as the head or the front arm
//   prop       something an act adds for a moment, such as a belt or a flying `{ }`
//   act        one animation, made of steps. An act is one small file in the character's acts folder
//   stage      the code that decides when Sionna appears and plays the acts (Stage.svelte)
import type { BeltId } from '#lib/belts.ts';

// The parts of Sionna that an act may move. Each one is a named group in robot.svg (data-part).
// `robot` is the whole character, which turns about its feet. `tread-roll` is the pattern on the
// tracks: slide it down 26px over and over and the tracks look like they are rolling.
export const PARTS = [
	'robot',
	'head',
	'antenna',
	'antenna-ball',
	'eyes',
	'eye-left',
	'eye-right',
	'mouth',
	'neck',
	'body',
	'chest-panel',
	'light-1',
	'light-2',
	'arm-front',
	'arm-back',
	'base',
	'base-dot-1',
	'base-dot-2',
	'base-dot-3',
	'tread-roll'
] as const;
export type PartName = (typeof PARTS)[number];

// What kind of act it is, which decides when the stage may use it
//   entrance  how Sionna arrives. It also says how long the trip to the middle takes.
//   act       what Sionna does in the middle
//   exit      how Sionna leaves. It also says how long the trip takes.
//   click     what Sionna does when someone clicks or taps
export const KINDS = ['entrance', 'act', 'exit', 'click'] as const;
export type ActKind = (typeof KINDS)[number];

// Colours for props, with names so nobody needs to know the codes. They suit both day and night.
export const COLOURS = {
	orange: '#fb923c',
	yellow: '#fcd801',
	pink: '#de5b9c',
	teal: '#44b9bf',
	green: '#22c55e',
	purple: '#8b5cf6',
	red: '#ef4444',
	white: '#fafefe',
	grey: '#a8a29e'
} as const;
export type ColourName = keyof typeof COLOURS;

// What a step may change. Only these three, so an act can move and fade things but nothing else.
//   transform  such as 'rotate(-30deg)' or 'translateY(-20px) scale(1.2)'
//   opacity    0 (invisible) to 1
//   filter     such as 'brightness(1.8)' (brightness, saturate and hue-rotate only)
export interface Keyframe {
	transform?: string;
	opacity?: number;
	filter?: string;
}

export const EASINGS = ['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'] as const;
export type Easing = (typeof EASINGS)[number];

// One step: move one part (or one prop) through a list of keyframes
export interface Step {
	// A part from PARTS, or the id of a prop this act makes
	part: string;
	// At least two. The part moves smoothly from each to the next.
	keyframes: Keyframe[];
	// Milliseconds for one go through the keyframes
	duration: number;
	// Milliseconds to wait after the act starts (default 0)
	at?: number;
	// How many times to go through them (default 1, at most 30)
	iterations?: number;
	// Go forwards then backwards, instead of jumping back to the start each time
	alternate?: boolean;
	easing?: Easing;
}

// Something an act makes for a moment. It is drawn in the same space as the robot (556 wide, 666 tall,
// with the feet at the bottom), and it starts invisible: give it a step that sets its `opacity`.
export interface Prop {
	// Used by steps to point at it. Lower case letters, digits and dashes.
	id: string;
	kind: 'text' | 'circle' | 'rect' | 'belt' | 'sign';
	// text and sign: the words (24 characters at most, plain text)
	text?: string;
	// belt: which belt
	belt?: BeltId;
	colour?: ColourName;
	// Where its centre is
	x: number;
	y: number;
	// text: the letter size. circle: the radius. belt and sign: the width.
	size?: number;
	// rect: its width and height
	w?: number;
	h?: number;
}

export interface Act {
	// Lower case letters, digits and dashes, and the same as the file name: 'wave' is in wave.ts
	id: string;
	// For people: the gallery shows it
	title: string;
	// A nickname or persona, never a real name (24 characters at most)
	author: string;
	kind: ActKind;
	// How often it is picked compared with the others of its kind (0.1 to 10). Most are 1 to 3.
	weight: number;
	// entrance and exit: how long the trip to or from the middle takes, in milliseconds.
	// act and click: the least time it lasts, so a speech bubble can be read.
	duration?: number;
	// A speech bubble above Sionna (40 characters at most, plain text)
	bubble?: string;
	// How long the bubble stays, in milliseconds (default: until the act ends)
	bubbleMs?: number;
	// Only on these days: 'mon' 'tue' 'wed' 'thu' 'fri' 'sat' 'sun' (default: every day)
	days?: Day[];
	props?: Prop[];
	steps: Step[];
}

export const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
export type Day = (typeof DAYS)[number];
