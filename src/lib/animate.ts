// The Motion animation library (https://motion.dev), loaded only when something needs it, so pages
// that do not animate never download it. Use `loadMotionMini()` for simple movement (it is about 3 kB)
// and `loadMotion()` for springs, staggers and animating transforms one at a time (about 17 kB).
// To use another part of Motion, add it to animate-full.ts (the build leaves out what is not named).
// Whether something is allowed to move is NOT decided here: ask `motion.allowed('<part>')` from
// `#lib/motion.svelte.ts` first, as the code standards say.
export const loadMotion = () => import('#lib/animate-full.ts');
export const loadMotionMini = () => import('#lib/animate-mini.ts');

// A springy feel the site's animations share
export const SPRING = { type: 'spring', stiffness: 260, damping: 18 } as const;
