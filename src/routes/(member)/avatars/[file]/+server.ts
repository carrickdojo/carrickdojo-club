// The picture of a pixel avatar, at /avatars/<id>.png (a still picture) or, for an animated avatar,
// /avatars/<id>.gif (the moving one). Only signed-in members can get one (see `visiblePicture` in
// the avatars server code for who may see which). A saved avatar never changes, so the browser keeps its
// picture for a year (but privately: never in a cache that other people share).
import { error } from '@sveltejs/kit';
import { avatarGif, avatarPng } from '#lib/server/avatars.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, locals }) => {
	if (!locals.user) error(404, 'Not found');
	const match = /^([0-9a-f-]{36})\.(png|gif)$/i.exec(params.file);
	const moving = match?.[2].toLowerCase() === 'gif';
	const picture = match
		? await (moving ? avatarGif : avatarPng)(locals.user.id, match[1])
		: undefined;
	if (!picture) error(404, 'Not found');
	return new Response(new Uint8Array(picture), {
		headers: {
			'Content-Type': moving ? 'image/gif' : 'image/png',
			'Cache-Control': 'private, max-age=31536000, immutable'
		}
	});
};
