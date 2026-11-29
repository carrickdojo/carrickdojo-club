// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}

		interface Locals {
			token?: string;
		}
	}
	const __BUILD_INFO__: import('#lib/build-info.ts').BuildInfo;
	// When each docs page was first and last changed, from git (see vite.config.ts)
	const __DOC_DATES__: Record<string, { created: string; updated: string }>;
}

export {};
