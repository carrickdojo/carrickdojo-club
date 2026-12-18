// How the site sends one email through Resend (https://resend.com). The site uses this file, and so
// does the test script (scripts/email-test.mjs), so the two always send the same way. That is why it
// imports nothing from SvelteKit: a plain Node script can't use `$app/...` imports. Server code only,
// because it handles the key.

// Who email comes from if EMAIL_FROM is not set. The domain is verified in Resend.
export const DEFAULT_FROM = 'CarrickDojo <no-reply@updates.carrickdojo.com>';

// One email. `text` is the plain version, which every email needs. `html` is optional.
export type Email = {
	to: string;
	subject: string;
	text: string;
	html?: string;
	// Where a reply goes, if not to the sender address (such as the person who used a contact form)
	replyTo?: string;
};

// Sends the email, or throws an error that says what went wrong. The error never holds the key.
// `endpoint` is only changed by tests, so they can send to a pretend Resend on this computer.
export async function sendWithResend(
	settings: { apiKey: string; from: string; endpoint?: string },
	email: Email
): Promise<void> {
	const response = await fetch(settings.endpoint ?? 'https://api.resend.com/emails', {
		method: 'POST',
		headers: { Authorization: `Bearer ${settings.apiKey}`, 'Content-Type': 'application/json' },
		body: JSON.stringify({
			from: settings.from,
			to: [email.to],
			subject: email.subject,
			text: email.text,
			html: email.html,
			reply_to: email.replyTo
		})
	});
	if (response.ok) return;

	// Resend explains a refusal in a short message, such as "domain is not verified"
	let reason = '';
	try {
		const body = (await response.json()) as { message?: unknown };
		if (typeof body.message === 'string') reason = `: ${body.message}`;
	} catch {
		// The answer wasn't JSON, so the status is all we have
	}
	throw new Error(`Resend refused the email (status ${response.status})${reason}`);
}
