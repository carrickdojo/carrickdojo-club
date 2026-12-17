// Finds every act and checks it. An act is one file in characters/robot/acts/. Add a file there
// and it is found by itself: nothing else needs editing. An act with a mistake is reported in the
// console (and the build log) and left out. It never stops the build, so one wrong act can't break
// the site. Everything here runs in the browser too, and holds no secrets.
import { BELTS } from '#lib/belts.ts';
import {
	COLOURS,
	DAYS,
	EASINGS,
	KINDS,
	PARTS,
	type Act,
	type ActKind,
	type Day
} from '#lib/mascot/types.ts';

const files = import.meta.glob<{ default: Act }>('./characters/robot/acts/*.ts', { eager: true });

function warn(message: string): void {
	console.warn(`mascot: ${message}`);
}

// The limits that keep acts short, small and safe. Written as numbers here so they are easy to see.
export const LIMITS = {
	maxSteps: 40,
	maxProps: 12,
	maxIterations: 30,
	// No step may run longer than this, counting its repeats and its start delay (milliseconds)
	maxStepTime: 12000,
	minDuration: 50,
	maxTravel: 6000,
	maxBubble: 40,
	maxText: 24,
	maxAuthor: 24
} as const;

const ID = /^[a-z][a-z0-9-]{0,39}$/;
// A transform is a list of these functions, each with plain numbers and px, deg or %
const NUMBER = String.raw`-?\d+(?:\.\d+)?(?:px|deg|%)?`;
const TRANSFORM = new RegExp(
	String.raw`^(?:\s*(?:translate[XY]?|rotate|scale[XY]?|skew[XY]?)\(\s*${NUMBER}(?:\s*,\s*${NUMBER})?\s*\))+\s*$`
);
const FILTER = new RegExp(
	String.raw`^(?:\s*(?:brightness|saturate|hue-rotate)\(\s*-?\d+(?:\.\d+)?(?:deg)?\s*\))+\s*$`
);
// Letters in any language (so Irish fada letters work), digits, spaces and a little punctuation.
// No `<`, `>`, `&`, quotes or links: an act can show words, never markup or addresses.
const PLAIN = /^[\p{L}\p{N} .,!?'’:;()+\-…{}<>/=[\]#_]*$/u;
const NICKNAME = /^[\p{L}\p{N} .'_-]+$/u;

// Returns what is wrong with an act, or nothing if it is fine
export function problem(act: Act, fileName: string): string | undefined {
	if (!ID.test(act.id)) return `id "${act.id}" must be lower case letters, digits and dashes`;
	if (act.id !== fileName) return `id "${act.id}" must match the file name "${fileName}.ts"`;
	if (!act.title || act.title.length > 40) return 'title is needed, 40 characters at most';
	if (
		!act.author ||
		act.author.length > LIMITS.maxAuthor ||
		!NICKNAME.test(act.author) ||
		/^https?/i.test(act.author)
	)
		return 'author must be a nickname (letters, digits, spaces; 24 characters at most)';
	if (!KINDS.includes(act.kind)) return `kind must be one of ${KINDS.join(', ')}`;
	if (!(act.weight >= 0.1 && act.weight <= 10)) return 'weight must be from 0.1 to 10';
	if (act.kind === 'entrance' || act.kind === 'exit') {
		if (!act.duration || act.duration < 800 || act.duration > LIMITS.maxTravel)
			return `an ${act.kind} needs a duration from 800 to ${LIMITS.maxTravel} (the trip time)`;
	} else if (act.duration !== undefined && (act.duration < 0 || act.duration > 8000)) {
		return 'duration must be from 0 to 8000';
	}
	for (const [name, text, max] of [['bubble', act.bubble, LIMITS.maxBubble]] as const) {
		if (text !== undefined && (text.length === 0 || text.length > max || !PLAIN.test(text)))
			return `${name} must be plain text, ${max} characters at most`;
	}
	if (act.bubbleMs !== undefined && !(act.bubbleMs >= 500 && act.bubbleMs <= 8000))
		return 'bubbleMs must be from 500 to 8000';
	for (const day of act.days ?? []) if (!DAYS.includes(day)) return `day "${day}" is not a day`;
	const props = act.props ?? [];
	if (props.length > LIMITS.maxProps) return `at most ${LIMITS.maxProps} props`;
	const propIds = new Set<string>();
	for (const prop of props) {
		if (!ID.test(prop.id) || (PARTS as readonly string[]).includes(prop.id) || propIds.has(prop.id))
			return `prop id "${prop.id}" must be new, lower case letters, digits and dashes`;
		propIds.add(prop.id);
		if (!['text', 'circle', 'rect', 'belt', 'sign'].includes(prop.kind))
			return `prop "${prop.id}" has an unknown kind`;
		if (!Number.isFinite(prop.x) || !Number.isFinite(prop.y))
			return `prop "${prop.id}" needs x and y`;
		if ((prop.kind === 'text' || prop.kind === 'sign') && prop.text !== undefined) {
			if (prop.text.length === 0 || prop.text.length > LIMITS.maxText || !PLAIN.test(prop.text))
				return `prop "${prop.id}" text must be plain, ${LIMITS.maxText} characters at most`;
		}
		if ((prop.kind === 'text' || prop.kind === 'sign') && !prop.text)
			return `prop "${prop.id}" needs text`;
		if (prop.kind === 'belt' && !BELTS.some((belt) => belt.id === prop.belt))
			return `prop "${prop.id}" needs a belt: ${BELTS.map((belt) => belt.id).join(', ')}`;
		if (prop.colour !== undefined && !(prop.colour in COLOURS))
			return `prop "${prop.id}" colour must be one of ${Object.keys(COLOURS).join(', ')}`;
		if (prop.size !== undefined && !(prop.size > 0 && prop.size <= 400))
			return `prop "${prop.id}" size must be from 1 to 400`;
		if (prop.kind === 'rect' && !(prop.w! > 0 && prop.h! > 0 && prop.w! <= 600 && prop.h! <= 700))
			return `prop "${prop.id}" (rect) needs w and h`;
	}
	if (!Array.isArray(act.steps) || act.steps.length === 0) return 'steps must not be empty';
	if (act.steps.length > LIMITS.maxSteps) return `at most ${LIMITS.maxSteps} steps`;
	for (const [index, step] of act.steps.entries()) {
		const where = `step ${index + 1}`;
		if (!(PARTS as readonly string[]).includes(step.part) && !propIds.has(step.part))
			return `${where}: "${step.part}" is not a part or a prop of this act`;
		if (!Array.isArray(step.keyframes) || step.keyframes.length < 2)
			return `${where}: needs at least two keyframes`;
		for (const frame of step.keyframes) {
			for (const key of Object.keys(frame))
				if (!['transform', 'opacity', 'filter'].includes(key))
					return `${where}: a keyframe may only use transform, opacity and filter, not "${key}"`;
			if (frame.transform !== undefined && !TRANSFORM.test(frame.transform))
				return `${where}: transform "${frame.transform}" is not allowed (use translate, rotate, scale or skew with plain numbers)`;
			if (frame.filter !== undefined && !FILTER.test(frame.filter))
				return `${where}: filter "${frame.filter}" is not allowed (brightness, saturate, hue-rotate only)`;
			if (frame.opacity !== undefined && !(frame.opacity >= 0 && frame.opacity <= 1))
				return `${where}: opacity must be from 0 to 1`;
		}
		if (!(step.duration >= LIMITS.minDuration))
			return `${where}: duration must be at least ${LIMITS.minDuration}`;
		const iterations = step.iterations ?? 1;
		if (!Number.isInteger(iterations) || iterations < 1 || iterations > LIMITS.maxIterations)
			return `${where}: iterations must be a whole number from 1 to ${LIMITS.maxIterations}`;
		if (step.at !== undefined && !(step.at >= 0)) return `${where}: at must be 0 or more`;
		if ((step.at ?? 0) + step.duration * iterations > LIMITS.maxStepTime)
			return `${where}: too long (at + duration x iterations must be ${LIMITS.maxStepTime} or less)`;
		if (step.easing !== undefined && !EASINGS.includes(step.easing))
			return `${where}: easing must be one of ${EASINGS.join(', ')}`;
	}
	return undefined;
}

// Every act that passed its checks, in file name order
export const acts: Act[] = Object.entries(files)
	.sort(([a], [b]) => a.localeCompare(b))
	.flatMap(([path, module]) => {
		const fileName = /([^/]+)\.ts$/.exec(path)?.[1] ?? path;
		const act = module.default;
		if (!act) {
			warn(
				`${fileName}.ts has no default export, so it was left out (use export default defineAct(...))`
			);
			return [];
		}
		const found = problem(act, fileName);
		if (found) {
			warn(`${fileName}.ts was left out: ${found}`);
			return [];
		}
		return [act];
	});

export const getAct = (id: string): Act | undefined => acts.find((act) => act.id === id);

// Picks an act of one kind by chance, favouring the ones with a bigger weight. `today` is a day
// name, so acts limited to certain days are only used on those days.
export function pickAct(kind: ActKind, today: Day, avoid?: string): Act | undefined {
	const pool = acts.filter(
		(act) => act.kind === kind && (!act.days || act.days.includes(today)) && act.id !== avoid
	);
	const total = pool.reduce((sum, act) => sum + act.weight, 0);
	if (total === 0) return undefined;
	let roll = Math.random() * total;
	for (const act of pool) {
		roll -= act.weight;
		if (roll <= 0) return act;
	}
	return pool.at(-1);
}

export const dayName = (date = new Date()): Day => DAYS[date.getDay()];
