// The Python challenges, read from src/content/python-challenges.json. To add one, add an entry to
// that file (see "Add a Python challenge" in the team docs). The build stops if an entry is wrong
// (see scripts/check-content.mjs). The terminal challenges are a separate file, but a challenge of
// either kind is saved the same way (see src/lib/server/challenge-progress.ts).
import data from '../content/python-challenges.json';

// One test: the program is run with these answers to input(), and what it prints must match `output`
export type PythonTest = { inputs: string[]; output: string };

export type PythonChallenge = {
	id: string;
	// The task in a few words, and then the task in full, with an example
	title: string;
	task: string;
	hint: string;
	// What goes in the code box when the member starts the challenge
	starter: string;
	tests: PythonTest[];
	// Words the program has to use (such as "for"), and words it must not use (such as "sorted")
	uses?: string[];
	avoid?: string[];
};

export type PythonSet = {
	id: string;
	title: string;
	icon: string;
	intro: string;
	challenges: PythonChallenge[];
};

export const PYTHON_SETS = data.sets as PythonSet[];

// The set with this ID, or undefined if there is none
export function findPythonSet(id: string): PythonSet | undefined {
	return PYTHON_SETS.find((set) => set.id === id);
}

// Printed text made ready for comparing: no spaces at the end of a line, no empty lines at the end.
// Everything else (capital letters, spaces inside a line) has to match exactly.
export function tidyOutput(text: string): string {
	const lines = text.replaceAll('\r', '').split('\n');
	return lines
		.map((line) => line.trimEnd())
		.join('\n')
		.replace(/\n+$/, '');
}

// The program with its # comments taken out, so a word in a comment does not count as used
function withoutComments(code: string): string {
	return code.replace(/#.*$/gm, '');
}

function hasWord(code: string, word: string): boolean {
	return new RegExp(`\\b${word}\\b`).test(withoutComments(code));
}

// What is wrong with the words the program uses, in a sentence for the member, or undefined if it is fine
export function wordProblem(code: string, challenge: PythonChallenge): string | undefined {
	for (const word of challenge.uses ?? [])
		if (!hasWord(code, word)) return `This challenge needs your program to use ${word}.`;
	for (const word of challenge.avoid ?? [])
		if (hasWord(code, word)) return `This challenge says not to use ${word}. Work it out yourself.`;
	return undefined;
}
