// Sending email from the site. Server code only. Mail goes through Resend, with the settings in
// RESEND_API_KEY and EMAIL_FROM (see src/env.ts). Nothing sends email yet: the next steps, such as
// password reset, will call `sendEmail`.
import { EMAIL_FROM, RESEND_API_KEY } from '$app/env/private';
import { sendWithResend, type Email } from '#lib/server/email-config.ts';

// Can the site send email? False until RESEND_API_KEY is set, so callers can say so politely.
export function emailReady(): boolean {
	return Boolean(RESEND_API_KEY);
}

// Sends one email. Throws if email is not set up or Resend refuses it.
export async function sendEmail(email: Email): Promise<void> {
	if (!RESEND_API_KEY) throw new Error('RESEND_API_KEY is not set, so no email can be sent');
	await sendWithResend({ apiKey: RESEND_API_KEY, from: EMAIL_FROM }, email);
}
