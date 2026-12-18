// A line-by-line comparison of two versions of a page, for the review screen's "Changes" tab. It
// finds the longest run of lines the two share and marks the rest as added or removed.

export type DiffLine = { kind: 'same' | 'added' | 'removed' | 'gap'; text: string };

// Too many lines to compare quickly. The screen then points to GitHub instead.
const MAX_CELLS = 4_000_000;

/**
 * Compares the old text with the new. Unchanged stretches are cut down to `context` lines around
 * each change, with a "gap" line saying how many were left out. Returns undefined if the pages are
 * too big to compare here.
 */
export function diffLines(before: string, after: string, context = 2): DiffLine[] | undefined {
	const a = before.replaceAll('\r\n', '\n').split('\n');
	const b = after.replaceAll('\r\n', '\n').split('\n');

	// Lines that start or end the same in both need no comparing
	let start = 0;
	while (start < a.length && start < b.length && a[start] === b[start]) start++;
	let endA = a.length;
	let endB = b.length;
	while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
		endA--;
		endB--;
	}

	const middleA = a.slice(start, endA);
	const middleB = b.slice(start, endB);
	if (middleA.length * middleB.length > MAX_CELLS) return undefined;

	// lengths[i][j]: how long a shared run is, looking at middleA from i and middleB from j
	const width = middleB.length + 1;
	const lengths = new Uint32Array((middleA.length + 1) * width);
	for (let i = middleA.length - 1; i >= 0; i--) {
		for (let j = middleB.length - 1; j >= 0; j--) {
			lengths[i * width + j] =
				middleA[i] === middleB[j]
					? (lengths[(i + 1) * width + j + 1] ?? 0) + 1
					: Math.max(lengths[(i + 1) * width + j] ?? 0, lengths[i * width + j + 1] ?? 0);
		}
	}

	const all: DiffLine[] = a.slice(0, start).map((text) => ({ kind: 'same', text }));
	let i = 0;
	let j = 0;
	while (i < middleA.length || j < middleB.length) {
		if (i < middleA.length && j < middleB.length && middleA[i] === middleB[j]) {
			all.push({ kind: 'same', text: middleA[i] ?? '' });
			i++;
			j++;
		} else if (
			i < middleA.length &&
			(j === middleB.length ||
				(lengths[(i + 1) * width + j] ?? 0) >= (lengths[i * width + j + 1] ?? 0))
		) {
			// A removed line comes before the line that replaced it
			all.push({ kind: 'removed', text: middleA[i] ?? '' });
			i++;
		} else {
			all.push({ kind: 'added', text: middleB[j] ?? '' });
			j++;
		}
	}
	for (const text of a.slice(endA)) all.push({ kind: 'same', text });

	// Keep only the lines near a change
	const near = new Set<number>();
	all.forEach((line, index) => {
		if (line.kind === 'same') return;
		for (let k = Math.max(0, index - context); k <= Math.min(all.length - 1, index + context); k++)
			near.add(k);
	});
	const out: DiffLine[] = [];
	let skipped = 0;
	all.forEach((line, index) => {
		if (near.has(index)) {
			if (skipped > 0) out.push({ kind: 'gap', text: `${skipped} unchanged lines` });
			skipped = 0;
			out.push(line);
		} else skipped++;
	});
	if (skipped > 0 && out.length > 0) out.push({ kind: 'gap', text: `${skipped} unchanged lines` });
	return out;
}
