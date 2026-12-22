<script lang="ts">
	// A round knob, like on a mixing desk. Drag it up or down, or focus it and use the arrow keys
	// (Page Up and Page Down move faster, Home and End go to the ends). Double-click puts it back to
	// where it started. A glowing ring shows how far round it is turned. It is a slider for screen
	// readers (role="slider"), so it is announced with its name and value.
	let {
		value = $bindable(0),
		min,
		max,
		step = 1,
		label,
		shown,
		colour = 'var(--primary)',
		reset,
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
	function key(event: KeyboardEvent): void {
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

<div class="flex w-20 flex-col items-center gap-0.5 text-center select-none">
	<div
		role="slider"
		tabindex="0"
		aria-label={label}
		aria-valuemin={min}
		aria-valuemax={max}
		aria-valuenow={value}
		aria-valuetext={shown}
		aria-orientation="vertical"
		onpointerdown={down}
		onpointermove={move}
		onpointerup={up}
		onpointercancel={up}
		onkeydown={key}
		ondblclick={() => {
			value = clamp(reset ?? (min + max) / 2);
			onchange?.();
		}}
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
	<span class="text-xs font-semibold">{label}</span>
	<span class="text-[11px] text-muted-foreground tabular-nums">{shown}</span>
</div>
