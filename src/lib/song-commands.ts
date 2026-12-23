// What Song Maker can do, as one list. The menu bar (File, Edit ...), the search box (Ctrl+K) and the
// list of keyboard shortcuts are all made from it, so they always agree. Song Maker builds the list
// (it knows what is on, what is off and what each thing does); this file has the shape and the
// shortcuts that are added with the tinykeys library.
import type { IconName } from '#lib/icons/lucide.ts';

export const SONG_MENUS: { id: SongMenuId; icon: IconName }[] = [
	{ id: 'File', icon: 'folder' },
	{ id: 'Edit', icon: 'pencil' },
	{ id: 'Track', icon: 'layers' },
	{ id: 'Play', icon: 'play' },
	{ id: 'View', icon: 'eye' },
	{ id: 'Help', icon: 'circle-help' }
];
export type SongMenuId = 'File' | 'Edit' | 'Track' | 'Play' | 'View' | 'Help';

export type SongCommand = {
	id: string;
	menu: SongMenuId;
	label: string;
	icon?: IconName;
	// The shortcut as people read it, for example "Ctrl+S" (nothing here makes it work: see SONG_BINDINGS)
	keys?: string;
	run: () => void;
	// Greyed out, and not found by the shortcut either
	off?: boolean;
	// Only for things that are on or off: a tick in the menu
	checked?: boolean;
	// A line above it in the menu
	divider?: boolean;
	// Words that help the search box find it
	words?: string;
};

// The shortcuts added with tinykeys, by command id. "$mod" is Ctrl (Cmd on a Mac). Single letters only
// work when nothing else is being typed into. Space, Home, Ctrl+S, Ctrl+Z and Ctrl+Y are handled by
// the page itself, so they are not here.
export const SONG_BINDINGS: Record<string, string> = {
	'$mod+k': 'palette',
	'Shift+?': 'shortcuts',
	'?': 'shortcuts',
	l: 'loop',
	c: 'click',
	t: 'tap',
	m: 'mute-track',
	s: 'solo-track',
	'Shift+M': 'mute-all',
	BracketLeft: 'slower',
	BracketRight: 'faster',
	'Shift+BracketLeft': 'much-slower',
	'Shift+BracketRight': 'much-faster',
	'Alt+KeyI': 'import',
	'Alt+KeyW': 'download-wav'
};

// The tempos in the quick list: a name for the feel, and where it usually sits
export const TEMPO_PRESETS: { label: string; bpm: number }[] = [
	{ label: 'Ballad', bpm: 70 },
	{ label: 'Hip-hop', bpm: 90 },
	{ label: 'Walking pace', bpm: 100 },
	{ label: 'Pop', bpm: 110 },
	{ label: 'House', bpm: 124 },
	{ label: 'Dance', bpm: 140 },
	{ label: 'Drum and bass', bpm: 174 }
];
