// The sidebar for signed-in members, as data: coloured categories (like Scratch's), each with items,
// and some with sub-categories. To add a tool, add one item to a category below: an id, a title, an
// icon name (see NavIcon.svelte), the route and, if only some members should see it, `need`. Nothing
// else has to change. The server works out what a member may see; this only decides what is shown, and
// every page still checks the member's roles itself. It holds no secrets.
import type { RouteId } from '$app/types';

export type IconKey =
	| 'user'
	| 'smile'
	| 'award'
	| 'trophy'
	| 'chart'
	| 'palette'
	| 'folder'
	| 'grid'
	| 'globe'
	| 'image'
	| 'images'
	| 'graduation'
	| 'keyboard'
	| 'terminal'
	| 'book'
	| 'calendar'
	| 'medal'
	| 'inbox'
	| 'presentation'
	| 'users'
	| 'scroll'
	| 'shield'
	| 'compass'
	| 'clipboard'
	| 'send'
	| 'clock'
	| 'volume'
	| 'lightbulb';

// What a member needs to see an item: the first four are the sidebar's old role flags
export type Need =
	'award' | 'review' | 'publish' | 'staff' | 'curator' | 'sounds' | 'sound-curator';

// A route with no parameters, or the one with a parameter that the Learn guides use
export type NavRoute = Exclude<RouteId, `${string}[${string}`> | '/(public)/learn/[...slug]';

export type NavItem = {
	id: string;
	title: string;
	icon: IconKey;
	route: NavRoute;
	// Opens the Projects page with the new project panel for this kind already open
	newKind?: 'pixel' | 'html' | 'python' | 'sound' | 'beat' | 'song';
	// Also current on the pages inside it (such as the page for one project)
	nested?: boolean;
	need?: Need;
};
export type NavGroup = { title?: string; items: NavItem[] };

// The colour of a category is a theme token of the same name in src/routes/layout.css (`cat-me` and so on)
export type ColourId =
	'me' | 'make' | 'learn' | 'sessions' | 'mentor' | 'club' | 'yellow' | 'recent';
export type NavCategory = {
	id: string;
	title: string;
	icon: IconKey;
	colour: ColourId;
	groups: NavGroup[];
};

// The classes are written out in full so Tailwind can find them, and they use the `cat-*` theme tokens
// from src/routes/layout.css, so a theme can recolour the whole sidebar and header at once. `dot` is
// the round button (a mid-tone with black on top reads on both themes), `text` words and icons,
// `edge` the coloured line down the left of a category, `soft` a pale wash, `line` a link's underline
// and `link` its hover and current colour.
export const COLOURS: Record<
	ColourId,
	{
		dot: string;
		text: string;
		edge: string;
		soft: string;
		fill: string;
		pill: string;
		ring: string;
		line: string;
		link: string;
		quiet: string;
	}
