// The parts of the Motion library the site uses. Only `loadMotion()` in animate.ts imports this, and
// only when something animates. It names what it needs (instead of loading the whole library) so the
// build can leave out the rest. To use another part of Motion, add it here.
export { animate, stagger } from 'motion';
