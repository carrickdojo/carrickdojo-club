import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

// There is no page at /docs itself: send readers to the welcome page
export const load: PageLoad = () => redirect(307, '/docs/start-here/welcome');
