// Talking to our Cloudflare R2 buckets (where the library's picture and sound files live). Server
// code only: the keys are secret settings (see src/env.ts) and never leave the server. Requests are
// signed with `aws4fetch`, because R2 speaks the same language as Amazon S3. The pictures and the
// sounds are in two buckets, and both use the same address and keys.
import {
	R2_ACCESS_KEY_ID,
	R2_BUCKET,
	R2_ENDPOINT,
	R2_SECRET_ACCESS_KEY,
	R2_SOUNDS_BUCKET
} from '$app/env/private';
import { AwsClient } from 'aws4fetch';

// Which bucket a file is in
export type Store = 'pictures' | 'sounds';
const bucketOf = (store: Store): string | undefined =>
	store === 'sounds' ? R2_SOUNDS_BUCKET : R2_BUCKET;

// Can the site store files? False until the address, the keys and that store's bucket are set.
export function storeReady(store: Store): boolean {
	return Boolean(R2_ENDPOINT && bucketOf(store) && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY);
}

// Can the site upload pictures? (The picture library's own name for storeReady('pictures').)
export const uploadsReady = (): boolean => storeReady('pictures');

let signer: AwsClient | undefined;

function client(): AwsClient {
	if (!R2_ENDPOINT || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY)
		throw new Error('The R2 settings are not set');
	signer ??= new AwsClient({
		accessKeyId: R2_ACCESS_KEY_ID,
		secretAccessKey: R2_SECRET_ACCESS_KEY,
		service: 's3',
		region: 'auto'
	});
	return signer;
}

const objectUrl = (store: Store, file: string): string => {
	if (!bucketOf(store)) throw new Error('The R2 bucket is not set');
	return `${R2_ENDPOINT}/${bucketOf(store)}/${encodeURIComponent(file)}`;
};

// Stores a file under a name that is never used again, so browsers may keep it for a year.
// Returns undefined if it worked, or a short message if it did not.
export async function putObject(
	file: string,
	body: Uint8Array<ArrayBuffer>,
	contentType: string,
	store: Store = 'pictures'
): Promise<string | undefined> {
	try {
		const response = await client().fetch(objectUrl(store, file), {
			method: 'PUT',
			body,
			headers: {
				'Content-Type': contentType,
				'Cache-Control': 'public, max-age=31536000, immutable'
			}
		});
		return response.ok ? undefined : `The file store refused the file (error ${response.status}).`;
	} catch {
		return 'Could not reach the file store. Try again in a minute.';
	}
}

// Removes a file. A file that is already gone is fine; any other refusal throws.
export async function deleteObject(file: string, store: Store = 'pictures'): Promise<void> {
	const response = await client().fetch(objectUrl(store, file), { method: 'DELETE' });
	if (!response.ok && response.status !== 404)
		throw new Error(`The file store refused to remove a file (${response.status})`);
}
