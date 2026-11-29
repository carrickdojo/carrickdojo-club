import { safeguarding } from '#lib/docs.ts';
import type { PageLoad } from './$types';

export const prerender = true;

export const load: PageLoad = () => ({ pages: safeguarding });
