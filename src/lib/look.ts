// A member's look: which ready-made colour scheme they chose, any colours they changed, how round
// the corners are, and the fonts for body text and for headings. It is kept on their profile (the `look` column), checked here, and turned
// into the CSS variables of the theme (see src/routes/layout.css) by `compileLook`. Used by the
// browser and the server, so it has no secrets and imports nothing from SvelteKit.
//
// A look can only change colours and corner roundness. It can never add CSS, pictures or links,
// and a look that would make the page hard to read is cut back to the ready-made one (see
// `cleanLook`), so nobody can lock themselves out of reading the page that undoes it. Fonts come
// from a fixed list of files the site hosts itself (static/fonts, declared in layout.css): nothing
// is ever fetched from another site.

export type Mode = 'day' | 'night';

// Every colour a look can set. The last seven are the sidebar's category colours.
export const BASE_KEYS = [
	'background',
	'foreground',
	'mutedForeground',
	'primary',
	'primaryForeground',
	'destructive'
] as const;
export const CAT_KEYS = [
	'me',
	'make',
	'learn',
	'sessions',
	'mentor',
	'club',
	'yellow',
	'recent'
] as const;
export type BaseKey = (typeof BASE_KEYS)[number];
export type CatKey = (typeof CAT_KEYS)[number];
export type ColourKey = BaseKey | CatKey;
export type Palette = Record<ColourKey, string>;

// The colours a member can pick for themselves. The quiet text colour and the colour of text on the
// accent are worked out from these, so they always stay readable.
export const EDITABLE_KEYS = [
	'background',
	'foreground',
	'primary',
	'destructive',
	...CAT_KEYS
] as const;
export type EditableKey = (typeof EDITABLE_KEYS)[number];
export type Overrides = Partial<Record<EditableKey, string>>;

export const COLOUR_LABELS: Record<EditableKey, { label: string; help: string }> = {
	background: { label: 'Page', help: 'The colour behind everything.' },
	foreground: { label: 'Text', help: 'Words and headings.' },
	primary: { label: 'Accent', help: 'Links and the main buttons.' },
	destructive: { label: 'Warning', help: 'Errors and deleting.' },
	me: { label: 'Me', help: 'The purple of My profile, My stats and Account.' },
	make: { label: 'Make', help: 'The green of Projects and the tools.' },
	learn: { label: 'Learn', help: 'The blue of Learn and Courses.' },
	sessions: { label: 'Sessions', help: 'The orange of Sessions.' },
	mentor: { label: 'Mentor', help: 'The red of the mentor pages.' },
	club: { label: 'Club', help: 'The teal of About and Contact.' },
	yellow: { label: 'Yellow', help: 'The yellow of the Privacy button in the footer.' },
	recent: { label: 'Recent', help: 'The grey of the Recent row.' }
};

// The variable each colour sets in layout.css
const VARIABLE: Record<ColourKey, string> = {
	background: '--background',
	foreground: '--foreground',
	mutedForeground: '--muted-foreground',
	primary: '--primary',
	primaryForeground: '--primary-foreground',
	destructive: '--destructive',
	me: '--cat-me',
	make: '--cat-make',
	learn: '--cat-learn',
	sessions: '--cat-sessions',
	mentor: '--cat-mentor',
	club: '--cat-club',
	yellow: '--cat-yellow',
	recent: '--cat-recent'
};
// Every variable a look may set, so a preview can clear them all first
export const LOOK_VARIABLES: string[] = [
	...Object.values(VARIABLE),
	'--radius',
	'--font-sans',
	'--font-heading',
	'--art-strength',
	'--text-size'
];

const CATEGORY_COLOURS: Record<CatKey, string> = {
	me: '#a78bfa',
	make: '#4ade80',
	learn: '#38bdf8',
	sessions: '#fb923c',
	mentor: '#f87171',
	club: '#2dd4bf',
	yellow: '#facc15',
	recent: '#a8a29e'
};

