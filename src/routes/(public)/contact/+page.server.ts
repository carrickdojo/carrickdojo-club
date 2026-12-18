// The public contact form at /contact. A message goes by email (Resend) to hello@, webmaster@ or
// safeguarding@, depending on the topic. Nothing is saved except a scrambled visitor ID, to limit
// how often one visitor can send. It needs no account.
import { fail } from '@sveltejs/kit';
import { checkValues, cleanValues } from '#lib/contact.ts';
import { sendContact, tooMany } from '#lib/server/contact.ts';
import { emailReady } from '#lib/server/email.ts';
import { formText } from '#lib/server/helpers.ts';
import type { Actions, PageServerLoad } from './$types';

// The form is only shown if the site can send email. `started` is the moment the form was made, so
// a message sent a split second later is known to come from a robot.
export const load: PageServerLoad = () => ({ ready: emailReady(), started: Date.now() });

export const actions = {
	default: async ({ request, getClientAddress }) => {
		const data = await request.formData();
		const values = cleanValues({
			topic: formText(data, 'topic'),
			name: formText(data, 'name'),
			email: formText(data, 'email'),
			phone: formText(data, 'phone'),
			time: formText(data, 'time'),
			page: formText(data, 'page'),
			note: formText(data, 'note'),
			tick: formText(data, 'tick')
		});

		// The time the form first came up. It is sent back with a problem, so a visitor who fixes a
		// small mistake is not told they were too quick.
		const started = Number(formText(data, 'started'));
		const again = (status: number, error: string) => fail(status, { error, values, started });

		// Robots fill in the hidden box. They are told it worked, and nothing is sent.
		if (formText(data, 'company') !== '') return { sent: true, topic: values.topic };

		if (!emailReady()) {
			return again(503, 'Email is not set up on this site yet.');
		}
		// A person needs a few seconds to fill the form in
		if (!Number.isFinite(started) || Date.now() - started < 4000) {
			return again(400, 'That was very quick. Please check it and send again.');
		}
		const problem = checkValues(values);
		if (problem) return again(400, problem);

		let address = 'unknown';
		try {
			address = getClientAddress();
		} catch {
			// No address from the platform (for example in a test): the limit then covers everyone alike
		}
		if (await tooMany(address, values.topic)) {
			return again(429, 'You have sent a few messages already. Please try again later.');
		}

		try {
			await sendContact(values);
		} catch (err) {
			// Never log what the visitor wrote
			console.error('Contact email failed:', err instanceof Error ? err.message : 'unknown');
			return again(500, 'Sorry, we could not send that just now. Please try again later.');
		}
		return { sent: true, topic: values.topic };
	}
} satisfies Actions;
