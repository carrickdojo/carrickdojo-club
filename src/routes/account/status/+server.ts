// Answers one question for the header: is someone signed in? It says yes or no and nothing else,
// no name and no email. The header calls it in the browser, because most pages are built in
// advance and can't know who is looking. Like the rest of /account, it is "not found" while
// accounts are off, and it is never cached (see hooks.server.ts).
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ locals }) => json({ signedIn: Boolean(locals.user) });
