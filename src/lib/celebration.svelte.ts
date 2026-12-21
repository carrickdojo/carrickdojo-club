// The achievements a signed-in member has earned but not yet celebrated. The header turns this on
// when it finds someone signed in; after that, `refresh()` asks the site what is new (on every page
// change, and after something that can earn an achievement, such as saving a typing lesson), and
// AchievementCelebration shows them one after another and says when each has been seen.
import { resolve } from '$app/paths';

type Item = { id: string; awardedAt: string };

class Celebration {
	enabled = $state(false);
	queue = $state<Item[]>([]);
	// Everything asked for already on this page, so one is never shown twice
	private known = new Set<string>();
	private asking = false;

	enable(): void {
		this.enabled = true;
		void this.refresh();
	}

	async refresh(): Promise<void> {
		if (!this.enabled || this.asking) return;
		this.asking = true;
		try {
			const response = await fetch(resolve('/api/celebrate'));
			if (!response.ok) return;
			const answer = (await response.json()) as { items?: Item[] };
			const fresh = (answer.items ?? []).filter((item) => !this.known.has(item.id));
			for (const item of fresh) this.known.add(item.id);
			if (fresh.length > 0) this.queue = [...this.queue, ...fresh];
		} catch {
			// Nothing to celebrate this time
		} finally {
			this.asking = false;
		}
	}

	// This one has been seen: take it off the list and tell the site
	finish(id: string): void {
		this.queue = this.queue.filter((item) => item.id !== id);
		void fetch(resolve('/api/celebrate'), {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ ids: [id] })
		}).catch(() => {});
	}
}

export const celebration = new Celebration();
