// The contact form's rules, shared by the page (to show the right boxes) and the server (to check
// what was sent). It holds no secrets. The email addresses the messages go to are in
// `src/lib/server/contact.ts`.

// Where the messages for most topics go. Shown on the page when the form can't send email.
export const HELLO_ADDRESS = 'hello@carrickdojo.com';

// The topics, in the order they are listed. `to` says which address gets the message.
export type TopicId =
	'question' | 'joining' | 'volunteering' | 'suggestion' | 'other' | 'website' | 'safeguarding';

export const TOPICS: { id: TopicId; label: string; to: 'hello' | 'webmaster' | 'safeguarding' }[] =
	[
		{ id: 'question', label: 'A question', to: 'hello' },
		{ id: 'joining', label: 'Joining the Dojo', to: 'hello' },
		{ id: 'volunteering', label: 'Volunteering or mentoring', to: 'hello' },
		{ id: 'suggestion', label: 'A suggestion', to: 'hello' },
		{ id: 'other', label: 'Something else', to: 'hello' },
		{ id: 'website', label: 'A problem with this website', to: 'webmaster' },
		{ id: 'safeguarding', label: 'Safeguarding: please contact me', to: 'safeguarding' }
	];

// How much each box may hold
export const LIMITS = { name: 60, email: 254, phone: 20, time: 60, page: 200, note: 300 };

// What the visitor typed, kept as text so the form can be shown again with it
export type ContactValues = {
	topic: string;
	name: string;
	email: string;
	phone: string;
	time: string;
	page: string;
	note: string;
	tick: boolean;
};

export const EMPTY_VALUES: ContactValues = {
	topic: '',
	name: '',
	email: '',
	phone: '',
	time: '',
	page: '',
	note: '',
	tick: false
};

// Takes out line breaks, tabs and other hidden characters, and trims the ends
function tidy(text: string, keepNewlines = false): string {
	let out = '';
	for (const character of text) {
		const code = character.charCodeAt(0);
		if (code === 10 || code === 13) out += keepNewlines ? '\n' : ' ';
		else if (code < 32 || code === 127) out += ' ';
		else out += character;
	}
	return keepNewlines ? out.replace(/\n{3,}/g, '\n\n').trim() : out.replace(/\s+/g, ' ').trim();
}

// Cleans what was sent (every value is shortened to its limit). The server checks the cleaned values.
export function cleanValues(raw: Record<string, string>): ContactValues {
	return {
		topic: tidy(raw.topic ?? ''),
		name: tidy(raw.name ?? '').slice(0, LIMITS.name),
		email: tidy(raw.email ?? '').slice(0, LIMITS.email),
		phone: tidy(raw.phone ?? '').slice(0, LIMITS.phone),
		time: tidy(raw.time ?? '').slice(0, LIMITS.time),
		page: tidy(raw.page ?? '').slice(0, LIMITS.page),
		note: tidy(raw.note ?? '', true).slice(0, LIMITS.note),
		tick: raw.tick === 'on'
	};
}

// Returns the first thing wrong, in words for the visitor, or undefined if it is fine
export function checkValues(values: ContactValues): string | undefined {
	const topic = TOPICS.find((item) => item.id === values.topic);
	if (!topic) return 'Please choose what this is about.';
	if (!values.email && !values.phone) return 'Please give an email address or a phone number.';
	if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
		return 'That email address does not look right.';
	// Only digits, spaces and the usual phone signs, so nothing odd gets into the email
	if (values.phone && !/^\+?[0-9 ()-]{6,20}$/.test(values.phone))
		return 'That phone number does not look right.';
	if (topic.id === 'safeguarding') return undefined;
	if (!values.note) return 'Please write a short note.';
	if (!values.tick) return 'Please tick the box to say there are no sensitive details.';
	return undefined;
}
