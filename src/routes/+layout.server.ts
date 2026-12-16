// Tells every page whether email accounts are switched on, so the header knows whether to show
// the sign-in links. It says nothing about who is signed in, because most pages are built in
// advance and shared by everyone. The header asks the site for that itself (see Header.svelte).
import { accountsReady } from '#lib/server/auth.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = () => ({ accounts: accountsReady() });
