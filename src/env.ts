// The environment variables the site reads, with a description and a safe default for each.
// SvelteKit 3 checks them when the site starts, so a bad value is caught early. Read them in code
// with `$app/env/private`. Real values go in .env (never committed) or in Vercel's settings.
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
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
	},
	RESEND_API_KEY: {
		description: 'Key for sending email through Resend. Without it, no email is sent.',
		// Optional, so a missing value can't break the build. The site just can't send email.
		schema: (value: string | undefined) => value || undefined
	},
	GITHUB_CONTENT_TOKEN: {
		description:
			'GitHub fine-grained token for carrickdojo-club only (Contents: read and write). The webmaster Publish button uses it to commit to main. Set it for Production only.',
		// Optional. Without it the Publish tab only previews, and the build is not affected.
		schema: (value: string | undefined) => value || undefined
	},
	R2_ENDPOINT: {
		description:
			'Cloudflare R2 address for the picture library, such as https://<account>.eu.r2.cloudflarestorage.com (no slash at the end).',
		// Optional. Without the four R2 settings, mentors cannot upload pictures (the page says so).
		schema: (value: string | undefined) => (value ? value.replace(/\/$/, '') : undefined)
	},
	R2_BUCKET: {
		description: 'The R2 bucket that holds the pictures, such as carrickdojo-images.',
		schema: (value: string | undefined) => value || undefined
	},
	R2_SOUNDS_BUCKET: {
		description:
			'The R2 bucket that holds the sound library files, such as carrickdojo-sounds. It uses the same R2 address and keys as the pictures, so that token must cover this bucket too.',
		// Optional. Without it (and the other three R2 settings) sounds cannot be added or approved.
		schema: (value: string | undefined) => value || undefined
	},
	R2_ACCESS_KEY_ID: {
		description:
			'Access key ID of an R2 API token limited to that one bucket (Object Read & Write).',
		schema: (value: string | undefined) => value || undefined
	},
	R2_SECRET_ACCESS_KEY: {
		description: 'The secret for that R2 token. Keep it secret: only in .env.local and Vercel.',
		schema: (value: string | undefined) => value || undefined
	},
	EMAIL_FROM: {
		description: 'Who email comes from, such as: CarrickDojo <no-reply@updates.carrickdojo.com>.',
		// The domain must be verified in Resend
		schema: (value: string | undefined) => value || 'CarrickDojo <no-reply@updates.carrickdojo.com>'
	}
});
