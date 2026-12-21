// The gate for the member area. Every page inside (member) needs someone signed in, so this one
// check covers them all, including pages we add later. These pages are never built in advance, so
// the server knows who is asking. It also reads the sidebar's open/closed cookie, so the sidebar
// is drawn the right way on the first paint, with no flash.
import { redirect } from '@sveltejs/kit';
import { sidebarData } from '#lib/server/sidebar.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, cookies }) => {
	if (!locals.user) redirect(303, '/signin');
	return sidebarData(locals.user.id, cookies);
};
