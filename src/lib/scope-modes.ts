// The ways the picture of the sound (the visualizer) can be drawn.
export type ScopeMode = 'bars' | 'mirror' | 'wave' | 'rolling' | 'off';
export const SCOPE_MODES: { id: ScopeMode; label: string; help: string }[] = [
	{ id: 'bars', label: 'Bars', help: 'Low sounds on the left, high sounds on the right.' },
	{ id: 'mirror', label: 'Mirror', help: 'The same bars, growing up and down from the middle.' },
	{ id: 'wave', label: 'Wave', help: 'The shape of the sound, as it moves the speaker.' },
	{
		id: 'rolling',
		label: 'Rolling',
		help: 'A picture that rolls along: bright where it is loud.'
	},
	{ id: 'off', label: 'Off', help: 'Hide the picture and keep the level meters.' }
];