> = {
	me: {
		dot: 'bg-cat-me text-black',
		text: 'text-cat-me-text',
		edge: 'border-l-cat-me',
		soft: 'bg-cat-me/15',
		fill: 'bg-cat-me',
		pill: 'has-checked:bg-cat-me has-checked:text-black has-checked:border-cat-me',
		ring: 'ring-cat-me',
		line: 'after:bg-cat-me',
		link: 'hover:text-cat-me-text aria-[current=page]:text-cat-me-text',
		quiet:
			'bg-cat-me/15 text-cat-me-text ring-1 ring-inset ring-cat-me/50 hover:bg-cat-me hover:text-black focus-visible:bg-cat-me focus-visible:text-black'
	},
	make: {
		dot: 'bg-cat-make text-black',
		text: 'text-cat-make-text',
		edge: 'border-l-cat-make',
		soft: 'bg-cat-make/15',
		fill: 'bg-cat-make',
		pill: 'has-checked:bg-cat-make has-checked:text-black has-checked:border-cat-make',
		ring: 'ring-cat-make',
		line: 'after:bg-cat-make',
		link: 'hover:text-cat-make-text aria-[current=page]:text-cat-make-text',
		quiet:
			'bg-cat-make/15 text-cat-make-text ring-1 ring-inset ring-cat-make/50 hover:bg-cat-make hover:text-black focus-visible:bg-cat-make focus-visible:text-black'
	},
	learn: {
		dot: 'bg-cat-learn text-black',
		text: 'text-cat-learn-text',
		edge: 'border-l-cat-learn',
		soft: 'bg-cat-learn/15',
		fill: 'bg-cat-learn',
		pill: 'has-checked:bg-cat-learn has-checked:text-black has-checked:border-cat-learn',
		ring: 'ring-cat-learn',
		line: 'after:bg-cat-learn',
		link: 'hover:text-cat-learn-text aria-[current=page]:text-cat-learn-text',
		quiet:
			'bg-cat-learn/15 text-cat-learn-text ring-1 ring-inset ring-cat-learn/50 hover:bg-cat-learn hover:text-black focus-visible:bg-cat-learn focus-visible:text-black'
	},
	sessions: {
		dot: 'bg-cat-sessions text-black',
		text: 'text-cat-sessions-text',
		edge: 'border-l-cat-sessions',
		soft: 'bg-cat-sessions/15',
		fill: 'bg-cat-sessions',
		pill: 'has-checked:bg-cat-sessions has-checked:text-black has-checked:border-cat-sessions',
		ring: 'ring-cat-sessions',
		line: 'after:bg-cat-sessions',
		link: 'hover:text-cat-sessions-text aria-[current=page]:text-cat-sessions-text',
		quiet:
			'bg-cat-sessions/15 text-cat-sessions-text ring-1 ring-inset ring-cat-sessions/50 hover:bg-cat-sessions hover:text-black focus-visible:bg-cat-sessions focus-visible:text-black'
	},
	mentor: {
		dot: 'bg-cat-mentor text-black',
		text: 'text-cat-mentor-text',
		edge: 'border-l-cat-mentor',
		soft: 'bg-cat-mentor/15',
		fill: 'bg-cat-mentor',
		pill: 'has-checked:bg-cat-mentor has-checked:text-black has-checked:border-cat-mentor',
		ring: 'ring-cat-mentor',
		line: 'after:bg-cat-mentor',
		link: 'hover:text-cat-mentor-text aria-[current=page]:text-cat-mentor-text',
		quiet:
			'bg-cat-mentor/15 text-cat-mentor-text ring-1 ring-inset ring-cat-mentor/50 hover:bg-cat-mentor hover:text-black focus-visible:bg-cat-mentor focus-visible:text-black'
	},
	club: {
		dot: 'bg-cat-club text-black',
		text: 'text-cat-club-text',
		edge: 'border-l-cat-club',
		soft: 'bg-cat-club/15',
		fill: 'bg-cat-club',
		pill: 'has-checked:bg-cat-club has-checked:text-black has-checked:border-cat-club',
		ring: 'ring-cat-club',
		line: 'after:bg-cat-club',
		link: 'hover:text-cat-club-text aria-[current=page]:text-cat-club-text',
		quiet:
			'bg-cat-club/15 text-cat-club-text ring-1 ring-inset ring-cat-club/50 hover:bg-cat-club hover:text-black focus-visible:bg-cat-club focus-visible:text-black'
	},
	yellow: {
		dot: 'bg-cat-yellow text-black',
		text: 'text-cat-yellow-text',
		edge: 'border-l-cat-yellow',
		soft: 'bg-cat-yellow/15',
		fill: 'bg-cat-yellow',
		pill: 'has-checked:bg-cat-yellow has-checked:text-black has-checked:border-cat-yellow',
		ring: 'ring-cat-yellow',
		line: 'after:bg-cat-yellow',
		link: 'hover:text-cat-yellow-text aria-[current=page]:text-cat-yellow-text',
		quiet:
			'bg-cat-yellow/15 text-cat-yellow-text ring-1 ring-inset ring-cat-yellow/50 hover:bg-cat-yellow hover:text-black focus-visible:bg-cat-yellow focus-visible:text-black'
	},
	recent: {
		dot: 'bg-cat-recent text-black',
		text: 'text-cat-recent-text',
		edge: 'border-l-cat-recent',
		soft: 'bg-cat-recent/15',
		fill: 'bg-cat-recent',
		pill: 'has-checked:bg-cat-recent has-checked:text-black has-checked:border-cat-recent',
		ring: 'ring-cat-recent',
		line: 'after:bg-cat-recent',
		link: 'hover:text-cat-recent-text aria-[current=page]:text-cat-recent-text',
		quiet:
			'bg-cat-recent/15 text-cat-recent-text ring-1 ring-inset ring-cat-recent/50 hover:bg-cat-recent hover:text-black focus-visible:bg-cat-recent focus-visible:text-black'
	}
};

