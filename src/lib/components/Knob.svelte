<script lang="ts">
	// A round knob, like on a mixing desk. Drag it up or down, turn the mouse wheel over it (Shift for
	// a finer touch), or focus it and use the arrow keys (Page Up and Page Down move faster, Home and
	// End go to the ends). Double-click or middle-click puts it back to where it started. A glowing ring shows how far round it is turned. It is a slider for screen
	// readers (role="slider"), so it is announced with its name and value.
	import { onDestroy, onMount } from 'svelte';
	import * as Tooltip from '#lib/components/ui/tooltip/index.ts';
	import { knobTips } from '#lib/knob-tips.svelte.ts';

	let {
		value = $bindable(0),
		min,
		max,
		step = 1,
		label,
		shown,
		colour = 'var(--primary)',
		reset,
		help,
		onchange
	}: {
		value: number;
		min: number;
		max: number;
		step?: number;
		label: string;
		// The value in words, for example "120 bpm"
		shown: string;
		colour?: string;
		// What a double-click sets it to (defaults to the middle)
		reset?: number;
		// A plain explanation of what the knob does, shown on hover while knob tips are on
		help?: string;
		// Called when a drag ends or a key is pressed (not for every small move)
		onchange?: () => void;
	} = $props();

	const SIZE = 52;
	const CENTRE = SIZE / 2;
	const RADIUS = 20;
	// The ring covers 270 degrees, from the bottom left round the top to the bottom right
	const START = 135;
	const SWEEP = 270;

	const fraction = $derived((value - min) / (max - min));

	function point(degrees: number): [number, number] {
		const radians = (degrees * Math.PI) / 180;
		return [CENTRE + RADIUS * Math.cos(radians), CENTRE + RADIUS * Math.sin(radians)];
	}
	function arc(from: number, to: number): string {
		const [x1, y1] = point(from);
		const [x2, y2] = point(to);
		const large = to - from > 180 ? 1 : 0;
		return `M ${x1} ${y1} A ${RADIUS} ${RADIUS} 0 ${large} 1 ${x2} ${y2}`;
	}
	const track = arc(START, START + SWEEP);
	// A tiny sweep would draw nothing, so the value ring starts a hair after the start
	const filled = $derived(arc(START, START + Math.max(0.5, fraction * SWEEP)));
	const needle = $derived(point(START + fraction * SWEEP));

	function clamp(next: number): number {
		const snapped = Math.round((next - min) / step) * step + min;
		return Math.min(max, Math.max(min, Number(snapped.toFixed(4))));
	}

	// ---- dragging ----
	let startY = 0;
	let startValue = 0;
	let dragging = $state(false);
	function down(event: PointerEvent): void {
		// The middle button puts the knob back; only the main button drags
		if (event.button === 1) {
			resetNow();
			return;
		}
		if (event.button !== 0) return;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		startY = event.clientY;
		startValue = value;
		dragging = true;
	}
	function move(event: PointerEvent): void {
		if (!dragging) return;
		// 150 pixels of dragging is the whole range (hold Shift for a finer touch)
		const pixels = event.shiftKey ? 600 : 150;
		value = clamp(startValue + ((startY - event.clientY) / pixels) * (max - min));
	}
	function up(): void {
		if (dragging) onchange?.();
		dragging = false;
	}
	function resetNow(): void {
		value = clamp(reset ?? (min + max) / 2);
		onchange?.();
	}

	// ---- the mouse wheel ----
	// One notch of a mouse wheel moves the knob 5% of its range (1% with Shift). A touchpad sends many
	// tiny turns, so the leftover is kept until it adds up to a whole step. The sound preview
	// (`onchange`) is called once the wheel has been still for a moment, not for every notch.
	let wheelRest = 0;
	let wheelTimer: ReturnType<typeof setTimeout> | undefined;
	function wheel(event: WheelEvent): void {
		// Stops the page scrolling while the pointer is over the knob
		event.preventDefault();
		const turn = event.deltaY || event.deltaX;
		// Firefox may count in lines (about 3 per notch) instead of pixels (100 per notch)
		const pixels = event.deltaMode === 1 ? turn * 33 : turn;
		const notch = Math.max(step, (max - min) * (event.shiftKey ? 0.01 : 0.05));
		wheelRest += (-pixels / 100) * notch;
		const whole = Math.trunc(wheelRest / step);
		if (whole === 0) return;
		wheelRest -= whole * step;
		value = clamp(value + whole * step);
		clearTimeout(wheelTimer);
		wheelTimer = setTimeout(() => onchange?.(), 350);
	}
	onDestroy(() => clearTimeout(wheelTimer));

	// ---- typing an exact value ----
	// The number and the box have the same fixed height, so swapping them never moves the page.
	// Press the number under the knob (or Enter on the knob) to type a value. Enter applies it, Escape
	// cancels, and a number outside the range is held to the nearest end.
	let editing = $state(false);
	let draft = $state('');
	let box = $state<HTMLInputElement>();
	function startEdit(): void {
		draft = String(value);
		editing = true;
	}
	$effect(() => {
		if (editing && box) {
			box.focus();
			box.select();
		}
	});
	function finishEdit(): void {
		if (!editing) return;
		editing = false;
		const typed = Number(draft);
		if (draft.trim() === '' || !Number.isFinite(typed)) return;
		value = clamp(typed);
		onchange?.();
	}
	function editKey(event: KeyboardEvent): void {
		// Keys typed in the box are not for the page around it
		event.stopPropagation();
		if (event.key === 'Enter') {
			event.preventDefault();
			finishEdit();
		} else if (event.key === 'Escape') {
			event.preventDefault();
			editing = false;
		}
	}

	onMount(() => knobTips.init());

	function key(event: KeyboardEvent): void {
		if (event.key === 'Enter') {
			event.preventDefault();
			startEdit();
			return;
		}
		const big = Math.max(step, (max - min) / 10);
		const moves: Record<string, number> = {
			ArrowUp: step,
			ArrowRight: step,
			ArrowDown: -step,
			ArrowLeft: -step,
			PageUp: big,
			PageDown: -big
		};
		if (event.key === 'Home') value = min;
		else if (event.key === 'End') value = max;
		else if (event.key in moves) value = clamp(value + moves[event.key]);
		else return;
		event.preventDefault();
		onchange?.();
	}