// The club's own look: the same values as `:root` and `[data-theme='night']` in layout.css
const DEFAULTS: Record<Mode, Palette> = {
	day: {
		background: '#faf8f3',
		foreground: '#1c1917',
		mutedForeground: '#57534e',
		primary: '#c2410c',
		primaryForeground: '#faf8f3',
		destructive: '#dc2626',
		...CATEGORY_COLOURS
	},
	night: {
		background: '#0c0a09',
		foreground: '#f5f5f4',
		mutedForeground: '#a8a29e',
		primary: '#fb923c',
		primaryForeground: '#0c0a09',
		destructive: '#f87171',
		...CATEGORY_COLOURS
	}
};

type BasePalette = Record<BaseKey, string>;

// The ready-made colour schemes. `classic` is the club's own and sets nothing. The others give the
// six main colours for day and for night; the category colours stay as they are unless a member
// changes them.
export const PRESETS: {
	id: string;
	label: string;
	blurb: string;
	day: BasePalette | null;
	night: BasePalette | null;
}[] = [
	{
		id: 'classic',
		label: 'Classic',
		blurb: 'The club look: warm paper and orange.',
		day: null,
		night: null
	},
	{
		id: 'ocean',
		label: 'Ocean',
		blurb: 'Cool blues, calm and clear.',
		day: {
			background: '#f3f8fb',
			foreground: '#0b2230',
			mutedForeground: '#405b6b',
			primary: '#0369a1',
			primaryForeground: '#f3f8fb',
			destructive: '#b91c1c'
		},
		night: {
			background: '#061a26',
			foreground: '#e6f3fa',
			mutedForeground: '#8fb3c7',
			primary: '#38bdf8',
			primaryForeground: '#061a26',
			destructive: '#f87171'
		}
	},
	{
		id: 'forest',
		label: 'Forest',
		blurb: 'Leafy greens.',
		day: {
			background: '#f4f7f1',
			foreground: '#14231a',
			mutedForeground: '#4a5d4f',
			primary: '#15803d',
			primaryForeground: '#f4f7f1',
			destructive: '#b91c1c'
		},
		night: {
			background: '#0a140e',
			foreground: '#e9f3ec',
			mutedForeground: '#94b09b',
			primary: '#4ade80',
			primaryForeground: '#0a140e',
			destructive: '#f87171'
		}
	},
	{
		id: 'sunset',
		label: 'Sunset',
		blurb: 'Warm pinks.',
		day: {
			background: '#fff7f3',
			foreground: '#2b1420',
			mutedForeground: '#6b4455',
			primary: '#be185d',
			primaryForeground: '#fff7f3',
			destructive: '#b91c1c'
		},
		night: {
			background: '#1a0b14',
			foreground: '#fdeef3',
			mutedForeground: '#c79bb0',
			primary: '#f472b6',
			primaryForeground: '#1a0b14',
			destructive: '#fb7185'
		}
	},
	{
		id: 'grape',
		label: 'Grape',
		blurb: 'Deep purples.',
		day: {
			background: '#f7f5fd',
			foreground: '#1f1535',
			mutedForeground: '#54476e',
			primary: '#6d28d9',
			primaryForeground: '#f7f5fd',
			destructive: '#b91c1c'
		},
		night: {
			background: '#0f0a1f',
			foreground: '#f1ecff',
			mutedForeground: '#aa9fd0',
			primary: '#a78bfa',
			primaryForeground: '#0f0a1f',
			destructive: '#f87171'
		}
	},
	{
		id: 'ink',
		label: 'Ink',
		blurb: 'Black and white, nothing else.',
		day: {
			background: '#f5f5f4',
			foreground: '#111111',
			mutedForeground: '#52525b',
			primary: '#111111',
			primaryForeground: '#f5f5f4',
			destructive: '#b91c1c'
		},
		night: {
			background: '#111111',
			foreground: '#f5f5f5',
			mutedForeground: '#a1a1aa',
			primary: '#f5f5f5',
			primaryForeground: '#111111',
			destructive: '#f87171'
		}
	},
	{
		id: 'contrast',
		label: 'High contrast',
		blurb: 'The strongest contrast, for easy reading.',
		day: {
			background: '#ffffff',
			foreground: '#000000',
			mutedForeground: '#333333',
			primary: '#0033cc',
			primaryForeground: '#ffffff',
			destructive: '#a00000'
		},
		night: {
			background: '#000000',
			foreground: '#ffffff',
			mutedForeground: '#dddddd',
			primary: '#ffd400',
			primaryForeground: '#000000',
			destructive: '#ff8080'
		}
	}
];

