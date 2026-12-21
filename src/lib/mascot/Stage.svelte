<script lang="ts">
	// The stage: where Sionna runs. It sits at the top edge of the footer (see src/routes/+layout.svelte)
	// on every page, and it does one thing: from time to time Sionna runs in from the left or right,
	// stops in the middle, does an act, and runs away. The movements themselves live in the act files
	// (characters/robot/acts/). This file only plays them: it animates the named parts of the SVG with the
	// browser's own animation tool (the Web Animations API), so there is no animation library.
	//
	// It is polite. Sionna never appears for people who asked for less motion, on forms and account
	// pages, while someone is typing, when the tab is hidden, or when the footer switch is off.
	import { onMount, tick, untrack } from 'svelte';
	import { page } from '$app/state';
	import { BELTS } from '#lib/belts.ts';
	import { dayName, getAct, pickAct } from '#lib/mascot/acts.ts';
	import Robot from '#lib/mascot/characters/robot/Robot.svelte';
	import { mascot } from '#lib/mascot/mascot.svelte.ts';
	import { between, quietRoute, TIMING, typing } from '#lib/mascot/schedule.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import { COLOURS, type Act, type Prop } from '#lib/mascot/types.ts';

	let container = $state<HTMLElement>();
	let wrapper = $state<HTMLElement>();
	let svg = $state<SVGSVGElement>();
	// Created in the browser only, so the page's HTML doesn't carry the picture
	// Sionna moves only once the page is ready in the browser, and only if the member's motion
	// settings (or the browser's) allow it. This is checked again each time, so a change takes effect.
	let mounted = $state(false);
	let armed = $derived(mounted && motion.allowed('sionna'));
	let visible = $state(false);
	let facingLeft = $state(false);
	let bubble = $state('');

	const SVG_NS = 'http://www.w3.org/2000/svg';
	const SEEN = 'mascot-seen';

	let running = false;
	// Each visit gets a number. If the number changes while a visit waits, the visit is over.
	let token = 0;
	let animations: Animation[] = [];
	let timer: ReturnType<typeof setTimeout> | undefined;
	let bubbleTimer: ReturnType<typeof setTimeout> | undefined;

	const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
	const part = (name: string) => svg?.querySelector<SVGElement>(`[data-part="${name}"]`) ?? null;

	// ---- props: the extra things an act draws (a belt, a sign, flying symbols) ----
	function makeProp(prop: Prop, mirrored: boolean): void {
		const group = part('props');
		if (!group || part(prop.id)) return;
		const holder = document.createElementNS(SVG_NS, 'g');
		holder.dataset.part = prop.id;
		// Props start invisible. The act's steps fade them in. Scaling and turning is about their own centre.
		holder.style.opacity = '0';
		holder.style.transformBox = 'fill-box';
		holder.style.transformOrigin = 'center';
		const colour = COLOURS[prop.colour ?? 'orange'];
		const add = (tag: string, attributes: Record<string, string | number>, text?: string) => {
			const element = document.createElementNS(SVG_NS, tag);
			for (const [name, value] of Object.entries(attributes))
				element.setAttribute(name, String(value));
			// textContent never reads markup, so an act's words can't add any
			if (text !== undefined) {
				element.textContent = text;
				// Sionna's side is flipped when she faces left, which would mirror the words, so turn them back
				if (mirrored)
					element.setAttribute('transform', `translate(${2 * Number(attributes.x)} 0) scale(-1 1)`);
			}
			holder.append(element);
		};
		const words = {
			'font-family': "'Geist Mono Variable', monospace",
			'font-weight': 700,
			'text-anchor': 'middle',
			'dominant-baseline': 'central'
		};
		if (prop.kind === 'text') {
			add(
				'text',
				{ x: prop.x, y: prop.y, fill: colour, 'font-size': prop.size ?? 100, ...words },
				prop.text
			);
		} else if (prop.kind === 'circle') {
			add('circle', { cx: prop.x, cy: prop.y, r: prop.size ?? 24, fill: colour });
		} else if (prop.kind === 'rect') {
			add('rect', {
				x: prop.x - prop.w! / 2,
				y: prop.y - prop.h! / 2,
				width: prop.w!,
				height: prop.h!,
				rx: 6,
				fill: colour
			});
		} else if (prop.kind === 'belt') {
			// The same shapes as Belt.svelte, scaled to the width asked for
			const hex = BELTS.find((belt) => belt.id === prop.belt)!.hex;
			const scale = (prop.size ?? 100) / 100;
			const inner = document.createElementNS(SVG_NS, 'g');
			inner.setAttribute(
				'transform',
				`translate(${prop.x - 50 * scale} ${prop.y - 20 * scale}) scale(${scale})`
			);
			inner.setAttribute('stroke', hex === '#f5f5f4' ? '#78716c' : '#1c1917');
			inner.setAttribute('stroke-width', '3');
			inner.setAttribute('stroke-linejoin', 'round');
			inner.setAttribute('fill', hex);
			for (const shape of [
				['path', { d: 'M44 20L30 36L38 38L50 24Z' }],
				['path', { d: 'M56 20L70 36L62 38L50 24Z' }],
				['rect', { x: 4, y: 12, width: 92, height: 14, rx: 3 }],
				['rect', { x: 41, y: 8, width: 18, height: 22, rx: 4 }]
			] as const) {
				const element = document.createElementNS(SVG_NS, shape[0]);
				for (const [name, value] of Object.entries(shape[1]))
					element.setAttribute(name, String(value));
				inner.append(element);
			}
			holder.append(inner);
		} else {
			// A sign on a pole: a board with words, and a pole down to where the hand is. The point
			// (x, y) is the bottom edge of the board, in the middle.
			const text = prop.text ?? '';
			const width = prop.size ?? text.length * 28 + 60;
			add('rect', { x: prop.x - 8, y: prop.y, width: 16, height: 170, fill: '#78716c' });
			add('rect', {
				x: prop.x - width / 2,
				y: prop.y - 100,
				width,
				height: 102,
				rx: 14,
				fill: '#fafefe',
				stroke: '#1c1917',
				'stroke-width': 6
			});
			add('text', { x: prop.x, y: prop.y - 49, fill: '#1c1917', 'font-size': 48, ...words }, text);
		}
		group.append(holder);
	}

	// ---- playing an act ----
	// Starts every step of an act at once, and gives back the animations
	function playSteps(act: Act): Animation[] {
		for (const prop of act.props ?? []) makeProp(prop, facingLeft);
		const propIds = new Set((act.props ?? []).map((prop) => prop.id));
		const started: Animation[] = [];
		for (const step of act.steps) {
			const element = part(step.part);
			if (!element) continue;
			const easing = step.easing ?? 'ease-in-out';
			const animation = element.animate(
				step.keyframes.map((frame) => ({ ...frame, easing })),
				{
					duration: step.duration,
					delay: step.at ?? 0,
					iterations: step.iterations ?? 1,
					direction: step.alternate ? 'alternate' : 'normal',
					// A prop is invisible until its step starts, and stays as its last keyframe left it (the
					// props are cleared when the visit ends). A part goes back to normal when its step ends.
					fill: propIds.has(step.part) ? 'forwards' : 'none'
				}
			);
			started.push(animation);
		}
		animations.push(...started);
		return started;
	}

	// Waits until every animation has finished (or been cancelled)
	const finished = (list: Animation[]) =>
		Promise.all(list.map((animation) => animation.finished.catch(() => undefined)));

	function say(text: string | undefined, ms?: number): void {
		clearTimeout(bubbleTimer);
		bubble = text ?? '';
		if (text && ms) bubbleTimer = setTimeout(() => (bubble = ''), ms);
	}

	// Runs from one place to another along the footer, over `ms` milliseconds
	function travel(from: number, to: number, ms: number, easing: string): Animation {
		const animation = wrapper!.animate(
			[{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }],
			{ duration: ms, easing, fill: 'forwards' }
		);
		animations.push(animation);
		return animation;
	}
	const place = (x: number) => (wrapper!.style.transform = `translateX(${x}px)`);

	// Stops everything and hides Sionna
	function stop(): void {
		token++;
		for (const animation of animations) animation.cancel();
		animations = [];
		part('props')?.replaceChildren();
		say('');
		visible = false;
		running = false;
	}

	// One whole visit: an entrance, an act, an exit
	async function visit(asked?: string): Promise<void> {
		if (running) stop();
		if (!armed) return;
		// Wait for the picture to be on the page
		await tick();
		if (!svg || !wrapper || !container) return;
		const today = dayName();
		const choice = asked ? getAct(asked) : undefined;
		const entrance = choice?.kind === 'entrance' ? choice : pickAct('entrance', today);
		const main =
			choice && (choice.kind === 'act' || choice.kind === 'click') ? choice : pickAct('act', today);
		const exit = choice?.kind === 'exit' ? choice : pickAct('exit', today);
		if (!entrance || !main || !exit) return;

		running = true;
		const me = ++token;
		const alive = () => me === token;
		const width = container.clientWidth;
		const size = wrapper.offsetWidth;
		const fromLeft = Math.random() < 0.5;
		facingLeft = !fromLeft;
		const offLeft = -size * 1.5;
		const offRight = width + size * 0.5;
		const start = fromLeft ? offLeft : offRight;
		const middle = (width - size) / 2;
		// Half the time Sionna runs on through the other side, half the time turns back the way it came
		const goOn = Math.random() < 0.5;
		const end = goOn ? (fromLeft ? offRight : offLeft) : start;

		place(start);
		visible = true;

		// 1. Run in, slowing down to stop in the middle
		say(entrance.bubble, entrance.bubbleMs);
		const arriving = [
			...playSteps(entrance),
			travel(start, middle, entrance.duration!, 'ease-out')
		];
		await finished(arriving);
		if (!alive()) return;
		place(middle);

		// 2. The act
		say(main.bubble, main.bubbleMs);
		await Promise.all([finished(playSteps(main)), sleep(main.duration ?? 0)]);
		if (!alive()) return;
		await sleep(300);
		if (!alive()) return;

		// 3. Run away, turning first if Sionna goes back the way it came
		if (!goOn) facingLeft = !facingLeft;
		say(exit.bubble, exit.bubbleMs);
		const leaving = [...playSteps(exit), travel(middle, end, exit.duration!, 'ease-in')];
		await finished(leaving);
		if (!alive()) return;
		stop();
	}

	// A click or tap: a quick extra reaction, any time Sionna is on screen
	let reacting = false;
	function poke(): void {
		if (!visible || reacting) return;
		const act = pickAct('click', dayName());
		if (!act) return;
		reacting = true;
		say(act.bubble, act.bubbleMs ?? 1200);
		void finished(playSteps(act)).then(() => (reacting = false));
	}

	// ---- when to appear ----
	function schedule(delay: number): void {
		clearTimeout(timer);
		timer = setTimeout(() => void attempt(), delay);
	}
	function later(): void {
		schedule(between(TIMING.laterMin, TIMING.laterMax));
	}
	async function attempt(): Promise<void> {
		if (!mascot.enabled) return;
		if (
			running ||
			document.hidden ||
			typing() ||
			quietRoute(page.route.id) ||
			!motion.allowed('sionna')
		) {
			schedule(TIMING.retry);
			return;
		}
		try {
			sessionStorage.setItem(SEEN, '1');
		} catch {
			// Storage is blocked: Sionna may appear a little more often
		}
		await visit();
		later();
	}

	onMount(() => {
		mascot.init();
		motion.init();
		mounted = true;
		// The developer's shortcut: /anything?mascot=wave plays one act straight away (dev server only)
		const wanted = import.meta.env.DEV ? new URL(location.href).searchParams.get('mascot') : null;
		if (wanted) setTimeout(() => mascot.play(wanted === 'now' ? undefined : wanted), 600);
		return () => {
			clearTimeout(timer);
			clearTimeout(bubbleTimer);
			stop();
		};
	});

	// Switched on or off with the footer button, and the first look when the page loads
	let settled = false;
	$effect(() => {
		if (!armed) return;
		const first = !settled;
		settled = true;
		if (mascot.enabled) {
			untrack(() => {
				if (!first) {
					// Switched on with the footer button: she comes straight away
					schedule(0);
				} else if (page.route.id === '/(public)') {
					// The home page loads: she comes within a second
					schedule(between(TIMING.homeMin, TIMING.homeMax));
				} else {
					let seen = false;
					try {
						seen = sessionStorage.getItem(SEEN) !== null;
					} catch {
						// Storage is blocked
					}
					if (seen) later();
					else schedule(between(TIMING.firstMin, TIMING.firstMax));
				}
			});
		} else {
			clearTimeout(timer);
			untrack(() => stop());
		}
	});

	// Going to a page where Sionna keeps away ends the visit
	$effect(() => {
		if (quietRoute(page.route.id)) untrack(() => running && stop());
	});

	// "Play" in the gallery, or the developer shortcut
	$effect(() => {
		const request = mascot.request;
		if (!request || !armed) return;
		untrack(() => void visit(request.id));
	});
