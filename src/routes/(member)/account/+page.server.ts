// The account settings page: who is signed in, signing out, and deleting the account. Only runs
// while accounts are on (see hooks.server.ts).
import { fail, redirect } from '@sveltejs/kit';
import { APIError } from 'better-auth/api';
import { getAuth } from '#lib/server/auth.ts';
import { cancelDeletion, GRACE_DAYS, getDeletion, requestDeletion } from '#lib/server/deletion.ts';
import { formText } from '#lib/server/helpers.ts';
import { cleanCredit } from '#lib/credit.ts';
import { cleanMotion } from '#lib/motion.ts';
import { cleanSound } from '#lib/sound.ts';
import { getProfile, saveCredit, saveMotion, saveSound } from '#lib/server/profile.ts';
import type { Actions, PageServerLoad } from './$types';

// Not signed in? Go to the sign-in page. Otherwise show the account.
export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, '/signin');
	const profile = await getProfile(locals.user);
	return {
		user: locals.user,
		graceDays: GRACE_DAYS,
		motion: profile.motion,
		sound: profile.sound,
		credit: profile.credit,
		nickname: profile.nickname,
		deletion: (await getDeletion(locals.user.id))?.toISOString() ?? null
	};
};

// Better Auth accepts passwords of 8 to 128 characters, so we say so before sending
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;

export const actions = {
	// The sign-out button sends a form here. Better Auth ends the session and clears the cookie.
	signout: async ({ request }) => {
		await getAuth().api.signOut({ headers: request.headers });
		redirect(303, '/signin');
	},

	// Saves the motion settings. Anything that is not one of the known choices becomes "follow my
	// browser" (see cleanMotion).
	motion: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const data = await request.formData();
		const motion = cleanMotion(
			Object.fromEntries([...data.entries()].map(([k, v]) => [k, typeof v === 'string' ? v : '']))
		);
		await saveMotion(locals.user.id, motion);
		return { motionSaved: true, motion };
	},

	// Saves the sound settings. Anything that is not a known choice becomes the default (see cleanSound).
	sound: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const data = await request.formData();
		const sound = cleanSound(
			Object.fromEntries([...data.entries()].map(([k, v]) => [k, typeof v === 'string' ? v : '']))
		);
		await saveSound(locals.user.id, sound);
		return { soundSaved: true, sound };
	},

	// Saves how the member wants to be credited on what they share. Anything that is not one of the
	// known choices becomes "a ninja", the most private one (see cleanCredit).
	credit: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const credit = cleanCredit((await request.formData()).get('credit'));
		await saveCredit(locals.user.id, credit);
		return { creditSaved: true };
	},

	// Ends every session, on every device. Better Auth does this for the signed-in person only.
	signoutAll: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		await getAuth().api.revokeSessions({ headers: request.headers });
		redirect(303, '/signin');
	},

	// Starts the countdown to deleting the account. The password is asked for again, so someone
	// who finds a signed-in computer can't delete the account.
	requestDelete: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const password = formText(await request.formData(), 'password');
		if (!password) return fail(400, { deleteError: 'Please type your password.' });

		try {
			await getAuth().api.verifyPassword({ body: { password }, headers: request.headers });
		} catch {
			return fail(400, { deleteError: 'That password is not right.' });
		}

		await requestDeletion(locals.user.id);
		return { deletionRequested: true };
	},

	// Changes the password. The current one is asked for, so someone at a signed-in computer can't
	// lock the member out. Other devices are signed out, and this one stays signed in.
	changePassword: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const data = await request.formData();
		const current = formText(data, 'current');
		const password = formText(data, 'password');
		const again = formText(data, 'again');

		if (!current) return fail(400, { passwordError: 'Please type your current password.' });
		if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
			return fail(400, {
				passwordError: `Your new password needs ${MIN_PASSWORD} to ${MAX_PASSWORD} characters.`
			});
		}
		if (password !== again) {
			return fail(400, { passwordError: 'The two new passwords are not the same.' });
		}

		try {
			await getAuth().api.changePassword({
				body: { currentPassword: current, newPassword: password, revokeOtherSessions: true },
				headers: request.headers
			});
		} catch (err) {
			if (err instanceof APIError && err.statusCode === 429) {
				return fail(429, { passwordError: 'Too many tries. Please wait a minute.' });
			}
			if (err instanceof APIError && err.statusCode < 500) {
				return fail(400, { passwordError: 'That current password is not right.' });
			}
			console.error('Change password failed:', err instanceof Error ? err.message : 'unknown');
			return fail(500, { passwordError: 'Sorry, we could not change it just now.' });
		}
		return { passwordChanged: true };
	},

	// Stops the countdown
	cancelDelete: async ({ locals }) => {
		if (!locals.user) redirect(303, '/signin');
		await cancelDeletion(locals.user.id);
		return { deletionCancelled: true };
	}
} satisfies Actions;
