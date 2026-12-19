// The front-matter settings of a page, grouped for the Details tab of the review screen. For each
// one it says whether a change to it counts as an edit (is part of the review fingerprint) and who
// should be allowed to change it. The "who" column is the plan and is NOT enforced yet: the Details
// tab is read-only for now. Every key in KEYS (src/lib/content.ts) should appear here once.

export interface FieldRule {
	// The name in the page's front matter
	key: string;
	// True if changing it sends the page back to review
	fingerprint: boolean;
	// Who is meant to change it
	control: string;
}

export interface FieldGroup {
	name: string;
	fields: FieldRule[];
}

const APPROVER_OR_EDITOR = 'Approver or editor';
const APPROVER = 'Approver';
const WEBMASTER = 'Webmaster only';
const SITE = 'The site (not set by hand)';

export const FIELD_GROUPS: FieldGroup[] = [
	{
		name: 'The text',
		fields: [{ key: 'body', fingerprint: true, control: APPROVER_OR_EDITOR }]
	},
	{
		name: 'How the page is shown',
		fields: [
			{ key: 'title', fingerprint: false, control: APPROVER_OR_EDITOR },
			{ key: 'description', fingerprint: false, control: APPROVER_OR_EDITOR },
			{ key: 'menuTitle', fingerprint: false, control: APPROVER_OR_EDITOR },
			{ key: 'order', fingerprint: false, control: APPROVER_OR_EDITOR },
			{ key: 'level', fingerprint: false, control: APPROVER_OR_EDITOR },
			{ key: 'icon', fingerprint: false, control: APPROVER_OR_EDITOR },
			{ key: 'tags', fingerprint: false, control: APPROVER_OR_EDITOR },
			{ key: 'related', fingerprint: false, control: APPROVER_OR_EDITOR },
			{ key: 'replacedBy', fingerprint: false, control: APPROVER }
		]
	},
	{
		name: 'When it needs a new review',
		fields: [
			{ key: 'volatility', fingerprint: false, control: APPROVER },
			{ key: 'tracks', fingerprint: false, control: APPROVER },
			{ key: 'appliesTo', fingerprint: false, control: APPROVER }
		]
	},
	{
		name: 'Pictures and where the text comes from',
		fields: [
			{ key: 'image', fingerprint: true, control: APPROVER },
			{ key: 'imageAlt', fingerprint: true, control: APPROVER },
			{ key: 'source', fingerprint: true, control: APPROVER },
			{ key: 'license', fingerprint: true, control: APPROVER },
			{ key: 'citation', fingerprint: true, control: APPROVER },
			{ key: 'permission', fingerprint: true, control: APPROVER },
			{ key: 'author', fingerprint: true, control: APPROVER },
			{ key: 'assisted', fingerprint: true, control: APPROVER }
		]
	},
	{
		name: 'Who reviews it, and whether it is live',
		fields: [
			{ key: 'approver', fingerprint: true, control: WEBMASTER },
			{ key: 'audience', fingerprint: true, control: WEBMASTER },
			{ key: 'published', fingerprint: true, control: WEBMASTER },
			{ key: 'language', fingerprint: true, control: WEBMASTER },
			{ key: 'kind', fingerprint: true, control: WEBMASTER },
			{ key: 'code', fingerprint: true, control: WEBMASTER },
			{ key: 'topic', fingerprint: true, control: WEBMASTER }
		]
	},
	{
		name: 'Kept by the site',
		fields: [
			{ key: 'status', fingerprint: false, control: SITE },
			{ key: 'created', fingerprint: false, control: SITE },
			{ key: 'updated', fingerprint: false, control: SITE },
			{ key: 'revisions', fingerprint: false, control: SITE }
		]
	}
];

// A value as plain text for the Details tab. A setting the page doesn't have shows as "not set".
function show(value: unknown): string {
	if (value === undefined || value === null || value === '') return 'not set';
	if (Array.isArray(value)) return value.length === 0 ? 'not set' : value.join(', ');
	if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
		return String(value);
	}
	return JSON.stringify(value);
}

export interface DetailRow extends FieldRule {
	value: string;
}

export interface DetailGroup {
	name: string;
	rows: DetailRow[];
}

// The groups above with this page's value for each setting
export function pageDetails(page: object): DetailGroup[] {
	const values = page as Record<string, unknown>;
	return FIELD_GROUPS.map((group) => ({
		name: group.name,
		rows: group.fields.map((field) => ({
			...field,
			value: field.key === 'body' ? 'see the Page tab' : show(values[field.key])
		}))
	}));
}
