// What the contact form does on the server: picks the address, writes the email, and limits how
// often one visitor can send. Server code only.
import { BETTER_AUTH_SECRET } from '$app/env/private';
import { createHmac } from 'node:crypto';
import { HELLO_ADDRESS, TOPICS, type ContactValues } from '#lib/contact.ts';
import { getPool } from '#lib/server/db.ts';
import { sendEmail } from '#lib/server/email.ts';

// The three inboxes. They are public addresses, so they can live in the code.
const ADDRESSES = {
	hello: HELLO_ADDRESS,
	webmaster: 'webmaster@carrickdojo.com',
	safeguarding: 'safeguarding@carrickdojo.com'
};

// How often one visitor may send: most topics 5 an hour, the safeguarding topic 2 a day (it goes to
// a mailbox that must not be flooded)
const HOUR = 60 * 60;
const DAY = 24 * HOUR;
const LIMIT = { general: { count: 5, seconds: HOUR }, safeguarding: { count: 2, seconds: DAY } };

// A scrambled version of the visitor's address. It is keyed with the site's secret, so nobody can
// turn it back into an address, and only the scramble is ever kept.
function visitorId(address: string): string {
	return createHmac('sha256', BETTER_AUTH_SECRET ?? 'contact-visitor')
		.update(address)
		.digest('hex');
}

// Has this visitor sent too much? If so, says so. If this visitor is fine, notes the attempt. If the
// database can't be used, carries on: a visitor must never be turned away because of our problem.
export async function tooMany(address: string, topic: string): Promise<boolean> {
	try {
		const pool = getPool();
		const visitor = visitorId(address);
		const rule = topic === 'safeguarding' ? LIMIT.safeguarding : LIMIT.general;
		const { rows } = await pool.query<{ sent: number }>(
			`select count(*)::int as sent from contact_attempt
			 where visitor = $1 and ($2::text <> 'safeguarding' or topic = 'safeguarding')
			   and created_at > now() - make_interval(secs => $3)`,
			[visitor, topic, rule.seconds]
		);
		if ((rows[0]?.sent ?? 0) >= rule.count) return true;
		await pool.query("delete from contact_attempt where created_at < now() - interval '1 day'");
		await pool.query('insert into contact_attempt (visitor, topic) values ($1, $2)', [
			visitor,
			topic
		]);
	} catch (err) {
		// Never log the visitor
		console.error('Contact limit check skipped:', err instanceof Error ? err.message : 'unknown');
	}
	return false;
}

// Sends the message to the right inbox as plain text. The sender is the Reply-To, so replying
// answers them. Throws if the email can't be sent.
export async function sendContact(values: ContactValues): Promise<void> {
	const topic = TOPICS.find((item) => item.id === values.topic);
	if (!topic) throw new Error('unknown topic');
	const lines = [
		'A message from the contact form on club.carrickdojo.com.',
		'',
		`Topic: ${topic.label}`,
		`Name: ${values.name || '(not given)'}`,
		`Email: ${values.email || '(not given)'}`,
		`Phone: ${values.phone || '(not given)'}`
	];
	if (values.phone && values.time) lines.push(`Best time to call: ${values.time}`);
	if (values.page) lines.push(`Page: ${values.page}`);
	if (topic.id === 'safeguarding') {
		lines.push('', 'No message. This person asked the Safeguarding Officer to contact them.');
	} else {
		lines.push('', 'Note:', values.note);
	}
	await sendEmail({
		to: ADDRESSES[topic.to],
		subject: `[Contact form] ${topic.label}`,
		text: lines.join('\n'),
		replyTo: values.email || undefined
	});
}
