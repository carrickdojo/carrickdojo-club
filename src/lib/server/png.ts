// Makes a PNG picture from raw colours. Server code only. A PNG is a signature, then "chunks" (the
// size, the picture data, the end), each with a check number so a damaged file can be noticed.
import { deflateSync } from 'node:zlib';

// The check number (CRC-32) each chunk carries. The table is worked out once.
const table = new Uint32Array(256).map((_, n) => {
	let value = n;
	for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
	return value >>> 0;
});

function crc(bytes: Uint8Array): number {
	let value = 0xffffffff;
	for (const byte of bytes) value = table[(value ^ byte) & 0xff] ^ (value >>> 8);
	return (value ^ 0xffffffff) >>> 0;
}

function chunk(type: string, body: Uint8Array): Buffer {
	const out = Buffer.alloc(12 + body.length);
	out.writeUInt32BE(body.length, 0);
	out.write(type, 4, 'ascii');
	out.set(body, 8);
	out.writeUInt32BE(crc(out.subarray(4, 8 + body.length)), 8 + body.length);
	return out;
}

// `rgba` holds four numbers (red, green, blue, see-through-ness) for each pixel, row by row
export function encodePng(width: number, height: number, rgba: Uint8Array): Buffer {
	const header = Buffer.alloc(13);
	header.writeUInt32BE(width, 0);
	header.writeUInt32BE(height, 4);
	header[8] = 8; // 8 bits for each colour number
	header[9] = 6; // colour with see-through-ness
	// Each row starts with a 0, which means "this row is stored as it is"
	const raw = Buffer.alloc((width * 4 + 1) * height);
	for (let y = 0; y < height; y += 1) {
		raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
	}
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk('IHDR', header),
		chunk('IDAT', deflateSync(raw)),
		chunk('IEND', new Uint8Array(0))
	]);
}
