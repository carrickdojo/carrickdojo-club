// Tells every page two things. Whether email accounts are switched on, so the header knows whether
// to show the sign-in links. It says nothing about who is signed in, because most pages are built
// in advance and shared by everyone (the header asks the site for that itself, see Header.svelte).
// And whether the Privacy and About pages and Learn can be seen, so the footer and header only link
// to pages that exist.
import { accountsReady } from '#lib/server/auth.ts';
import { isVisible, pageBySlug, sectionPages } from '#lib/content.ts';
import type { LayoutServerLoad } from './$types';

// Is this page published (or are we developing, where drafts show)?
const visible = (slug: string) => {
	const page = pageBySlug(slug);
	return page !== undefined && isVisible(page);
};

export const load: LayoutServerLoad = () => ({
	accounts: accountsReady(),
	learn: sectionPages('learn').length > 0,
	footer: { privacy: visible('privacy/site-privacy'), about: visible('about/about-the-club') }
});
