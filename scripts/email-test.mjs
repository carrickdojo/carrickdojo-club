// Sends one test email, to prove that the key and the sending domain work. Run it from the project
// folder:
//   pnpm run email:test <address>
// It needs RESEND_API_KEY in .env.local, and EMAIL_FROM too if you don't want the default sender.
// Node reads the .ts file directly, which needs Node 22.18 or newer.
import { DEFAULT_FROM, sendWithResend } from '../src/lib/server/email-config.ts';

const to = process.argv[2];
if (!to || !to.includes('@')) {
	console.error('Usage: pnpm run email:test <address>');
	process.exit(1);
}
const apiKey = process.env.RESEND_API_KEY;
if (!apiKey) {
	console.error('Email test: RESEND_API_KEY is not set. Put it in .env.local.');
	process.exit(1);
}
const from = process.env.EMAIL_FROM || DEFAULT_FROM;

try {
	await sendWithResend(
		{ apiKey, from },
		{
			to,
			subject: 'Test from the CarrickDojo club site',
			text: 'This is a test email from the CarrickDojo club site. If you can read it, sending works.'
		}
	);
	console.log(`Email test: sent to ${to} from ${from}. Check the inbox (and the spam folder).`);
} catch (err) {
	// The message never holds the key
	console.error('Email test failed:', err instanceof Error ? err.message : 'unknown error');
	process.exitCode = 1;
}
