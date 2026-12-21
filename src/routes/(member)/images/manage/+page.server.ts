// The picture library page for people who manage it (Image curators): add a
// picture, edit its words, remove it, and manage the groups. Every action checks the role itself,
// because an action runs on its own, not only after the layout.
import { fail } from '@sveltejs/kit';
import { MAX_LIBRARY_BYTES, MAX_UPLOAD_BYTES, UPLOAD_EXTENSIONS } from '#lib/image-rules.js';
import { formText } from '#lib/server/helpers.ts';
import {
	addCategory,
	addImage,
	deleteCategory,
	libraryBytes,
	listCategories,
	listUploaded,
	popularTags,
	removeImage,
	renameCategory,
	updateImage,
	uploadsReady,
	type Fields
} from '#lib/server/library.ts';
import { requireImageManager } from '#lib/server/rules.ts';
import type { Actions, PageServerLoad } from './$types';

// Text from a form box, trimmed, with control characters (such as new lines) turned into spaces
const clean = (data: FormData, key: string): string =>
	[...formText(data, key)]
		.map((letter) => (letter.charCodeAt(0) < 32 || letter.charCodeAt(0) === 127 ? ' ' : letter))
		.join('')
		.trim();

// The words about a picture, from the form
const fieldsFrom = (data: FormData): Fields => ({
	title: clean(data, 'title'),
	alt: clean(data, 'alt'),
	category: clean(data, 'category'),
	licence: clean(data, 'licence'),
	credit: clean(data, 'credit'),
	// Tags may use commas, so new lines are kept as separators here
	tags: formText(data, 'tags')
});

export const load: PageServerLoad = async ({ locals }) => {
	await requireImageManager(locals.user);
	// The four questions don't depend on each other, so the database is asked all at once
	const [images, categories, tags, usedBytes] = await Promise.all([
		listUploaded(),
		listCategories(),
		popularTags(60),
		libraryBytes()
	]);
	return {
		ready: uploadsReady(),
		images,
		categories,
		tags,
		usedBytes,
		maxBytes: MAX_LIBRARY_BYTES,
		maxUploadBytes: MAX_UPLOAD_BYTES,
		extensions: UPLOAD_EXTENSIONS
	};
};

export const actions = {
	add: async ({ request, locals }) => {
		const user = await requireImageManager(locals.user);
		const data = await request.formData();
		const file = data.get('file');
		if (!(file instanceof File)) return fail(400, { error: 'Choose a file.' });
		// The tick box is the safeguarding reminder: pictures are drawings and logos, never photos of people
		if (data.get('drawing') !== 'yes')
			return fail(400, { error: 'Tick the box to say this is not a photo of a person.' });
		const result = await addImage(user.id, file, fieldsFrom(data));
		if ('error' in result) return fail(400, { error: result.error });
		return { added: result.image.title };
	},

	edit: async ({ request, locals }) => {
		await requireImageManager(locals.user);
		const data = await request.formData();
		const error = await updateImage(formText(data, 'id'), fieldsFrom(data));
		return error ? fail(400, { error }) : { saved: clean(data, 'title') };
	},

	remove: async ({ request, locals }) => {
		await requireImageManager(locals.user);
		const removed = await removeImage(formText(await request.formData(), 'id'));
		if (!removed)
			return fail(400, { error: 'That picture is not there, or it is built into the site.' });
		return { removed: true };
	},

	addCategory: async ({ request, locals }) => {
		await requireImageManager(locals.user);
		const error = await addCategory(clean(await request.formData(), 'label'));
		return error ? fail(400, { error }) : { groupAdded: true };
	},

	renameCategory: async ({ request, locals }) => {
		await requireImageManager(locals.user);
		const data = await request.formData();
		const error = await renameCategory(clean(data, 'id'), clean(data, 'label'));
		return error ? fail(400, { error }) : { groupSaved: true };
	},

	deleteCategory: async ({ request, locals }) => {
		await requireImageManager(locals.user);
		const error = await deleteCategory(clean(await request.formData(), 'id'));
		return error ? fail(400, { error }) : { groupRemoved: true };
	}
} satisfies Actions;