export type PresetId = string;

export const RADIUS_CHOICES = [
	{ id: 'sharp', label: 'Sharp', value: '0.25rem' },
	{ id: 'soft', label: 'Soft', value: '0.625rem' },
	{ id: 'round', label: 'Round', value: '1.25rem' }
] as const;
export type Radius = (typeof RADIUS_CHOICES)[number]['id'];

// The fonts a member can choose. Every file is in static/fonts (with its licence in
// static/fonts/licences) and declared in layout.css, and a font only downloads when it is used.
// `headingOnly` fonts are hard to read in long text, so they are offered for headings only.
export const FONT_GROUPS = [
	{ id: 'easy', label: 'Easy to read' },
	{ id: 'fun', label: 'Fun' },
	{ id: 'writing', label: 'Handwriting' },
	{ id: 'hacker', label: 'Hacker' }
] as const;
export type FontGroup = (typeof FONT_GROUPS)[number]['id'];

export const FONTS: {
	id: string;
	label: string;
	group: FontGroup;
	stack: string;
	headingOnly: boolean;
}[] = [
	{
		id: 'montserrat',
		label: 'Montserrat',
		group: 'easy',
		stack: "'Montserrat Variable', system-ui, sans-serif",
		headingOnly: false
	},
	{
		id: 'atkinson',
		label: 'Atkinson Hyperlegible',
		group: 'easy',
		stack: "'Atkinson Hyperlegible', system-ui, sans-serif",
		headingOnly: false
	},
	{
		id: 'lexend',
		label: 'Lexend',
		group: 'easy',
		stack: "'Lexend', system-ui, sans-serif",
		headingOnly: false
	},
	{
		id: 'nunito',
		label: 'Nunito',
		group: 'easy',
		stack: "'Nunito', system-ui, sans-serif",
		headingOnly: false
	},
	{
		id: 'fredoka',
		label: 'Fredoka',
		group: 'fun',
		stack: "'Fredoka', system-ui, sans-serif",
		headingOnly: false
	},
	{
		id: 'lilita-one',
		label: 'Lilita One',
		group: 'fun',
		stack: "'Lilita One', system-ui, sans-serif",
		headingOnly: true
	},
	{
		id: 'bangers',
		label: 'Bangers',
		group: 'fun',
		stack: "'Bangers', system-ui, sans-serif",
		headingOnly: true
	},
	{
		id: 'boogaloo',
		label: 'Boogaloo',
		group: 'fun',
		stack: "'Boogaloo', system-ui, sans-serif",
		headingOnly: true
	},
	{
		id: 'schoolbell',
		label: 'Schoolbell',
		group: 'writing',
		stack: "'Schoolbell', cursive",
		headingOnly: true
	},
	{
		id: 'patrick-hand',
		label: 'Patrick Hand',
		group: 'writing',
		stack: "'Patrick Hand', cursive",
		headingOnly: false
	},
	{
		id: 'comic-neue',
		label: 'Comic Neue',
		group: 'writing',
		stack: "'Comic Neue', cursive",
		headingOnly: false
	},
	{
		id: 'caveat',
		label: 'Caveat',
		group: 'writing',
		stack: "'Caveat', cursive",
		headingOnly: true
	},
	{
		id: 'geist-mono',
		label: 'Geist Mono',
		group: 'hacker',
		stack: "'Geist Mono Variable', ui-monospace, monospace",
		headingOnly: false
	},
	{
		id: 'vt323',
		label: 'VT323',
		group: 'hacker',
		stack: "'VT323', ui-monospace, monospace",
		headingOnly: true
	},
	{
		id: 'jetbrains-mono',
		label: 'JetBrains Mono',
		group: 'hacker',
		stack: "'JetBrains Mono', ui-monospace, monospace",
		headingOnly: false
	},
	{
		id: 'press-start-2p',
		label: 'Press Start 2P',
		group: 'hacker',
		stack: "'Press Start 2P', ui-monospace, monospace",
		headingOnly: true
	}
];