</script>

<!-- Sionna is a decoration, so screen readers and the keyboard skip all of it. The container takes
     no room and no clicks: only Sionna herself can be clicked. -->
<div
	bind:this={container}
	aria-hidden="true"
	class="pointer-events-none relative z-30 h-0 w-full print:hidden"
>
	{#if armed}
		<div
			bind:this={wrapper}
			class="absolute bottom-[-4px] left-0 aspect-[556/666] w-[clamp(36px,5.5vw,66px)]"
			style:visibility={visible ? 'visible' : 'hidden'}
		>
			{#if bubble}
				<p
					class="bubble absolute bottom-full left-1/2 mb-1 w-max max-w-[14rem] -translate-x-1/2 rounded-2xl border-2 border-foreground bg-background px-3 py-1.5 text-center font-heading text-sm font-bold text-foreground shadow-md"
				>
					{bubble}
				</p>
			{/if}
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
			<div
				class="pointer-events-auto size-full cursor-pointer"
				style:transform={facingLeft ? 'scaleX(-1)' : undefined}
				onclick={poke}
			>
				<Robot bind:svg />
			</div>
		</div>
	{/if}
</div>

<style>
	.bubble {
		animation: pop 0.25s ease-out;
	}
	@keyframes pop {
		from {
			opacity: 0;
			transform: translateX(-50%) scale(0.7);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.bubble {
			animation: none;
		}
	}
</style>
