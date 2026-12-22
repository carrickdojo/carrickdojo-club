// How a member wants to be credited when they share something they made (a sound, and later a
// project or a look). Used by the browser and the server. It holds no secrets.
//
// There are two levels, so a member stays in charge:
// 1. A DEFAULT for everything they share. It is set on the Account page and saved in
//    `profile.credit`.
// 2. A choice for ONE project, which can say "use my default" or pick something else. It is saved in
//    `project.credit`.
//
// Credit only ever uses the member's nickname (never their real name or email), and the default
// is "a ninja", so nobody is named unless they choose it. (CC BY licences need a credit by their
// terms. The licence step of the sounds library will deal with that when it is built.)

// What a member can pick as their default, with the words shown beside each
export const CREDIT_CHOICES = [
	{
		id: 'ninja',
		label: 'A ninja',
		help: 'Your work says "by a ninja". Nobody can tell it is yours.'
	},
	{
		id: 'nickname',
		label: 'My nickname',
		help: 'Your work says "by" and your nickname. Other members can see who made it.'
	},
	{
		id: 'none',
		label: 'No credit',
		help: 'Your work shows no name at all.'
	}
] as const;

export type CreditChoice = (typeof CREDIT_CHOICES)[number]['id'];

// The first choice is the one a new member starts with
export const DEFAULT_CREDIT: CreditChoice = CREDIT_CHOICES[0].id;

// What one project can say: one of the three above, or "use my default"
export type ProjectCredit = CreditChoice | 'default';

export function isCreditChoice(value: unknown): value is CreditChoice {
	return CREDIT_CHOICES.some((choice) => choice.id === value);
}

// Makes anything into a valid default: an unknown value becomes the starting choice
export function cleanCredit(value: unknown): CreditChoice {
	return isCreditChoice(value) ? value : DEFAULT_CREDIT;
}

// Makes anything into a valid choice for one project: an unknown value becomes "use my default"
export function cleanProjectCredit(value: unknown): ProjectCredit {
	return value === 'default' || isCreditChoice(value) ? value : 'default';
}

// The choice that counts for one project: its own, or the member's default if it says "default"
export function resolveCredit(project: ProjectCredit, memberDefault: CreditChoice): CreditChoice {
	return project === 'default' ? memberDefault : project;
}

// The words to show under a shared thing, such as "by Sam", "by a ninja" or nothing at all
export function creditText(choice: CreditChoice, nickname: string): string {
	if (choice === 'nickname') return `by ${nickname}`;
	if (choice === 'ninja') return 'by a ninja';
	return '';
}
