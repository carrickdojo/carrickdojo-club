// Types shared by the whole app. TypeScript reads this file but it makes no code.
// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}

		// Locals holds data for one request, set in hooks.server.ts. `token` is the sign-in token,
		// if the child is signed in.
		interface Locals {
			token?: string;
			// The signed-in account (email sign-in), if there is one. Only set when accounts are on.
			user?: { id: string; name: string; email: string };
		}
	}
	// A value Vite fills in at build time (see vite.config.ts), so it has to be declared here
	const __BUILD_INFO__: import('#lib/build-info.ts').BuildInfo;
}

export {};