export const NAV: NavCategory[] = [
	{
		id: 'me',
		title: 'Me',
		icon: 'user',
		colour: 'me',
		groups: [
			{
				items: [
					{ id: 'profile', title: 'Profile', icon: 'user', route: '/(member)/mise' },
					{ id: 'avatar', title: 'Avatar', icon: 'smile', route: '/(member)/avatar' },
					{ id: 'belts', title: 'Belts', icon: 'award', route: '/(member)/mise/belts' },
					{
						id: 'achievements',
						title: 'Achievements',
						icon: 'trophy',
						route: '/(member)/mise/achievements'
					},
					{ id: 'stats', title: 'My stats', icon: 'chart', route: '/(member)/mise/stats' }
				]
			}
		]
	},
	{
		id: 'make',
		title: 'Make',
		icon: 'palette',
		colour: 'make',
		groups: [
			{
				items: [
					{
						id: 'projects',
						title: 'Projects',
						icon: 'folder',
						route: '/(member)/projects',
						nested: true
					},
					{
						id: 'pixel-art',
						title: 'Pixel art',
						icon: 'grid',
						route: '/(member)/projects',
						newKind: 'pixel'
					},
					{
						id: 'web-page',
						title: 'Web page',
						icon: 'globe',
						route: '/(member)/projects',
						newKind: 'html'
					},
					{
						id: 'python',
						title: 'Python',
						icon: 'terminal',
						route: '/(member)/projects',
						newKind: 'python'
					},
					{
						id: 'sound-effects',
						title: 'Sound effects',
						icon: 'volume',
						route: '/(member)/projects',
						newKind: 'sound'
					},
					{
						id: 'beat-maker',
						title: 'Beat maker',
						icon: 'volume',
						route: '/(member)/projects',
						newKind: 'beat'
					},
					{
						id: 'song-forge',
						title: 'Song Maker',
						icon: 'volume',
						route: '/(member)/projects',
						newKind: 'song'
					},
					{
						id: 'sound-library',
						title: 'Sound library',
						icon: 'volume',
						route: '/(member)/sound-library'
					},
					{
						id: 'images',
						title: 'Images',
						icon: 'image',
						route: '/(member)/images',
						nested: true
					}
				]
			}
		]
	},
	{
		id: 'learn',
		title: 'Learn',
		icon: 'graduation',
		colour: 'learn',
		groups: [
			{
				items: [
					{
						id: 'typing',
						title: 'Typing',
						icon: 'keyboard',
						route: '/(member)/typing',
						nested: true
					},
					{
						id: 'terminal',
						title: 'Terminal',
						icon: 'terminal',
						route: '/(public)/terminal-simulator'
					},
					{
						id: 'python-challenges',
						title: 'Python challenges',
						icon: 'terminal',
						route: '/(public)/python-challenges'
					},
					{
						id: 'sound-lab',
						title: 'Sound lab',
						icon: 'lightbulb',
						route: '/(public)/sound-lab'
					},
					{
						id: 'sound-challenges',
						title: 'Sound challenges',
						icon: 'volume',
						route: '/(public)/sound-challenges'
					},
					{ id: 'guides', title: 'Guides', icon: 'book', route: '/(public)/learn/[...slug]' },
					{ id: 'courses', title: 'Courses', icon: 'graduation', route: '/(public)/courses' }
				]
			}
		]
	},
	{
		id: 'sessions',
		title: 'Sessions',
		icon: 'calendar',
		colour: 'sessions',
		groups: [
			{
				items: [
					{ id: 'sessions', title: 'Sessions', icon: 'calendar', route: '/(member)/sessions' }
				]
			}
		]
	},
	{
		id: 'mentor',
		title: 'Mentor',
		icon: 'medal',
		colour: 'mentor',
		groups: [
			{
				items: [
					{
						id: 'award',
						title: 'Award',
						icon: 'medal',
						route: '/(member)/mentor/award',
						nested: true,
						need: 'award'
					},
					{
						id: 'handed-in',
						title: 'Handed in',
						icon: 'inbox',
						route: '/(member)/mentor/submissions',
						nested: true,
						need: 'award'
					},
					{
						id: 'present',
						title: 'Present',
						icon: 'presentation',
						route: '/(member)/mentor/present',
						nested: true,
						need: 'award'
					}
				]
			}
		]
	},
	{
		id: 'club',
		title: 'Club',
		icon: 'users',
		colour: 'club',
		groups: [
			{
				title: 'About the club',
				items: [
					{ id: 'charter', title: 'Charter', icon: 'scroll', route: '/(public)/charter' },
					{
						id: 'safeguarding',
						title: 'Safeguarding',
						icon: 'shield',
						route: '/(public)/safeguarding',
						nested: true
					},
					{
						id: 'our-approach',
						title: 'Our approach',
						icon: 'compass',
						route: '/(public)/our-approach'
					}
				]
			},
			{
				title: 'Reviewing',
				items: [
					{
						id: 'review',
						title: 'Review',
						icon: 'clipboard',
						route: '/(member)/review',
						nested: true,
						need: 'review'
					}
				]
			},
			{
				title: 'Sounds',
				items: [
					{
						id: 'review-sounds',
						title: 'Review sounds',
						icon: 'volume',
						route: '/(member)/sound-library/review',
						nested: true,
						need: 'sounds'
					},
					{
						id: 'manage-sounds',
						title: 'Manage sounds',
						icon: 'volume',
						route: '/(member)/sound-library/manage',
						nested: true,
						need: 'sound-curator'
					}
				]
			},
			{
				title: 'Publishing',
				items: [
					{
						id: 'publish',
						title: 'Publish',
						icon: 'send',
						route: '/(member)/publish',
						nested: true,
						need: 'publish'
					}
				]
			},
			{
				title: 'Pictures',
				items: [
					{
						id: 'manage-pictures',
						title: 'Manage pictures',
						icon: 'images',
						route: '/(member)/images/manage',
						nested: true,
						need: 'curator'
					}
				]
			},
			{
				title: 'Members',
				items: [
					{
						id: 'all-avatars',
						title: 'All avatars',
						icon: 'shield',
						route: '/(member)/staff/avatars',
						nested: true,
						need: 'staff'
					}
				]
			}
		]
	}
];

