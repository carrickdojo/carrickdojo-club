// Talking to our Cloudflare R2 bucket (where the library's picture files live). Server code only:
// the keys are secret settings (see src/env.ts) and never leave the server. Requests are signed
// with `aws4fetch`, because R2 speaks the same language as Amazon S3.
import { R2_ACCESS_KEY_ID, R2_BUCKET, R2_ENDPOINT, R2_SECRET_ACCESS_KEY } from '$app/env/private';
import { AwsClient } from 'aws4fetch';

// Can the site upload pictures? False until all four R2 settings are set.
export function uploadsReady(): boolean {
	return Boolean(R2_ENDPOINT && R2_BUCKET && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY);
}

let signer: AwsClient | undefined;

function client(): AwsClient {
	if (!uploadsReady()) throw new Error('The R2 settings are not set');
	signer ??= new AwsClient({
		accessKeyId: R2_ACCESS_KEY_ID!,
		secretAccessKey: R2_SECRET_ACCESS_KEY!,
		service: 's3',
		region: 'auto'
	});
	return signer;
}

const objectUrl = (file: string): string =>
	`${R2_ENDPOINT}/${R2_BUCKET}/${encodeURIComponent(file)}`;

// Stores a file under a name that is never used again, so browsers may keep it for a year.
// Returns undefined if it worked, or a short message if it did not.
export async function putObject(
	file: string,
	body: Uint8Array<ArrayBuffer>,
	contentType: string
): Promise<string | undefined> {
	try {
		const response = await client().fetch(objectUrl(file), {
			method: 'PUT',
			body,
			headers: {
				'Content-Type': contentType,
				'Cache-Control': 'public, max-age=31536000, immutable'
			}
		});
		return response.ok
			? undefined
			: `The picture store refused the file (error ${response.status}).`;
	} catch {
		return 'Could not reach the picture store. Try again in a minute.';
	}
}

// Removes a file. A file that is already gone is fine; any other refusal throws.
export async function deleteObject(file: string): Promise<void> {
	const response = await client().fetch(objectUrl(file), { method: 'DELETE' });
	if (!response.ok && response.status !== 404)
		throw new Error(`The picture store refused to remove a file (${response.status})`);
}
