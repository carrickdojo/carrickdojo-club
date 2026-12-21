// The Leaving Certificate Computer Science outcomes, read from src/content/lc-cs-2027.json (the final
// specification, for introduction in September 2027; the wording is ours, the numbers are the
// specification's). Achievements name the outcomes they cover with `outcomes` in achievements.json,
// as "<spec id>:<number>", for example "lc-cs-2027:2.19". The spec id is part of the tag so a later
// specification can be added as a second file without breaking anything already awarded. The build
// checks the file and every tag (see scripts/check-content.mjs). The server and the browser both use
// this, so it holds no secrets.
import data from '../content/lc-cs-2027.json';

export type Outcome = {
	// The tag achievements use, such as "lc-cs-2027:2.19"
	ref: string;
	// The specification's number, such as "2.19"
	id: string;
	text: string;
	topic: string;
	strand: string;
};
// `blurb` is a short plain-words line about what the topic (or strand) means, shown on My stats
export type Topic = {
	id: string;
	title: string;
	blurb: string;
	strand: string;
	outcomes: Outcome[];
};

export const SPEC = {
	id: data.id,
	title: data.title,
	published: data.published,
	source: data.source
};
export const STRANDS: { id: string; title: string; blurb: string }[] = data.strands.map(
	(strand) => ({ id: strand.id, title: strand.title, blurb: strand.blurb })
);
export const TOPICS: Topic[] = data.strands.flatMap((strand) =>
	strand.topics.map((topic) => ({
		id: topic.id,
		title: topic.title,
		blurb: topic.blurb,
		strand: strand.id,
		outcomes: topic.outcomes.map((outcome) => ({
			ref: `${data.id}:${outcome.id}`,
			id: outcome.id,
			text: outcome.text,
			topic: topic.id,
			strand: strand.id
		}))
	}))
);
export const OUTCOMES: Outcome[] = TOPICS.flatMap((topic) => topic.outcomes);

// The outcome with this tag, or undefined if there is none
export function findOutcome(ref: string): Outcome | undefined {
	return OUTCOMES.find((outcome) => outcome.ref === ref);
}

// Splits a tag such as "lc-cs-2027:2.19" into the specification's id and the outcome's number
export function splitRef(ref: string): { spec: string; outcome: string } {
	const [spec = '', outcome = ''] = ref.split(':');
	return { spec, outcome };
}
