// The club gallery: ready-made looks made by the club, each with a name, to try in one press. Only
// the club adds to it (a gallery of members' own looks would need names and moderation, which needs
// the Safeguarding Officer first). Every look goes through `cleanLook`, so it can only use the site's
// fixed lists, and a custom colour that is hard to read is cut back to the plain scheme. To add one,
// add a line here and check it on the Look page in both day and night. Accessibility looks (High
// contrast, easy to read) must always stay free: nothing in here is ever locked.
import { cleanLook, type Look } from '#lib/look.ts';

export type GalleryLook = { id: string; name: string; blurb: string; look: Look };

const entry = (
	id: string,
	name: string,
	blurb: string,
	look: Record<string, unknown>
): GalleryLook => ({
	id,
	name,
	blurb,
	look: cleanLook(look)
});

export const GALLERY: GalleryLook[] = [
	entry('hacker', 'Hacker terminal', 'Black and white, code fonts, circuit lines.', {
		preset: 'ink',
		radius: 'sharp',
		fonts: { body: 'jetbrains-mono', heading: 'vt323' },
		icons: 'pixel',
		art: { pattern: 'circuit', strength: 'normal' }
	}),
	entry('arcade', 'Retro arcade', 'Chunky pixels and a game-console heading.', {
		preset: 'grape',
		radius: 'sharp',
		fonts: { body: 'lexend', heading: 'press-start-2p' },
		icons: 'pixel',
		art: { pattern: 'pixels', strength: 'normal' }
	}),
	entry('ocean-lab', 'Ocean lab', 'Cool blues, rounded corners and gentle waves.', {
		preset: 'ocean',
		radius: 'round',
		fonts: { body: 'lexend', heading: 'geist-mono' },
		icons: 'phosphor',
		art: { pattern: 'waves', strength: 'faint' }
	}),
	entry('forest-walk', 'Forest walk', 'Leafy greens with a friendly hand-written heading.', {
		preset: 'forest',
		radius: 'round',
		fonts: { body: 'nunito', heading: 'patrick-hand' },
		icons: 'phosphor',
		art: { pattern: 'dots', strength: 'faint' }
	}),
	entry('sunset-studio', 'Sunset studio', 'Warm colours, a bold heading and confetti.', {
		preset: 'sunset',
		radius: 'round',
		fonts: { body: 'fredoka', heading: 'lilita-one' },
		icons: 'phosphor',
		art: { pattern: 'confetti', strength: 'faint' }
	}),
	entry('night-sky', 'Night sky', 'Deep purples with sparkles and a swirly heading.', {
		preset: 'grape',
		radius: 'soft',
		fonts: { body: 'montserrat', heading: 'caveat' },
		icons: 'lucide',
		art: { pattern: 'sparkles', strength: 'normal' }
	}),
	entry('notebook', 'Paper notebook', 'Hand-written fonts on graph paper.', {
		preset: 'classic',
		radius: 'soft',
		fonts: { body: 'patrick-hand', heading: 'schoolbell' },
		icons: 'lucide',
		art: { pattern: 'grid', strength: 'faint' }
	}),
	entry('comic', 'Comic corner', 'Comic-book words with big round corners.', {
		preset: 'sunset',
		radius: 'round',
		fonts: { body: 'comic-neue', heading: 'bangers' },
		icons: 'phosphor',
		art: { pattern: 'dots', strength: 'normal' }
	}),
	entry('calm-reader', 'Calm reader', 'Easy-to-read letters, larger text and no pattern.', {
		preset: 'classic',
		radius: 'soft',
		fonts: { body: 'atkinson', heading: 'atkinson' },
		icons: 'phosphor',
		text: 'large',
		art: { pattern: 'none', strength: 'faint' }
	}),
	entry('crisp', 'Crisp contrast', 'The strongest contrast, with larger text.', {
		preset: 'contrast',
		radius: 'sharp',
		fonts: { body: 'atkinson', heading: 'atkinson' },
		icons: 'lucide',
		text: 'large',
		art: { pattern: 'none', strength: 'faint' }
	})
];
