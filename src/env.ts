// The environment variables the site reads, with a description and a safe default for each.
// SvelteKit 3 checks them when the site starts, so a bad value is caught early. Read them in code
// with `$app/env/private`. Real values go in .env (never committed) or in Vercel's settings.
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	CMS_URL: {
		description: 'Base URL of the WordPress JSON API, without a trailing slash.',
		// Defaults to the live CMS, so local dev and Vercel work without setting it
		schema: (value: string | undefined) =>
			(value || 'https://cms.carrickdojo.com/json').replace(/\/$/, '')
	},
	DOJO_POLLING_SECRET: {
		description: 'Polling secret. Must match the one set on the Polls page in WordPress.',
		// Optional, so a missing value can't break the build. Sign-in refuses to run without it.
		schema: (value: string | undefined) => value || undefined
	},
	DATABASE_URL: {
		description: 'Neon Postgres address (direct connection). Used to make the account tables.',
		// Optional, so a missing value can't break the build. Accounts stay off without it.
		schema: (value: string | undefined) => value || undefined
	},
	DATABASE_URL_POOLED: {
		description: 'Neon Postgres address (pooled connection). The site uses it when it is set.',
		schema: (value: string | undefined) => value || undefined
	},
	BETTER_AUTH_SECRET: {
		description: 'Secret that signs sign-in cookies. At least 32 random characters.',
		schema: (value: string | undefined) => value || undefined
	},
	BETTER_AUTH_URL: {
		description: 'The address the site runs at, without a trailing slash. Needed on the live site.',
		schema: (value: string | undefined) => (value ? value.replace(/\/$/, '') : undefined)
	},
	ACCOUNTS_ENABLED: {
		description: 'Set to true to open accounts on a deployed site. Not needed on a laptop.',
		// Anything but the exact word true leaves accounts off
		schema: (value: string | undefined) => (value === 'true' ? 'true' : undefined)
	}
});