// The club's own fonts. These must match `--font-sans` and `--font-heading` in layout.css (the
// stack is the same text), because a look only sets a font variable when it differs from these.
export type Fonts = { body: string; heading: string };

// Icon sets. Lucide is the club's own. The others are loaded only when chosen (src/lib/icons.svelte.ts).
export const ICON_SETS = [
	{ id: 'lucide', label: 'Lucide', blurb: 'Clean lines (the club look)' },
	{ id: 'phosphor', label: 'Phosphor', blurb: 'Round and friendly' },
	{ id: 'pixel', label: 'Pixel', blurb: 'Chunky pixels, like a game' }
] as const;
export type IconSetId = (typeof ICON_SETS)[number]['id'];

// Background art: fixed patterns drawn in CSS behind the page (see "Background art" in layout.css),
// in the member's own colours, and how strong they are. A member can never supply a pattern.
export const ART_PATTERNS = [
	{ id: 'none', label: 'None' },
	{ id: 'dots', label: 'Dots' },
	{ id: 'grid', label: 'Grid' },
	{ id: 'waves', label: 'Waves' },
	{ id: 'sparkles', label: 'Sparkles' },
	{ id: 'circuit', label: 'Circuit' },
	{ id: 'pixels', label: 'Pixels' },
	{ id: 'confetti', label: 'Confetti' }
] as const;
export type ArtPatternId = (typeof ART_PATTERNS)[number]['id'];

// How much colour the pattern gets. Faint is the default so text stays easy to read.
export const ART_STRENGTHS = [
	{ id: 'faint', label: 'Faint', amount: '6%' },
	{ id: 'normal', label: 'Normal', amount: '12%' },
	{ id: 'bold', label: 'Bold', amount: '20%' }
] as const;
export type ArtStrengthId = (typeof ART_STRENGTHS)[number]['id'];
// How big the text is. Part of the look so a member who finds small text hard to read can fix it for
// the whole site (it sets the root font size, which every rem size follows).
export const TEXT_SIZES = [
	{ id: 'normal', label: 'Normal', value: '100%' },
	{ id: 'large', label: 'Large', value: '112.5%' },
	{ id: 'larger', label: 'Larger', value: '125%' }
] as const;
export type TextSizeId = (typeof TEXT_SIZES)[number]['id'];

export type Art = { pattern: ArtPatternId; strength: ArtStrengthId };
export const DEFAULT_ART: Art = { pattern: 'none', strength: 'faint' };
export const DEFAULT_FONTS: Fonts = { body: 'atkinson', heading: 'geist-mono' };

export type Look = {
	preset: PresetId;
	radius: Radius;
	fonts: Fonts;
	icons: IconSetId;
	art: Art;
	text: TextSizeId;
	day: Overrides;
	night: Overrides;
};

export const DEFAULT_LOOK: Look = {
	preset: 'classic',
	radius: 'soft',
	fonts: DEFAULT_FONTS,
	icons: 'lucide',
	art: DEFAULT_ART,
	text: 'normal',
	day: {},
	night: {}
};

const HEX = /^#[0-9a-fA-F]{6}$/;

// ---------------------------------------------------------------------------------------------
// Colour sums

type Rgb = [number, number, number];

function toRgb(hex: string): Rgb {
	return [
		parseInt(hex.slice(1, 3), 16),
		parseInt(hex.slice(3, 5), 16),
		parseInt(hex.slice(5, 7), 16)
	];
}

function toHex([r, g, b]: Rgb): string {
	return (
		'#' +
		[r, g, b]
			.map((n) =>
				Math.round(Math.min(255, Math.max(0, n)))
					.toString(16)
					.padStart(2, '0')
			)
			.join('')
	);
}

const toLinear = (n: number) => {
	const c = n / 255;
	return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (c: number) =>
	255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.max(c, 0) ** (1 / 2.4) - 0.055);

