// The ninja belts, in the order a ninja earns them. It follows the CarrickDojo ninja advancement
// guidelines (carrickdojo.com, resources). The server and the browser both use this list, so it
// holds no secrets. The database stores only the `id`. To change a belt, edit a line here.
// `sessions` is the total number of sessions the guidelines ask for. Nothing checks it yet.
export const BELTS = [
	{ id: 'white', label: 'White', hex: '#f5f5f4', sessions: 5 },
	{ id: 'yellow', label: 'Yellow', hex: '#facc15', sessions: 10 },
	{ id: 'blue', label: 'Blue', hex: '#3b82f6', sessions: 15 },
	{ id: 'green', label: 'Green', hex: '#22c55e', sessions: 20 },
	{ id: 'orange', label: 'Orange', hex: '#fb923c', sessions: 25 },
	{ id: 'red', label: 'Red', hex: '#ef4444', sessions: 30 },
	{ id: 'purple', label: 'Purple', hex: '#8b5cf6', sessions: 35 },
	{ id: 'black', label: 'Black', hex: '#1c1917', sessions: 40 }
] as const;

export type BeltId = (typeof BELTS)[number]['id'];

// The highest belt in a list (they are in the order a ninja earns them), or undefined if there are none
export function topBelt(held: BeltId[]): BeltId | undefined {
	return BELTS.findLast((belt) => held.includes(belt.id))?.id;
}

// True if the text is the ID of a belt on our list. The `value is BeltId` part tells TypeScript
// that after this check the text can be used as a belt.
export function isBelt(value: unknown): value is BeltId {
	return BELTS.some((belt) => belt.id === value);
}
