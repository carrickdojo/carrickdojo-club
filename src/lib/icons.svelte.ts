// Which icon set the site is showing. Lucide is the club's own set and is always there. The other
// sets are loaded only when a member chooses one, so nobody else downloads them. Until a set has
// arrived, icons are drawn in Lucide (so there is never a gap), then they swap.
import type { Component } from 'svelte';
import type { IconSetId } from '#lib/look.ts';
import type { IconName } from '#lib/icons/lucide.ts';

class IconSets {
	// The set a member chose (Lucide when nobody is signed in)
	set = $state<IconSetId>('lucide');
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	phosphor = $state.raw<Record<IconName, Component<any>>>();
	pixel = $state.raw<Record<IconName, string>>();

	// Loads a set if it is not here yet (safe to call more than once)
	async load(id: IconSetId): Promise<void> {
		try {
			if (id === 'phosphor' && !this.phosphor) {
				this.phosphor = (await import('#lib/icons/phosphor.ts')).PHOSPHOR;
			} else if (id === 'pixel' && !this.pixel) {
				this.pixel = (await import('#lib/icons/pixel.ts')).PIXEL;
			}
		} catch {
			// The set could not be fetched (offline, say): icons stay in Lucide
		}
	}

	// Shows a set everywhere, loading it first
	use(id: IconSetId): void {
		this.set = id;
		void this.load(id);
	}
}

export const icons = new IconSets();