function luminance(hex: string): number {
	const [r, g, b] = toRgb(hex).map(toLinear);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// How different two colours are, from 1 (the same) to 21 (black on white): the WCAG measure. Text
// needs 4.5 to be comfortable, and 3 is the least that still counts as readable for big words.
export function contrast(a: string, b: string): number {
	const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (light + 0.05) / (dark + 0.05);
}

// A blend of two colours in plain sRGB, `share` of the first (used for the quiet text colour)
function mix(a: string, b: string, share: number): string {
	const [x, y] = [toRgb(a), toRgb(b)];
	return toHex([0, 1, 2].map((i) => x[i] * share + y[i] * (1 - share)) as Rgb);
}

// The same blend CSS does with color-mix(in oklab, a share%, b), so we can check the contrast of
// the category text colours the way the browser will draw them
function mixOklab(a: string, b: string, share: number): string {
	const lab = (hex: string) => {
		const [r, g, bl] = toRgb(hex).map(toLinear);
		const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * bl);
		const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * bl);
		const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * bl);
		return [
			0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
			1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
			0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
		];
	};
	const [p, q] = [lab(a), lab(b)];
	const [L, A, B] = [0, 1, 2].map((i) => p[i] * share + q[i] * (1 - share));
	const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
	const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
	const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
	return toHex([
		fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
		fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
		fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
	]);
}

// ---------------------------------------------------------------------------------------------
// From a look to colours

// All thirteen colours for one mode: the club's own, then the ready-made scheme, then the member's
// own changes. The quiet text and the text on the accent follow the colours they sit with.
export function palette(look: Look, mode: Mode): Palette {
	const result: Palette = { ...DEFAULTS[mode] };
	const preset = PRESETS.find((p) => p.id === look.preset)?.[mode];
	if (preset) Object.assign(result, preset);
	const own = look[mode];
	for (const key of EDITABLE_KEYS) {
		const value = own[key];
		if (value) result[key] = value;
	}
	if (own.background || own.foreground) {
		result.mutedForeground = mix(result.foreground, result.background, 0.65);
	}
	if (own.primary) {
		const dark = '#0c0a09';
		const light = '#faf8f3';
		result.primaryForeground =
			contrast(own.primary, dark) >= contrast(own.primary, light) ? dark : light;
	}
	return result;
}

export type CheckLevel = 'good' | 'fair' | 'low';
export type Check = {
	id: string;
	label: string;
	ratio: number;
	level: CheckLevel;
	// A check that must pass for the look to be saved: without it the page can't be read
	required: boolean;
};

const level = (ratio: number): CheckLevel => (ratio >= 4.5 ? 'good' : ratio >= 3 ? 'fair' : 'low');

// How readable a palette is. "good" is 4.5 or more, "fair" is 3 or more (fine for big words and
// icons), "low" is under 3. The first three must reach "fair" or the look is not allowed.
export function checks(p: Palette): Check[] {
	const make = (id: string, label: string, a: string, b: string, required = false): Check => {
		const ratio = contrast(a, b);
		return { id, label, ratio, level: level(ratio), required };
	};
	return [
		make('text', 'Text on the page', p.foreground, p.background, true),
		make('muted', 'Quiet text on the page', p.mutedForeground, p.background, true),
		make('button', 'Words on the accent', p.primaryForeground, p.primary, true),
		make('accent', 'Accent as words on the page', p.primary, p.background),
		make('warning', 'Warning on the page', p.destructive, p.background),
		...CAT_KEYS.map((key) =>
			make(
				`cat-${key}`,
				`${COLOUR_LABELS[key].label} words on the page`,
				mixOklab(p[key], p.foreground, 0.45),
				p.background
			)
		)
	];
}

// Is every required check at least "fair"?
export const isReadable = (p: Palette): boolean =>
	checks(p).every((check) => !check.required || check.level !== 'low');

// ---------------------------------------------------------------------------------------------
// Checking what comes from a form or the database

const isRadius = (value: unknown): value is Radius =>
	RADIUS_CHOICES.some((choice) => choice.id === value);

// A known pattern and strength; anything else is no pattern
function cleanArt(value: unknown): Art {
	const art = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
	const pattern = ART_PATTERNS.find((p) => p.id === art.pattern);
	const strength = ART_STRENGTHS.find((s) => s.id === art.strength);
	return { pattern: pattern?.id ?? 'none', strength: strength?.id ?? 'faint' };
}

// A known font; a heading-only font is not allowed for body text. Anything else is the club's own.
function cleanFont(value: unknown, role: keyof Fonts): string {
	const font = FONTS.find((f) => f.id === value);
	return font && (role === 'heading' || !font.headingOnly) ? font.id : DEFAULT_FONTS[role];
}

