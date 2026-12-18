// Makes a big picture smaller in the browser before it is sent, so an upload stays small and quick
// (the server then makes it smaller still). SVG drawings and pictures that are already small are
// left alone. If the browser cannot do it, the original is sent as it is.
const MAX_SIDE = 2000;

export async function shrinkImage(file: File): Promise<File> {
	if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') return file;
	try {
		const bitmap = await createImageBitmap(file);
		const longest = Math.max(bitmap.width, bitmap.height);
		// Small enough already: both in bytes and in size
		if (file.size <= 1_500_000 && longest <= MAX_SIDE + 400) {
			bitmap.close();
			return file;
		}
		const scale = Math.min(1, MAX_SIDE / longest);
		const canvas = document.createElement('canvas');
		canvas.width = Math.max(1, Math.round(bitmap.width * scale));
		canvas.height = Math.max(1, Math.round(bitmap.height * scale));
		canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
		bitmap.close();
		const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.85));
		// Some browsers cannot write WebP and give back PNG instead; keep whichever is smaller
		if (!blob || blob.size >= file.size) return file;
		const name = file.name.replace(/\.[^.]*$/, '') || 'picture';
		return new File([blob], `${name}.${blob.type === 'image/webp' ? 'webp' : 'png'}`, {
			type: blob.type
		});
	} catch {
		return file;
	}
}
