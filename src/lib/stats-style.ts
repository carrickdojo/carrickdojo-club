// The look of each strand on My stats: a colour and (in StrandIcon.svelte) a picture, so the three
// strands are told apart by more than colour. The class names are written out in full so Tailwind can
// find them. They are the sidebar's category colours (Learn, Me and Sessions) from the theme, so a
// theme changes them too; fills with black text on top read well on the day and the night theme.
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
	text: 'text-cat-learn-text',
	fill: 'bg-cat-learn',
	stroke: 'stroke-cat-learn',
	cell: 'border-cat-learn bg-cat-learn text-black',
	border: 'border-cat-learn/50',
	tint: 'bg-cat-learn/10'
};
const VIOLET: StrandStyle = {
	text: 'text-cat-me-text',
	fill: 'bg-cat-me',
	stroke: 'stroke-cat-me',
	cell: 'border-cat-me bg-cat-me text-black',
	border: 'border-cat-me/50',
	tint: 'bg-cat-me/10'
};
const AMBER: StrandStyle = {
	text: 'text-cat-sessions-text',
	fill: 'bg-cat-sessions',
	stroke: 'stroke-cat-sessions',
	cell: 'border-cat-sessions bg-cat-sessions text-black',
	border: 'border-cat-sessions/50',
	tint: 'bg-cat-sessions/10'
};

const STYLES: Record<string, StrandStyle> = { '1': SKY, '2': VIOLET, '3': AMBER };

export const styleOf = (strand: string): StrandStyle => STYLES[strand] ?? SKY;