</script>

{#snippet dial()}
	<div
		role="slider"
		tabindex="0"
		aria-label={label}
		aria-valuemin={min}
		aria-valuemax={max}
		aria-valuenow={value}
		aria-valuetext={shown}
		aria-orientation="vertical"
		onmousedown={(event) => {
			// Stops a middle click starting the browser's scroll-by-mouse mode
			if (event.button === 1) event.preventDefault();
		}}
		onpointerdown={down}
		onwheel={wheel}
		onpointermove={move}
		onpointerup={up}
		onpointercancel={up}
		onkeydown={key}
		ondblclick={resetNow}
		class="cursor-ns-resize touch-none rounded-full outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
	>
		<svg viewBox="0 0 {SIZE} {SIZE}" class="size-12" aria-hidden="true">
			<circle cx={CENTRE} cy={CENTRE} r="14" class="fill-muted stroke-muted-foreground/30" />
			<path
				d={track}
				fill="none"
				stroke-width="4"
				stroke-linecap="round"
				class="stroke-muted-foreground/25"
			/>
			<path
				d={filled}
				fill="none"
				stroke-width="4"
				stroke-linecap="round"
				style:stroke={colour}
				style:filter="drop-shadow(0 0 3px {colour})"
			/>
			<line
				x1={CENTRE}
				y1={CENTRE}
				x2={needle[0]}
				y2={needle[1]}
				stroke-width="3"
				stroke-linecap="round"
				class="stroke-foreground"
			/>
		</svg>
	</div>
{/snippet}

<div class="flex w-20 flex-col items-center gap-0.5 text-center select-none">
	{#if help && knobTips.on}
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<span {...props} class="rounded-full">
						{@render dial()}
					</span>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content class="max-w-60">{help}</Tooltip.Content>
		</Tooltip.Root>
	{:else}
		{@render dial()}
	{/if}
	<span class="text-xs font-semibold">{label}</span>
	{#if editing}
		<input
			bind:this={box}
			bind:value={draft}
			type="number"
			inputmode="decimal"
			{min}
			{max}
			{step}
			aria-label="{label}: type an exact value from {min} to {max}"
			onkeydown={editKey}
			onblur={finishEdit}
			class="h-5 w-16 rounded border-2 border-primary bg-background px-1 py-0 text-center text-[11px] leading-none tabular-nums outline-none"
		/>
	{:else}
		<button
			type="button"
			onclick={startEdit}
			aria-label="{label}: {shown}. Press to type an exact value."
			class="inline-flex h-5 items-center justify-center rounded px-1 text-[11px] leading-none text-muted-foreground tabular-nums outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/60"
		>
			{shown}
		</button>
	{/if}
</div>
