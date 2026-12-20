---
title: Add a learn page
description: Where Learn pages live, the two sections (guides and topics), and how to write, review and publish one.
order: 7
level: beginner
volatility: low
status: needs-review
published: true
assisted: true
related:
  [team/how-it-works/content-pages, team/how-to/add-a-course-page, team/how-to/review-a-docs-page]
tags: [content]
icon: '📖'
created: '2026-12-20'
updated: '2026-12-20'
revisions: 1
---

Learn is a set of public pages at `/learn` for ninjas and parents: how computers and Linux work, and how to try them safely. They are [content pages](/team/how-it-works/content-pages), with the same front matter, review log and badges as the other areas.

## Where they live

Each page is a Markdown file in a section folder of `src/content/learn/`:

| Folder    | For                                              | Example address          |
| --------- | ------------------------------------------------ | ------------------------ |
| `guides/` | Steps to do something, such as making a live USB | `/learn/guides/my-guide` |
| `topics/` | An explanation of an idea, such as what an OS is | `/learn/topics/my-topic` |

The sections and their order are in `src/content/learn/sections.ts`. The area's defaults are in `src/content/learn/section.ts`: the audience is everyone, and a mentor must review a page before it can be published. The routes are in `src/routes/(public)/learn/`: a menu down the side, and a landing page at `/learn` that lists every published page.

## Writing one

1. Make a file in `src/content/learn/guides/` or `src/content/learn/topics/` with the front matter described in [Docs front matter](/team/reference/docs-front-matter). Leave `published: false` until it is reviewed. Don't put a colon in the `title`, because YAML reads it wrongly.
2. Set `audience` to `ninja` or `parent` if the page is for one of them. It is only a label.
3. Write it in Markdown, in short steps and plain words. The callouts and diagrams in [Add a course page](/team/how-to/add-a-course-page) work here too.
4. Run `pnpm run docs:dates` to fill in the dates and revisions.

## Icons and pictures

Make Learn pages colourful. Put an emoji at the start of each heading and list item, and set the `icon` in the front matter. For a picture, use one from the picture library (`src/content/images.json`, shown on the Images page) as an `<img>` tag with its address, its `alt` text and its `width` and `height`. Use pictures of things and cartoons, never photos or pictures of people. The `image` setting in the front matter only takes a file in the page's own folder, so for library pictures use the tag in the text instead. For example, to float a small picture on the right:

```html
<img
	src="https://images.carrickdojo.com/laptop.svg"
	alt="A laptop showing lines of code"
	width="120"
	height="120"
	class="float-right m-0 mb-2 ml-4 w-32"
/>
```

## Steps that can lose data

Any step that can lose someone's files (writing to a USB stick, changing partitions, installing over another system) gets a warning callout **before** the step, and says what is lost and how to back up first:

```md
:::warning[Data loss risk]
Writing the image erases everything on the USB stick. Back up anything you want to keep first.
:::
```

## Review and publishing

A Learn page needs a mentor's review before it can be published. Log it like a docs review, with the page name starting `learn/`, for example `learn/guides/my-guide`. Then set `status` to `reviewed` and `published` to `true`. A published page with no mentor review stops the production build. See [Review a docs page](/team/how-to/review-a-docs-page).

The **Learn** link in the menu only appears once at least one page is published.
