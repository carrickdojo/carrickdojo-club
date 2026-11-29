import { defineParams } from '@sveltejs/kit/params';
import { collections } from './content/collections.ts';

// Only the collections that have pages of their own, so other routes are never taken over
export const params = defineParams({
	collection(param) {
		const found = collections.some((item) => item.slug === param && item.kind === 'pages');
		return found ? param : undefined;
	}
});
