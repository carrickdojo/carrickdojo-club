// The sound library page for people who manage it (Sound curators): add a sound, edit its words,
// remove it, look at reported sounds, and manage the groups. Every action checks the role itself,
// because an action runs on its own, not only after the layout.
import { fail } from '@sveltejs/kit';
import { formText } from '#lib/server/helpers.ts';
import { requireSoundManager } from '#lib/server/rules.ts';
import {
	addGroup,
	addSound,
	clearReport,
	deleteGroup,
	libraryBytes,
	listGroups,
	listManaged,
	popularTags,
	removeSound,
	renameGroup,
	soundsReady,
	updateSound,
	type Fields
} from '#lib/server/sounds.ts';
import { LIBRARY_MAX_SECONDS, MAX_LIBRARY_BYTES, MAX_UPLOAD_BYTES } from '#lib/sound-library.ts';
import type { Actions, PageServerLoad } from './$types';

// Text from a form box, trimmed, with control characters (such as new lines) turned into spaces
const clean = (data: FormData, key: string): string =>
	[...formText(data, key)]
		.map((letter) => (letter.charCodeAt(0) < 32 || letter.charCodeAt(0) === 127 ? ' ' : letter))
		.join('')
		.trim();

// The words about a sound, from the form
const fieldsFrom = (data: FormData): Fields => ({
	title: clean(data, 'title'),
	description: clean(data, 'description'),
	category: clean(data, 'category'),
	licence: clean(data, 'licence'),
	credit: clean(data, 'credit'),
	// Tags may use commas, so new lines are kept as separators here
	tags: formText(data, 'tags')
});

export const load: PageServerLoad = async ({ locals }) => {
	await requireSoundManager(locals.user);
	// The questions don't depend on each other, so the database is asked all at once
	const [sounds, groups, tags, usedBytes] = await Promise.all([
		listManaged(),
		listGroups(),
		popularTags(60),
		libraryBytes()
	]);
	return {
		ready: soundsReady(),
		sounds,
		groups,
		tags,
		usedBytes,
		maxBytes: MAX_LIBRARY_BYTES,
		maxUploadBytes: MAX_UPLOAD_BYTES,
		maxSeconds: LIBRARY_MAX_SECONDS
	};
};

export const actions = {
	add: async ({ request, locals }) => {
		const user = await requireSoundManager(locals.user);
		const data = await request.formData();
		const file = data.get('file');
		if (!(file instanceof File)) return fail(400, { error: 'Choose a file.' });
		// The tick box is the safeguarding reminder: sounds are effects and music, never a recording
		// of a person's voice
		if (data.get('safe') !== 'yes')
			return fail(400, { error: 'Tick the box to say this is not a recording of a person.' });
		const result = await addSound(user.id, file, fieldsFrom(data));
		if ('error' in result) return fail(400, { error: result.error });
		return { added: result.sound.title };
	},

	edit: async ({ request, locals }) => {
		await requireSoundManager(locals.user);
		const data = await request.formData();
		const error = await updateSound(formText(data, 'id'), fieldsFrom(data));
		return error ? fail(400, { error }) : { saved: clean(data, 'title') };
	},

	remove: async ({ request, locals }) => {
		await requireSoundManager(locals.user);
		const removed = await removeSound(formText(await request.formData(), 'id'));
		if (!removed)
			return fail(400, { error: 'That sound is not there, or it is built into the site.' });
		return { removed: true };
	},

	// A curator looked at a reported sound and it is fine
	clearReport: async ({ request, locals }) => {
		await requireSoundManager(locals.user);
		await clearReport(formText(await request.formData(), 'id'));
		return { cleared: true };
	},

	addGroup: async ({ request, locals }) => {
		await requireSoundManager(locals.user);
		const error = await addGroup(clean(await request.formData(), 'label'));
		return error ? fail(400, { error }) : { groupAdded: true };
	},

	renameGroup: async ({ request, locals }) => {
		await requireSoundManager(locals.user);
		const data = await request.formData();
		const error = await renameGroup(clean(data, 'id'), clean(data, 'label'));
		return error ? fail(400, { error }) : { groupSaved: true };
	},

	deleteGroup: async ({ request, locals }) => {
		await requireSoundManager(locals.user);
		const error = await deleteGroup(clean(await request.formData(), 'id'));
		return error ? fail(400, { error }) : { groupRemoved: true };
	}
} satisfies Actions;