function cleanOverrides(value: unknown): Overrides {
	const input =
		typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
	const result: Overrides = {};
	for (const key of EDITABLE_KEYS) {
		const colour = input[key];
		if (typeof colour === 'string' && HEX.test(colour)) result[key] = colour.toLowerCase();
	}
	return result;
}

// Makes anything into a valid look: an unknown scheme becomes Classic, only six-digit colours for
// the known names are kept, and a mode whose colours would be hard to read goes back to the plain
// scheme. This is what the server runs on everything it stores and sends.
export function cleanLook(value: unknown): Look {
	const input =
		typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
	const fonts =
		typeof input.fonts === 'object' && input.fonts !== null
			? (input.fonts as Record<string, unknown>)
			: {};
	const look: Look = {
		preset: PRESETS.some((p) => p.id === input.preset) ? String(input.preset) : 'classic',
		radius: isRadius(input.radius) ? input.radius : 'soft',
		fonts: {
			body: cleanFont(fonts.body, 'body'),
			heading: cleanFont(fonts.heading, 'heading')
		},
		icons: ICON_SETS.some((s) => s.id === input.icons) ? (input.icons as IconSetId) : 'lucide',
		art: cleanArt(input.art),
		text: TEXT_SIZES.some((t) => t.id === input.text) ? (input.text as TextSizeId) : 'normal',
		day: cleanOverrides(input.day),
		night: cleanOverrides(input.night)
	};
	for (const mode of ['day', 'night'] as const) {
		if (!isReadable(palette(look, mode))) look[mode] = {};
	}
	return look;
}

export const isDefaultLook = (look: Look): boolean =>
	look.preset === 'classic' &&
	look.radius === 'soft' &&
	look.fonts.body === DEFAULT_FONTS.body &&
	look.fonts.heading === DEFAULT_FONTS.heading &&
	look.icons === 'lucide' &&
	look.art.pattern === 'none' &&
	look.art.strength === 'faint' &&
	look.text === 'normal' &&
	Object.keys(look.day).length === 0 &&
	Object.keys(look.night).length === 0;

// ---------------------------------------------------------------------------------------------
// From a look to CSS variables

// What the page needs to wear a look: for day and for night, only the variables that differ from
// the club's own (so the club look sets nothing), the corner size, the fonts, the icon set and the background art. The browser keeps this copy
// so it can be put on before the page is drawn (see src/app.html).
export type Compiled = {
	day: Record<string, string>;
	night: Record<string, string>;
	radius?: string;
	fonts?: Record<string, string>;
	icons?: IconSetId;
	textSize?: string;
	art?: { pattern: ArtPatternId; strength: string };
};

export function compileLook(look: Look): Compiled {
	const result: Compiled = { day: {}, night: {} };
	for (const mode of ['day', 'night'] as const) {
		const p = palette(look, mode);
		for (const key of [...BASE_KEYS, ...CAT_KEYS]) {
			if (p[key] !== DEFAULTS[mode][key]) result[mode][VARIABLE[key]] = p[key];
		}
	}
	const radius = RADIUS_CHOICES.find((choice) => choice.id === look.radius);
	if (radius && radius.id !== 'soft') result.radius = radius.value;
	const fonts: Record<string, string> = {};
	const body = FONTS.find((f) => f.id === look.fonts.body);
	const heading = FONTS.find((f) => f.id === look.fonts.heading);
	if (body && body.id !== DEFAULT_FONTS.body) fonts['--font-sans'] = body.stack;
	if (heading && heading.id !== DEFAULT_FONTS.heading) fonts['--font-heading'] = heading.stack;
	if (Object.keys(fonts).length > 0) result.fonts = fonts;
	if (look.icons !== 'lucide') result.icons = look.icons;
	const text = TEXT_SIZES.find((t) => t.id === look.text);
	if (text && text.id !== 'normal') result.textSize = text.value;
	if (look.art.pattern !== 'none') {
		const strength = ART_STRENGTHS.find((s) => s.id === look.art.strength);
		result.art = { pattern: look.art.pattern, strength: strength?.amount ?? '6%' };
	}
	return result;
}
