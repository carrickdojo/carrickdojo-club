// Works out which pages in /courses belong to which course, for the menu and the landing page.
// A page belongs to a course when its name is the course's name plus a dash and more words: for
// example 'build-a-web-app-ninja-guide' belongs to the course 'build-a-web-app'.
import { sectionPages, type Page } from '#lib/content.ts';

/** One course: the page that introduces it, and the pages that belong to it (such as the guides) */
export interface Course {
	page: Page;
	parts: Page[];
}

/** True if `part` belongs to `course`, e.g. 'build-a-web-app-ninja-guide' and 'build-a-web-app' */
const belongsTo = (part: Page, course: Page) => part.name.startsWith(`${course.name}-`);

/**
 * Every course, in menu order. A page that belongs to another page's course is listed under that
 * course, and is not a course of its own.
 */
export function courses(): Course[] {
	const pages = sectionPages('courses');
	return pages
		.filter((item) => !pages.some((other) => belongsTo(item, other)))
		.map((item) => ({ page: item, parts: pages.filter((part) => belongsTo(part, item)) }));
}
