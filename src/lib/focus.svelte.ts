// "Focus mode": a tool can ask for the whole window. While it is on, the header and footer slide
// out of the way (point at the top or bottom edge to bring them back), and the tool covers the
// rest. The root layout reads this, and a tool writes to it. It is never saved: every page starts
// with focus mode off, and a tool must switch it off when it goes away.
class Focus {
	on = $state(false);

	toggle(): void {
		this.on = !this.on;
	}
}

export const focus = new Focus();
