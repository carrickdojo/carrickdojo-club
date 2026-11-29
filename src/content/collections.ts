// Folders in src/content/ that hold plain Markdown pages. Each one is a "collection".
// 'pages': a landing page at /<slug> and a page for each file at /<slug>/<file>.
// 'blocks': sections shown on the front page, in order. They have no addresses of their own.
// To add one, see the docs page "Content collections".
export const collections = [
	{
		slug: 'safeguarding',
		title: 'Safeguarding',
		kind: 'pages',
		description: 'How CarrickDojo keeps children safe.'
	},
	{
		slug: 'charter',
		title: 'Charter',
		kind: 'pages',
		description: 'The CoderDojo Charter and how CarrickDojo follows it.'
	},
	{
		slug: 'home',
		title: 'Front page',
		kind: 'blocks',
		description: 'The sections of the front page.'
	}
] as const;
