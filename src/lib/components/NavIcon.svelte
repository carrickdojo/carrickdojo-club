<script lang="ts">
	// The pictures for the sidebar: one name from `IconKey` in nav.ts becomes a line icon. They are
	// decoration (the words beside them carry the meaning), so screen readers skip them. To add a
	// picture, add its name to `IconKey` and a line to `icons` here.
	import AwardIcon from '@lucide/svelte/icons/award';
	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import CalendarDaysIcon from '@lucide/svelte/icons/calendar-days';
	import ChartColumnIcon from '@lucide/svelte/icons/chart-column';
	import ClipboardCheckIcon from '@lucide/svelte/icons/clipboard-check';
	import ClockIcon from '@lucide/svelte/icons/clock';
	import CompassIcon from '@lucide/svelte/icons/compass';
	import FolderIcon from '@lucide/svelte/icons/folder';
	import GlobeIcon from '@lucide/svelte/icons/globe';
	import Grid3x3Icon from '@lucide/svelte/icons/grid-3x3';
	import GraduationCapIcon from '@lucide/svelte/icons/graduation-cap';
	import ImageIcon from '@lucide/svelte/icons/image';
	import ImagesIcon from '@lucide/svelte/icons/images';
	import InboxIcon from '@lucide/svelte/icons/inbox';
	import KeyboardIcon from '@lucide/svelte/icons/keyboard';
	import MedalIcon from '@lucide/svelte/icons/medal';
	import PaletteIcon from '@lucide/svelte/icons/palette';
	import PresentationIcon from '@lucide/svelte/icons/presentation';
	import ScrollTextIcon from '@lucide/svelte/icons/scroll-text';
	import SendIcon from '@lucide/svelte/icons/send';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import SmileIcon from '@lucide/svelte/icons/smile';
	import TerminalIcon from '@lucide/svelte/icons/terminal';
	import TrophyIcon from '@lucide/svelte/icons/trophy';
	import UserIcon from '@lucide/svelte/icons/user';
	import UsersIcon from '@lucide/svelte/icons/users';
	import type { IconKey } from '#lib/nav.ts';

	const icons: Record<IconKey, typeof UserIcon> = {
		user: UserIcon,
		smile: SmileIcon,
		award: AwardIcon,
		trophy: TrophyIcon,
		chart: ChartColumnIcon,
		palette: PaletteIcon,
		folder: FolderIcon,
		grid: Grid3x3Icon,
		globe: GlobeIcon,
		image: ImageIcon,
		images: ImagesIcon,
		graduation: GraduationCapIcon,
		keyboard: KeyboardIcon,
		terminal: TerminalIcon,
		book: BookOpenIcon,
		calendar: CalendarDaysIcon,
		medal: MedalIcon,
		inbox: InboxIcon,
		presentation: PresentationIcon,
		users: UsersIcon,
		scroll: ScrollTextIcon,
		shield: ShieldCheckIcon,
		compass: CompassIcon,
		clipboard: ClipboardCheckIcon,
		send: SendIcon,
		clock: ClockIcon
	};

	let { name, class: className = 'size-4' }: { name: IconKey; class?: string } = $props();
	const Icon = $derived(icons[name]);
</script>

<Icon class={className} aria-hidden="true" />
