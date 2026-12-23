// Your projects: the list, and making a new one. Only runs while accounts are on (see
// hooks.server.ts), and only for signed-in members (see the (member) layout).
import { fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { checkProjectTitle, isProjectKind, KIND_CARDS, MAX_PROJECTS } from '#lib/projects.ts';
import { findExample } from '#lib/snippets.ts';
import { sizeFrom } from '#lib/pixel.ts';
import { starterData } from '#lib/starters.ts';
import { formText } from '#lib/server/helpers.ts';
import { getProfile } from '#lib/server/profile.ts';
import { createProject, deleteProject, listOwn, listSharedWithMe } from '#lib/server/projects.ts';
import { handIn, listOwnSubmissions, withdraw } from '#lib/server/submissions.ts';
import { isTarget } from '#lib/submissions.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, '/signin');
	// Everyone who shares needs a profile (it holds their nickname), so make sure this member has
	// one. The lists don't depend on it, so the database is asked for everything at once.
	const [, own, submissions, shared] = await Promise.all([
		getProfile(locals.user),
		listOwn(locals.user.id),
		listOwnSubmissions(locals.user.id),
		listSharedWithMe(locals.user.id)
	]);
	return { own, submissions, shared, max: MAX_PROJECTS };
};

export const actions = {
	// Makes a new empty project and opens it
	create: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const data = await request.formData();
		const kind = formText(data, 'kind');
		// The title can be left empty: it then gets a friendly one, and can be renamed on the project
		const title =
			formText(data, 'title').trim() ||
			`My ${KIND_CARDS.find((card) => card.id === kind)?.label.toLowerCase() ?? 'project'}`;

		const problem = checkProjectTitle(title);
		if (problem) return fail(400, { createError: problem, title, kind });
		if (!isProjectKind(kind))
			return fail(400, { createError: 'Please choose a kind.', title, kind });

		await getProfile(locals.user);
		// A web page can start from one of the examples (see src/content/snippets.json)
		const example = kind === 'html' ? findExample(formText(data, 'example')) : undefined;
		const made = await createProject(
			locals.user.id,
			kind,
			title,
			example
				? { html: example.html ?? '', css: example.css ?? '', js: example.js ?? '' }
				: starterData(kind, sizeFrom(formText(data, 'size')))
		);
		if (made === 'limit') {
			return fail(400, {
				createError: `You have ${MAX_PROJECTS} projects, the most you can have. Delete one to make room.`,
				title,
				kind
			});
		}
		redirect(303, resolve('/(member)/projects/[slug]', { slug: made.slug }));
	},

	// Hands a project in for an achievement, a belt or a presentation
	submit: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const data = await request.formData();
		const id = formText(data, 'id');
		const target = formText(data, 'target');
		if (!isTarget(target)) return fail(400, { submitError: 'Please choose what it is for.', id });
		const result = await handIn(
			locals.user.id,
			id,
			target,
			formText(data, target === 'achievement' ? 'achievement' : 'belt'),
			formText(data, 'note')
		);
		const messages = {
			'not-found': 'That project was not found.',
			invalid: 'Please choose from the list.',
			held: 'You already have that one.',
			duplicate: 'You already handed this project in for that.',
			limit: 'You have 10 waiting. Wait for a mentor, or take one back.'
		} as const;
		if (result !== 'ok') return fail(400, { submitError: messages[result], id });
		return { submitted: id };
	},

	// Takes a handed-in project back
	withdraw: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		await withdraw(locals.user.id, formText(await request.formData(), 'submission'));
		return { withdrawn: true };
	},

	// Deletes a project from its card
	remove: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		await deleteProject(locals.user.id, formText(await request.formData(), 'id'));
		return { removed: true };
	}
} satisfies Actions;
