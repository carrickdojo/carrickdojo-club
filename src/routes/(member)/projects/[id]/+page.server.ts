// One project: opening it, and (for its owner) sharing it, changing its settings and deleting it.
// Anyone who may not see the project gets "not found", the same as for a project that doesn't exist.
import { error, fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { MAX_AVATARS, parseAvatarData } from '#lib/avatars.ts';
import { IMAGE_CATEGORIES } from '#lib/images.ts';
import { blankPixel, parsePixel } from '#lib/pixel.ts';
import { checkProjectTitle, dataTooBig, isLicense, type LicenseId } from '#lib/projects.ts';
import { cleanPython } from '#lib/python.ts';
import { cleanWebPage } from '#lib/webpage.ts';
import { awardAuto } from '#lib/server/achievements.ts';
import { createAvatar } from '#lib/server/avatars.ts';
import { formText } from '#lib/server/helpers.ts';
import { listCategories, listForPicker } from '#lib/server/library.ts';
import { listMembers } from '#lib/server/members.ts';
import {
	cloneProject,
	deleteProject,
	getProject,
	saveData,
	saveSettings,
	shareWith,
	unshareWith
} from '#lib/server/projects.ts';
import type { Actions, PageServerLoad } from './$types';

// The licence from a form box, or 'unset' if it is not on our list
const licenseFrom = (value: string): LicenseId => (isLicense(value) ? value : 'unset');

export const load: PageServerLoad = async ({ locals, params }) => {
	if (!locals.user) redirect(303, '/signin');
	const project = await getProject(locals.user.id, params.id);
	if (!project) error(404, 'Not found');
	// The content goes to the page in the form its tool needs, and only for kinds that have a tool
	const { data, ...rest } = project;
	const isOwner = project.access === 'owner';
	const needsPictures = project.kind === 'html' && isOwner;
	// The three lists don't depend on each other, so the database is asked for them at once
	const [libraryImages, libraryCategories, members] = await Promise.all([
		// The pictures for the picker in the web page tool (only what it needs: nothing about who
		// added them). If the database cannot be read, the built-in pictures and groups still show.
		needsPictures ? listForPicker() : [],
		needsPictures
			? listCategories()
					.then((list) => list.map(({ id, label }) => ({ id, label })))
					.catch(() => IMAGE_CATEGORIES)
			: [],
		// Only the owner picks who to share with. The list holds nicknames and avatars, nothing else.
		isOwner ? listMembers(locals.user.id) : []
	]);
	return {
		project: rest,
		webPage: project.kind === 'html' ? cleanWebPage(data) : null,
		// A damaged picture opens as an empty one rather than failing
		pixel: project.kind === 'pixel' ? (parsePixel(data) ?? blankPixel(64)) : null,
		python: project.kind === 'python' ? cleanPython(data) : null,
		libraryImages,
		libraryCategories,
		members
	};
};

export const actions = {
	// Saves the project's content (the owner only). Each kind of tool says what a good save looks like;
	// anything else is refused, so a bad save can never replace good work.
	save: async ({ request, locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const project = await getProject(locals.user.id, params.id);
		if (project?.access !== 'owner') error(404, 'Not found');

		let sent: unknown;
		try {
			sent = JSON.parse(formText(await request.formData(), 'data'));
		} catch {
			return fail(400, { saveError: 'Could not save. Please try again.' });
		}
		// The shape for each kind. Add a line here for each new tool.
		let content: object | undefined;
		if (project.kind === 'html') content = cleanWebPage(sent);
		else if (project.kind === 'pixel') content = parsePixel(sent);
		else if (project.kind === 'python') content = cleanPython(sent);
		if (!content) return fail(400, { saveError: 'Could not save. Please try again.' });

		const tooLarge = { saveError: 'This is too big to save (the most is 256 KB).' };
		if (dataTooBig(content)) return fail(400, tooLarge);
		const result = await saveData(locals.user.id, params.id, content);
		if (result === 'too-big') return fail(400, tooLarge);
		if (result === 'not-found') error(404, 'Not found');
		if (project.kind === 'html') await awardAuto(locals.user.id, 'web-page-saved');
		return { saved: true };
	},

	// The owner's settings: title, shared with everyone, allow copies
	settings: async ({ request, locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const data = await request.formData();
		const title = formText(data, 'title');
		const problem = checkProjectTitle(title);
		if (problem) return fail(400, { settingsError: problem });
		const saved = await saveSettings(locals.user.id, params.id, {
			title,
			sharedAll: data.get('sharedAll') === 'on',
			allowClone: data.get('allowClone') === 'on',
			license: licenseFrom(formText(data, 'license'))
		});
		if (!saved) error(404, 'Not found');
		if (data.get('sharedAll') === 'on') await awardAuto(locals.user.id, 'project-shared');
		return { settingsSaved: true };
	},

	// Changes only the title (from the title bar), keeping every other setting
	rename: async ({ request, locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const project = await getProject(locals.user.id, params.id);
		if (project?.access !== 'owner') error(404, 'Not found');
		const title = formText(await request.formData(), 'title');
		const problem = checkProjectTitle(title);
		if (problem) return fail(400, { renameError: problem });
		await saveSettings(locals.user.id, params.id, {
			title,
			sharedAll: project.sharedAll,
			allowClone: project.allowClone,
			license: licenseFrom(project.license)
		});
		return { renamed: true };
	},

	// Changes only the licence (from the title bar), keeping every other setting
	relicense: async ({ request, locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const project = await getProject(locals.user.id, params.id);
		if (project?.access !== 'owner') error(404, 'Not found');
		if (project.licenseLocked)
			return fail(400, { licenseError: 'This licence cannot be changed.' });
		await saveSettings(locals.user.id, params.id, {
			title: project.title,
			sharedAll: project.sharedAll,
			allowClone: project.allowClone,
			license: licenseFrom(formText(await request.formData(), 'license'))
		});
		return { relicensed: true };
	},

	// Share with one more member
	share: async ({ request, locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const member = formText(await request.formData(), 'member');
		if (!(await shareWith(locals.user.id, params.id, member))) {
			return fail(400, { shareError: 'Could not share with that member.' });
		}
		return { shared: true };
	},

	// Stop sharing with one member
	unshare: async ({ request, locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const member = formText(await request.formData(), 'member');
		await unshareWith(locals.user.id, params.id, member);
		return { unshared: true };
	},

	// Deletes the project for good
	delete: async ({ locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		await deleteProject(locals.user.id, params.id);
		redirect(303, resolve('/(member)/projects'));
	},

	// Makes your own private copy of someone else's project (if they allow it)
	// Saves the project's saved picture as a new pixel avatar (the owner only). It is a copy: the
	// project is not changed, and changing the project later does not change the avatar.
	avatar: async ({ locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const project = await getProject(locals.user.id, params.id);
		if (project?.access !== 'owner' || project.kind !== 'pixel') error(404, 'Not found');
		const picture = parseAvatarData(project.data);
		if (!picture) {
			return fail(400, {
				avatarError: 'Only square pictures of 16, 32 or 64 pixels can be avatars.'
			});
		}
		const made = await createAvatar(locals.user.id, project.title, picture);
		if (made === 'limit') {
			return fail(400, {
				avatarError: `You already have ${MAX_AVATARS} avatars. Delete one on the Avatar page first.`
			});
		}
		if (made === 'too-big') {
			return fail(400, { avatarError: 'This picture is too big to be an avatar.' });
		}
		return { avatarSaved: true };
	},

	clone: async ({ locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const copy = await cloneProject(locals.user.id, params.id);
		if (copy === 'limit') {
			return fail(400, {
				cloneError: 'You have the most projects you can have. Delete one first.'
			});
		}
		if (!copy) return fail(400, { cloneError: 'This project cannot be copied.' });
		redirect(303, resolve('/(member)/projects/[id]', { id: copy.id }));
	}
} satisfies Actions;
