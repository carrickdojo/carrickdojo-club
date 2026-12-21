// The terminal simulator: a pretend Linux terminal that runs in the browser. See README.md.
export { createTerminal, newState, WELCOME_LINES } from './engine.ts';
export type { Completion, RunResult, Terminal } from './engine.ts';
export type { EditRequest, OutputLine, TerminalState } from './types.ts';
export { isDone } from './challenges.ts';
export type { Check } from './challenges.ts';