// The Recent row has its own look: a clock on stone
export const RECENT: { id: string; title: string; icon: IconKey; colour: ColourId } = {
	id: 'recent',
	title: 'Recent',
	icon: 'clock',
	colour: 'recent'
};

export type Flags = {
	canAward: boolean;
	canReview: boolean;
	canPublish: boolean;
	isStaff: boolean;
	canManageImages: boolean;
	canReviewSounds: boolean;
	canManageSounds: boolean;
};

const allowed = (need: Need | undefined, flags: Flags): boolean =>
	need === undefined ||
	(need === 'award' && flags.canAward) ||
	(need === 'review' && flags.canReview) ||
	(need === 'publish' && flags.canPublish) ||
	(need === 'staff' && flags.isStaff) ||
	(need === 'curator' && flags.canManageImages) ||
	(need === 'sounds' && flags.canReviewSounds) ||
	(need === 'sound-curator' && flags.canManageSounds);

// The categories this member sees: items they lack the role for are left out, and so are groups and
// categories left empty. (Nothing here is a security check: each page checks the roles again.)
export function visibleNav(flags: Flags, nav: NavCategory[] = NAV): NavCategory[] {
	return nav
		.map((category) => ({
			...category,
			groups: category.groups
				.map((group) => ({
					...group,
					items: group.items.filter((item) => allowed(item.need, flags))
				}))
				.filter((group) => group.items.length > 0)
		}))
		.filter((category) => category.groups.length > 0);
}

export const itemsOf = (category: NavCategory): NavItem[] =>
	category.groups.flatMap((group) => group.items);

// Which item is the current page? `routeId` is the page's route and `asked` the `new` value in the
// address (the kind of project the panel was opened for). An item with a kind is current only for that
// kind; its sibling on the same route only when no kind was asked for.
export function currentItem(
	categories: NavCategory[],
	routeId: string | null,
	asked: string | null
): NavItem | undefined {
	if (!routeId) return undefined;
	const items = categories.flatMap(itemsOf);
	const onRoute = (item: NavItem) =>
		routeId === item.route || (item.nested === true && routeId.startsWith(item.route + '/'));
	const withKind = items.filter((item) => item.newKind && onRoute(item));
	const kind = withKind.find((item) => item.newKind === asked);
	if (kind) return kind;
	return items.find((item) => !item.newKind && onRoute(item));
}

// Puts an item first in the list of recent ones, without repeats, keeping at most `max`
export function addRecent(list: string[], id: string, max = 5): string[] {
	return [id, ...list.filter((other) => other !== id)].slice(0, max);
}

// Makes anything read from the browser into a list of ids of items that exist
export function cleanRecent(value: unknown, nav: NavCategory[] = NAV): string[] {
	const known = new Set(nav.flatMap(itemsOf).map((item) => item.id));
	return Array.isArray(value)
		? value.filter((id): id is string => typeof id === 'string' && known.has(id)).slice(0, 5)
		: [];
}

// The category an item is in
export function categoryOf(id: string, nav: NavCategory[] = NAV): NavCategory | undefined {
	return nav.find((category) => itemsOf(category).some((item) => item.id === id));
}
