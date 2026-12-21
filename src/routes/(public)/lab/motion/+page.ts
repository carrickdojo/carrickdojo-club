// A test page for the Motion library, for the webmaster. It exists only while developing: on the live
// site it is "not found". Because of that it can't be built ahead of time.
import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const prerender = false;

export const load: PageLoad = () => {
	if (!import.meta.env.DEV) error(404, 'Not found');
};
