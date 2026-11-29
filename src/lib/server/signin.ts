// The sign-in cookie: its name and settings. A cookie is a small note the browser keeps and sends
// back with each request, which is how the site knows a child is signed in.
import { dev } from '$app/env';

export const SIGNIN_COOKIE = 'dojo_signin';

// Club laptops are shared: sign out automatically after 10 minutes without using the site
export const IDLE_SECONDS = 10 * 60;

// The settings used every time the cookie is set. A function, so `dev` is read when it is called.
export const cookieOptions = () => ({
	path: '/',
	httpOnly: true, // page scripts can't read it
	secure: !dev, // HTTPS only (except local development)
	sameSite: 'lax' as const,
	maxAge: IDLE_SECONDS
});
