// A member's profile: nickname, bio and avatar. Server code only, because it talks to the database.
import { cleanAvatar, type AvatarConfig } from '#lib/avatar.ts';
import { cleanCredit, type CreditChoice } from '#lib/credit.ts';
import { cleanLook, type Look } from '#lib/look.ts';
import { cleanMotion, type Motion } from '#lib/motion.ts';
import { cleanSound, type SoundSettings } from '#lib/sound.ts';
import { getPool } from '#lib/server/db.ts';

// How long the free text may be. Short on purpose: this is read by other members.
export const NICKNAME_MAX = 20;
export const BIO_MAX = 160;

export type Profile = {
	nickname: string;
	bio: string;
	avatar: AvatarConfig;
	motion: Motion;
	sound: SoundSettings;
	look: Look;
	// How the member wants to be credited on what they share (their default)
	credit: CreditChoice;
};

// Checks what a member typed. Returns a friendly message if it is not allowed, or null if it is
// fine. Other members read these words, so we keep contact details and links out of them.
export function checkProfileText(nickname: string, bio: string): string | null {
	if (!nickname) return 'Please enter a nickname.';
	if (nickname.length > NICKNAME_MAX)
		return `Your nickname can be up to ${NICKNAME_MAX} characters.`;
	if (bio.length > BIO_MAX) return `Your bio can be up to ${BIO_MAX} characters.`;

	for (const text of [nickname, bio]) {
		// A web address, an email address, a name like site.com, or a long run of digits (a phone number)
		const hasLink = /:\/\/|www\.|@|\b[a-z0-9-]+\.[a-z]{2,}\b/i.test(text);
		const hasPhone = /\d[\d\s().-]{6,}\d/.test(text);
		if (hasLink || hasPhone) {
			return 'Please leave out links, email addresses and phone numbers.';
		}
	}
	return null;
}

// Gets the member's profile. A new member has none yet, so we make one, with their sign-up name as
// the nickname. "on conflict do nothing" keeps this safe if two requests arrive together.
export async function getProfile(user: { id: string; name: string }): Promise<Profile> {
	const pool = getPool();
	const read = () =>
		pool.query<{
			nickname: string;
			bio: string;
			avatar: unknown;
			motion: unknown;
			sound: unknown;
			look: unknown;
			credit: unknown;
		}>(
			'select nickname, bio, avatar, motion, sound, look, credit from profile where user_id = $1',
			[user.id]
		);
	// Read first: the profile exists for everyone but a brand new member, so this is one query, not a
	// write and a read on every page load
	let { rows } = await read();
	if (rows.length === 0) {
		await pool.query(
			'insert into profile (user_id, nickname) values ($1, $2) on conflict (user_id) do nothing',
			[user.id, user.name.trim().slice(0, NICKNAME_MAX) || 'Ninja']
		);
		({ rows } = await read());
	}
	// A new profile has an empty avatar in the database, so we fill it in with the default parts
	return {
		...rows[0],
		avatar: cleanAvatar(rows[0].avatar),
		motion: cleanMotion(rows[0].motion),
		sound: cleanSound(rows[0].sound),
		look: cleanLook(rows[0].look),
		credit: cleanCredit(rows[0].credit)
	};
}

// Saves the nickname and bio. The caller has already run checkProfileText.
export async function saveProfile(userId: string, nickname: string, bio: string): Promise<void> {
	await getPool().query(
		'update profile set nickname = $2, bio = $3, updated_at = now() where user_id = $1',
		[userId, nickname, bio]
	);
}

// Saves the avatar. The caller has already run it through cleanAvatar, so it holds only known parts.
export async function saveAvatar(userId: string, avatar: AvatarConfig): Promise<void> {
	await getPool().query(
		'update profile set avatar = $2::jsonb, updated_at = now() where user_id = $1',
		[userId, JSON.stringify(avatar)]
	);
}

// Saves the motion settings. The caller has already run them through cleanMotion.
export async function saveMotion(userId: string, motion: Motion): Promise<void> {
	await getPool().query(
		'update profile set motion = $2::jsonb, updated_at = now() where user_id = $1',
		[userId, JSON.stringify(motion)]
	);
}

// Saves the sound settings. The caller has already run them through cleanSound.
export async function saveSound(userId: string, sound: SoundSettings): Promise<void> {
	await getPool().query(
		'update profile set sound = $2::jsonb, updated_at = now() where user_id = $1',
		[userId, JSON.stringify(sound)]
	);
}

// Saves the member's look. The caller has already run it through cleanLook.
export async function saveLook(userId: string, look: Look): Promise<void> {
	await getPool().query(
		'update profile set look = $2::jsonb, updated_at = now() where user_id = $1',
		[userId, JSON.stringify(look)]
	);
}

// Saves how the member wants to be credited. The caller has already run it through cleanCredit.
export async function saveCredit(userId: string, credit: CreditChoice): Promise<void> {
	await getPool().query('update profile set credit = $2, updated_at = now() where user_id = $1', [
		userId,
		credit
	]);
}
