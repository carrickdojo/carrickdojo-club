// The look of each strand on My stats: a colour and (in StrandIcon.svelte) a picture, so the three
// strands are told apart by more than colour. The class names are written out in full so Tailwind can
// find them. Mid-tone fills with black text on top read well on both the day and the night theme.
export type StrandStyle = {
	// The colour of the strand's name and numbers
	text: string;
	// A filled bar, a ring, and a covered square on the map
	fill: string;
	stroke: string;
	cell: string;
	// The edge and the soft background of a strand's card
	border: string;
	tint: string;
};

const SKY: StrandStyle = {
	text: 'text-sky-700 dark:text-sky-300',
	fill: 'bg-sky-500',
	stroke: 'stroke-sky-500',
	cell: 'border-sky-400 bg-sky-400 text-black',
	border: 'border-sky-500/50',
	tint: 'bg-sky-500/10'
};
const VIOLET: StrandStyle = {
	text: 'text-violet-700 dark:text-violet-300',
	fill: 'bg-violet-500',
	stroke: 'stroke-violet-500',
	cell: 'border-violet-400 bg-violet-400 text-black',
	border: 'border-violet-500/50',
	tint: 'bg-violet-500/10'
};
const AMBER: StrandStyle = {
	text: 'text-amber-700 dark:text-amber-300',
	fill: 'bg-amber-500',
	stroke: 'stroke-amber-500',
	cell: 'border-amber-400 bg-amber-400 text-black',
	border: 'border-amber-500/50',
	tint: 'bg-amber-500/10'
};

const STYLES: Record<string, StrandStyle> = { '1': SKY, '2': VIOLET, '3': AMBER };

export const styleOf = (strand: string): StrandStyle => STYLES[strand] ?? SKY;
