// The friendly names that are the addresses of members' projects, such as calm-red-fox-river.
// A name is an adjective, a colour, an animal and a place, so it is easy to read out and remember.
//
// - The name is made at random. Members never choose it, so a name can never hold a real name,
//   a school or anything rude.
// - It is made once, when the project is made, and never changes (a changed address would break
//   links people were given).
// - It is NOT a secret. Who may open a project is decided by `getProject` in
//   `src/lib/server/projects.ts`, never by the name being hard to guess.
// - The words are in `src/content/project-words.json`, which `pnpm run check:content` checks.
//   The database migration (`scripts/db-migrate.mjs`) has its own small copy of `makeProjectName`
//   (it is plain JavaScript and cannot import this file): keep the two in step.
import words from '../content/project-words.json';

// Three or four lowercase words joined by hyphens. Used to tell a name from a project's UUID, and to
// refuse anything else before the database is asked.
const SLUG = /^[a-z]+(?:-[a-z]+){2,3}$/;
export const isProjectSlug = (value: string): boolean => value.length <= 60 && SLUG.test(value);

// One random item from a list
function pick(list: readonly string[]): string {
	const roll = new Uint32Array(1);
	crypto.getRandomValues(roll);
	return list[roll[0] % list.length];
}

// A new name, such as "calm-red-fox-river". Two projects can get the same name by chance, so the
// database insert tries again with a new name when that happens (see `insertWithName`).
export function makeProjectName(): string {
	return [words.adjectives, words.colours, words.animals, words.places].map(pick).join('-');
}
