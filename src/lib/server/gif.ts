// Makes an animated GIF from a pixel picture, for animated avatars. Server code only.
//
// A GIF is a small, old picture format that every browser can show moving. Ours is simple: one
// shared list of colours (colour 0 is "see through", our colours come after it), and each frame
// is the picture's pixel numbers squeezed with LZW, GIF's squeezing method. The numbers in a pixel
// picture already match this list, so no colour matching is needed.

// Squeezes pixel numbers with LZW. `minCode` is the number of bits one pixel number needs.
function lzw(indices: Uint8Array, minCode: number): number[] {
	const clear = 1 << minCode;
	const end = clear + 1;
	const bytes: number[] = [];
	let buffer = 0;
	let bits = 0;
	const emit = (code: number, size: number): void => {
		buffer |= code << bits;
		bits += size;
		while (bits >= 8) {
			bytes.push(buffer & 255);
			buffer >>= 8;
			bits -= 8;
		}
	};
	let size = minCode + 1;
	let next = end + 1;
	let table = new Map<number, number>();
	// After a new entry is added, the codes may need one more bit
	const grow = (): void => {
		if (next - 1 === 1 << size && size < 12) size += 1;
	};
	emit(clear, size);
	let prefix = indices[0];
	for (let index = 1; index < indices.length; index += 1) {
		const value = indices[index];
		const key = (prefix << 8) | value;
		const found = table.get(key);
		if (found !== undefined) {
			prefix = found;
			continue;
		}
		emit(prefix, size);
		table.set(key, next);
		next += 1;
		grow();
		if (next === 4096) {
			// The table is full: tell the reader to start again
			emit(clear, size);
			table = new Map();
			size = minCode + 1;
			next = end + 1;
		}
		prefix = value;
	}
	emit(prefix, size);
	next += 1;
	grow();
	emit(end, size);
	if (bits > 0) bytes.push(buffer & 255);
	return bytes;
}

const word = (value: number): number[] => [value & 255, (value >> 8) & 255];

// `palette` is the picture's colours as red, green, blue (0 to 255). Each frame has the pixel
// numbers (0 is see through, 1 is the first colour, and so on) and how long to show it.
export function encodeGif(
	width: number,
	height: number,
	palette: [number, number, number][],
	frames: { pixels: Uint8Array; ms: number }[]
): Buffer {
	// 64 colours' worth of table is room for 0 (see through) and up to 32 colours, and more
	const tableBits = 6;
	const out: number[] = [...Buffer.from('GIF89a')];
	out.push(...word(width), ...word(height), 0x80 | (5 << 4) | (tableBits - 1), 0, 0);
	const table = new Array<number>(3 << tableBits).fill(0);
	palette.forEach((colour, at) => table.splice((at + 1) * 3, 3, ...colour));
	out.push(...table);
	// Play for ever
	out.push(0x21, 0xff, 0x0b, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0);
	for (const frame of frames) {
		// Colour 0 is see through, and each frame is cleared before the next is drawn
		const centiseconds = Math.max(2, Math.round(frame.ms / 10));
		out.push(0x21, 0xf9, 4, (2 << 2) | 1, ...word(centiseconds), 0, 0);
		out.push(0x2c, ...word(0), ...word(0), ...word(width), ...word(height), 0);
		out.push(tableBits);
		const data = lzw(frame.pixels, tableBits);
		for (let at = 0; at < data.length; at += 255) {
			const part = data.slice(at, at + 255);
			out.push(part.length, ...part);
		}
		out.push(0);
	}
	out.push(0x3b);
	return Buffer.from(out);
}
