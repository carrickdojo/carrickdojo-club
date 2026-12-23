// One project: opening it, and (for its owner) sharing it, changing its settings and deleting it.
// Anyone who may not see the project gets "not found", the same as for a project that doesn't exist.
import { error, fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { MAX_AVATARS, parseAvatarData } from '#lib/avatars.ts';
import { cleanCredit, cleanProjectCredit, resolveCredit } from '#lib/credit.ts';
import { IMAGE_CATEGORIES } from '#lib/images.ts';
import { blankPixel, parsePixel } from '#lib/pixel.ts';
import { checkProjectTitle, dataTooBig, isLicense, type LicenseId } from '#lib/projects.ts';
import { cleanPython } from '#lib/python.ts';
import { cleanBeatProject } from '#lib/beat.ts';
import { cleanSongProject } from '#lib/song.ts';
import { cleanSoundProject } from '#lib/sound-effect.ts';
import { cleanWebPage } from '#lib/webpage.ts';
import { awardAuto } from '#lib/server/achievements.ts';
import { createAvatar } from '#lib/server/avatars.ts';
import { formText } from '#lib/server/helpers.ts';
import { listCategories, listForPicker } from '#lib/server/library.ts';
import { listMembers } from '#lib/server/members.ts';
import { getProfile } from '#lib/server/profile.ts';
import { latestForProject, submitSound, withdrawSound } from '#lib/server/sound-submissions.ts';
import { listForPicker as listLibrarySounds } from '#lib/server/sounds.ts';
import {
	cloneProject,
	deleteProject,
	getProject,
	projectIdOf,
	saveData,
	saveSettings,
	shareWith,
	unshareWith
} from '#lib/server/projects.ts';
import type { Actions, PageServerLoad } from './$types';

// The licence from a form box, or 'unset' if it is not on our list
const licenseFrom = (value: string): LicenseId => (isLicense(value) ? value : 'unset');

export const load: PageServerLoad = async ({ locals, params, url }) => {
	if (!locals.user) redirect(303, '/signin');
	const project = await getProject(locals.user.id, params.slug);
	if (!project) error(404, 'Not found');
	// An old address (made with the project's UUID) moves to the friendly one, keeping anything after
	// the "?". Only a member who may open the project gets here, so the redirect shows nothing new.
	if (params.slug !== project.slug)
		redirect(301, resolve('/(member)/projects/[slug]', { slug: project.slug }) + url.search);
	// The content goes to the page in the form its tool needs, and only for kinds that have a tool
	const { data, ...rest } = project;
	const isOwner = project.access === 'owner';
	const needsPictures = project.kind === 'html' && isOwner;
	// The three lists don't depend on each other, so the database is asked for them at once
	const [libraryImages, libraryCategories, members, creditDefault, soundSubmission, librarySounds] =
		await Promise.all([
			// The pictures for the picker in the web page tool (only what it needs: nothing about who
			// added them). If the database cannot be read, the built-in pictures and groups still show.
			needsPictures ? listForPicker() : [],
			needsPictures
				? listCategories()
						.then((list) => list.map(({ id, label }) => ({ id, label })))
						.catch(() => IMAGE_CATEGORIES)
				: [],
			// Only the owner picks who to share with. The list holds nicknames and avatars, nothing else.
			isOwner ? listMembers(locals.user.id) : [],
			// The owner's own credit choice, so the project can say what "use my default" means
			isOwner ? getProfile(locals.user).then((profile) => profile.credit) : undefined,
			// Where this sound stands in the club's sound library, if it was submitted
			isOwner && project.kind === 'sound' ? latestForProject(locals.user.id, project.id) : null,
			// The sounds for the picker in the web page tool (if they cannot be read, none show)
			needsPictures ? listLibrarySounds() : []
		]);
	return {
		project: rest,
		webPage: project.kind === 'html' ? cleanWebPage(data) : null,
		// A damaged picture opens as an empty one rather than failing
		pixel: project.kind === 'pixel' ? (parsePixel(data) ?? blankPixel(64)) : null,
		python: project.kind === 'python' ? cleanPython(data) : null,
		sound: project.kind === 'sound' ? cleanSoundProject(data) : null,
		beat: project.kind === 'beat' ? cleanBeatProject(data) : null,
		song: project.kind === 'song' ? cleanSongProject(data) : null,
		creditDefault,
		soundSubmission,
		soundCredit:
			creditDefault === undefined ? undefined : resolveCredit(project.credit, creditDefault),
		libraryImages,
		libraryCategories,
		librarySounds,
		members
	};
};

export const actions = {
	// Saves the project's content (the owner only). Each kind of tool says what a good save looks like;
	// anything else is refused, so a bad save can never replace good work.
	save: async ({ request, locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const id = (await projectIdOf(params.slug)) ?? '';
		const project = await getProject(locals.user.id, id);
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
		else if (project.kind === 'sound') content = cleanSoundProject(sent);
		else if (project.kind === 'beat') content = cleanBeatProject(sent);
		else if (project.kind === 'song') content = cleanSongProject(sent);
		if (!content) return fail(400, { saveError: 'Could not save. Please try again.' });

		const tooLarge = { saveError: 'This is too big to save (the most is 256 KB).' };
		if (dataTooBig(content)) return fail(400, tooLarge);
		const result = await saveData(locals.user.id, id, content);
		if (result === 'too-big') return fail(400, tooLarge);
		if (result === 'not-found') error(404, 'Not found');
		if (project.kind === 'html') await awardAuto(locals.user.id, 'web-page-saved');
		if (project.kind === 'beat') await awardAuto(locals.user.id, 'beat-saved');
		return { saved: true };
	},

	// The owner's settings: title, shared with everyone, allow copies, licence, credit
	settings: async ({ request, locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const id = (await projectIdOf(params.slug)) ?? '';
		const data = await request.formData();
		const title = formText(data, 'title');
		const problem = checkProjectTitle(title);
		if (problem) return fail(400, { settingsError: problem });
		const saved = await saveSettings(locals.user.id, id, {
			title,
			sharedAll: data.get('sharedAll') === 'on',
			allowClone: data.get('allowClone') === 'on',
			license: licenseFrom(formText(data, 'license')),
			credit: cleanProjectCredit(formText(data, 'credit'))
		});
		if (!saved) error(404, 'Not found');
		if (data.get('sharedAll') === 'on') await awardAuto(locals.user.id, 'project-shared');
		return { settingsSaved: true };
	},

	// Sends this sound effect to the club's sound library for a reviewer to look at (the owner only)
	submitSound: async ({ request, locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const id = (await projectIdOf(params.slug)) ?? '';
		const project = await getProject(locals.user.id, id);
		if (project?.access !== 'owner' || project.kind !== 'sound') error(404, 'Not found');
		const data = await request.formData();
		const licence = formText(data, 'licence');
		const credit = cleanCredit(formText(data, 'credit'));
		// CC BY asks for the maker to be named, so "no credit" does not go with it (a placeholder rule
		// until the licences are settled)
		if (licence === 'cc-by' && credit === 'none')
			return fail(400, { soundError: 'CC BY needs a credit. Choose a nickname or "a ninja".' });
		const problem = await submitSound(locals.user.id, id, licence, credit);
		if (problem) return fail(400, { soundError: problem });
		return { soundSent: true };
	},

	// Takes a submitted sound back: a waiting one is gone, an approved one stays but is no longer theirs
	withdrawSound: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const id = formText(await request.formData(), 'id');
		if (!(await withdrawSound(locals.user.id, id)))
			return fail(400, { soundError: 'That sound could not be withdrawn.' });
		return { soundWithdrawn: true };
	},

	// Changes only the title (from the title bar), keeping every other setting
	rename: async ({ request, locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const id = (await projectIdOf(params.slug)) ?? '';
		const project = await getProject(locals.user.id, id);
		if (project?.access !== 'owner') error(404, 'Not found');
		const title = formText(await request.formData(), 'title');
		const problem = checkProjectTitle(title);
		if (problem) return fail(400, { renameError: problem });
		await saveSettings(locals.user.id, id, {
			title,
			sharedAll: project.sharedAll,
			allowClone: project.allowClone,
			license: licenseFrom(project.license),
			credit: project.credit
		});
		return { renamed: true };
	},

	// Changes only the licence (from the title bar), keeping every other setting
	relicense: async ({ request, locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const id = (await projectIdOf(params.slug)) ?? '';
		const project = await getProject(locals.user.id, id);
		if (project?.access !== 'owner') error(404, 'Not found');
		if (project.licenseLocked)
			return fail(400, { licenseError: 'This licence cannot be changed.' });
		await saveSettings(locals.user.id, id, {
			title: project.title,
			sharedAll: project.sharedAll,
			allowClone: project.allowClone,
			license: licenseFrom(formText(await request.formData(), 'license')),
			credit: project.credit
		});
		return { relicensed: true };
	},

	// Share with one more member
	share: async ({ request, locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const id = (await projectIdOf(params.slug)) ?? '';
		const member = formText(await request.formData(), 'member');
		if (!(await shareWith(locals.user.id, id, member))) {
			return fail(400, { shareError: 'Could not share with that member.' });
		}
		return { shared: true };
	},

	// Stop sharing with one member
	unshare: async ({ request, locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const id = (await projectIdOf(params.slug)) ?? '';
		const member = formText(await request.formData(), 'member');
		await unshareWith(locals.user.id, id, member);
		return { unshared: true };
	},

	// Deletes the project for good
	delete: async ({ locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const id = (await projectIdOf(params.slug)) ?? '';
		await deleteProject(locals.user.id, id);
		redirect(303, resolve('/(member)/projects'));
	},

	// Makes your own private copy of someone else's project (if they allow it)
	// Saves the project's saved picture as a new pixel avatar (the owner only). It is a copy: the
	// project is not changed, and changing the project later does not change the avatar.
	avatar: async ({ locals, params }) => {
		if (!locals.user) redirect(303, '/signin');
		const id = (await projectIdOf(params.slug)) ?? '';
		const project = await getProject(locals.user.id, id);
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
		const id = (await projectIdOf(params.slug)) ?? '';
		const copy = await cloneProject(locals.user.id, id);
		if (copy === 'limit') {
			return fail(400, {
				cloneError: 'You have the most projects you can have. Delete one first.'
			});
		}
		if (!copy) return fail(400, { cloneError: 'This project cannot be copied.' });
		redirect(303, resolve('/(member)/projects/[slug]', { slug: copy.slug }));
	}
} satisfies Actions;
