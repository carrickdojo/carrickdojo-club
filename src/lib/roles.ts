// The roles a club member can hold. A person can hold several at once. This list is used by the
// server (checking and saving) and the browser (showing a badge), so it holds no secrets.
// To add a role later, add a line here. The database stores only the `id`.
export const ROLES = [
	{ id: 'ninja', label: 'Ninja' },
	{ id: 'ninja-mentor', label: 'Ninja mentor' },
	{ id: 'guardian', label: 'Guardian' },
	{ id: 'volunteer', label: 'Volunteer' },
	{ id: 'mentor', label: 'Mentor' },
	{ id: 'technical-mentor', label: 'Technical mentor' },
	{ id: 'committee', label: 'Committee' },
	{ id: 'safeguarding-officer', label: 'Safeguarding Officer' },
	{ id: 'reviewer', label: 'Reviewer' },
	// One role for each language of the typing texts (see TEXT_LANGUAGES in content-schema.ts). A
	// translator reviews the texts in that language only.
	{ id: 'translator-en', label: 'Translator (English)' },
	{ id: 'translator-ga', label: 'Translator (Irish)' },
	{ id: 'translator-fr', label: 'Translator (French)' },
	{ id: 'translator-uk', label: 'Translator (Ukrainian)' },
	{ id: 'champion', label: 'Champion' },
	{ id: 'webmaster', label: 'Webmaster' },
	{ id: 'image-curator', label: 'Image curator' },
	{ id: 'image-helper', label: 'Image helper' },
	{ id: 'sound-reviewer', label: 'Sound reviewer' },
	{ id: 'sound-curator', label: 'Sound curator' }
] as const;

export type RoleId = (typeof ROLES)[number]['id'];

// True if the text is the ID of a role on our list. The `value is RoleId` part tells TypeScript
// that after this check the text can be used as a role.
export function isRole(value: unknown): value is RoleId {
	return ROLES.some((role) => role.id === value);
}

// The words to show for a role, such as 'Technical mentor'
export function roleLabel(id: RoleId): string {
	return ROLES.find((role) => role.id === id)?.label ?? id;
}
