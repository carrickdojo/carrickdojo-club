<script lang="ts">
	// The contact form. Most boxes show for every topic. The Safeguarding topic has no note: it only
	// asks how to reach the person, and the Safeguarding Officer makes contact. If the site can't send
	// email, the page shows the address instead of the form.
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { EMPTY_VALUES, HELLO_ADDRESS, LIMITS, TOPICS } from '#lib/contact.ts';
	import type { PageProps } from './$types';
	import BugIcon from '@lucide/svelte/icons/bug';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import HandHeartIcon from '@lucide/svelte/icons/hand-heart';
	import InfoIcon from '@lucide/svelte/icons/info';
	import LightbulbIcon from '@lucide/svelte/icons/lightbulb';
	import MailIcon from '@lucide/svelte/icons/mail';
	import MessageCircleIcon from '@lucide/svelte/icons/message-circle';
	import PhoneIcon from '@lucide/svelte/icons/phone';
	import QuestionIcon from '@lucide/svelte/icons/circle-question-mark';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import UserPlusIcon from '@lucide/svelte/icons/user-plus';
	import Page from '#lib/components/Page.svelte';

	let { data, form }: PageProps = $props();

	// What was typed, so it is still there if the form comes back with a problem. The page is made
	// again with the answer, so the first value is the one that matters.
	// svelte-ignore state_referenced_locally
	const start = form && 'values' in form && form.values ? form.values : EMPTY_VALUES;
	// A link such as /contact?topic=volunteering picks that topic ahead of time
	const asked = page.url.searchParams.get('topic') ?? '';
	let topic = $state(start.topic || (TOPICS.some((item) => item.id === asked) ? asked : ''));
	let note = $state(start.note);

	let safeguarding = $derived(topic === 'safeguarding');
	let website = $derived(topic === 'website');

	// One icon for each topic, in the same order as TOPICS
	const icons = {
		question: QuestionIcon,
		joining: UserPlusIcon,
		volunteering: HandHeartIcon,
		suggestion: LightbulbIcon,
		other: MessageCircleIcon,
		website: BugIcon,
		safeguarding: ShieldCheckIcon
	};

	const box = 'w-full rounded border border-muted/50 bg-bg px-3 py-2';
	const label = 'block font-semibold';
</script>

<svelte:head>
	<title>Contact us | CarrickDojo Club</title>
</svelte:head>

<Page>
	<header class="mb-5 flex items-center gap-3">
		<MailIcon class="size-8 text-accent" aria-hidden="true" />
		<div>
			<h1 class="text-3xl font-bold">Contact us</h1>
			<p class="text-muted">We will get back to you by email or phone.</p>
		</div>
	</header>

	{#if form?.sent}
		<div class="max-w-xl">
			<p role="status" class="pop mb-4 flex items-center gap-3 text-lg font-semibold">
				<CircleCheckIcon class="size-8 shrink-0 text-accent" aria-hidden="true" />
				<span>
					{#if form.topic === 'safeguarding'}
						Thank you. Our Safeguarding Officer will contact you.
					{:else}
						Thank you. Your message has been sent. We will be in touch.
					{/if}
				</span>
			</p>
			<p><a href={resolve('/(public)')} class="underline">Back to the home page</a></p>
		</div>
	{:else if !data.ready}
		<p class="mb-4">
			The contact form is not working just now. Please email us at
			<a href="mailto:{HELLO_ADDRESS}" class="underline">{HELLO_ADDRESS}</a>.
		</p>
	{:else}
		<p class="mb-5 flex items-start gap-2 border-l-4 border-accent bg-accent/10 p-3 text-sm">
			<InfoIcon class="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
			<span>
				<strong>Please don't put any sensitive details here (including ninja details).</strong>
				We are happy to call and discuss anything over the phone.
			</span>
		</p>

		<div class="grid gap-8 md:grid-cols-[1fr_16rem]">
			<form method="POST" class="space-y-4">
				<input
					type="hidden"
					name="started"
					value={form && 'started' in form ? form.started : data.started}
				/>

				<!-- A trap for robots: people never see it, so only a robot fills it in -->
				<div class="absolute -left-[9999px]" aria-hidden="true">
					<label for="company">Company (leave this empty)</label>
					<input id="company" name="company" type="text" tabindex="-1" autocomplete="off" />
				</div>

				<!-- The topics are radio buttons dressed as tiles, so they work with the keyboard too -->
				<fieldset>
					<legend class="{label} mb-2">What is this about?</legend>
					<div class="grid grid-cols-1 gap-2 min-[450px]:grid-cols-2">
						{#each TOPICS as item, index (item.id)}
							{@const Icon = icons[item.id]}
							<label
								class="{index === TOPICS.length - 1
									? 'min-[450px]:col-span-2'
									: ''} flex cursor-pointer items-center gap-3 rounded border border-muted/50 px-3 py-2 text-sm transition duration-150 hover:-translate-y-0.5 hover:border-accent has-checked:-translate-y-0.5 has-checked:border-accent has-checked:bg-accent/10 has-checked:font-semibold has-focus-visible:ring-2 has-focus-visible:ring-accent motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:has-checked:translate-y-0"
							>
								<input
									type="radio"
									name="topic"
									id="topic-{item.id}"
									value={item.id}
									required
									bind:group={topic}
									class="sr-only"
								/>
								<Icon class="size-5 shrink-0 text-accent" aria-hidden="true" />
								<span>{item.label}</span>
							</label>
						{/each}
					</div>
				</fieldset>

				{#if topic}
					<div class="rise space-y-4">
						{#if safeguarding}
							<p class="rounded border border-muted/50 p-3 text-sm">
								<strong>If a child is in immediate danger, call 999 or 112.</strong>
								Please don't give any details here. Tell us how to reach you and our Safeguarding Officer
								will contact you. You can also read about
								<a href={resolve('/(public)/safeguarding')} class="underline">safeguarding</a>.
							</p>
						{/if}

						<div class="grid gap-4 sm:grid-cols-2">
							<div class="space-y-1">
								<label for="name" class={label}>
									First name <span class="font-normal">(optional)</span>
								</label>
								<input
									id="name"
									name="name"
									type="text"
									maxlength={LIMITS.name}
									autocomplete="given-name"
									value={start.name}
									class={box}
								/>
							</div>
							<div class="space-y-1">
								<label for="email" class={label}>Email</label>
								<input
									id="email"
									name="email"
									type="email"
									maxlength={LIMITS.email}
									autocomplete="email"
									value={start.email}
									class={box}
								/>
							</div>
							<div class="space-y-1">
								<label for="phone" class={label}>
									Phone <span class="font-normal">(if you'd like a call)</span>
								</label>
								<input
									id="phone"
									name="phone"
									type="tel"
									maxlength={LIMITS.phone}
									autocomplete="tel"
									value={start.phone}
									class={box}
								/>
							</div>
							<div class="space-y-1">
								<label for="time" class={label}>
									Best time to call <span class="font-normal">(optional)</span>
								</label>
								<input
									id="time"
									name="time"
									type="text"
									maxlength={LIMITS.time}
									value={start.time}
									class={box}
								/>
							</div>
						</div>
						<p class="text-sm text-muted">Please give an email address, a phone number, or both.</p>

						{#if website}
							<div class="space-y-1">
								<label for="page" class={label}>
									Page address <span class="font-normal">(optional)</span>
								</label>
								<input
									id="page"
									name="page"
									type="text"
									maxlength={LIMITS.page}
									value={start.page}
									class={box}
								/>
							</div>
						{/if}

						{#if !safeguarding}
							<div class="space-y-1">
								<label for="note" class={label}>What is it about?</label>
								<textarea
									id="note"
									name="note"
									rows="3"
									maxlength={LIMITS.note}
									bind:value={note}
									aria-describedby="note-count"
									class={box}></textarea>
								<p id="note-count" class="text-sm text-muted">
									{note.length} of {LIMITS.note} characters
								</p>
							</div>
							<label class="flex items-start gap-2">
								<input type="checkbox" name="tick" checked={start.tick} class="mt-1" />
								<span>My message contains no sensitive details.</span>
							</label>
						{/if}
					</div>
				{/if}

				{#if form?.error}
					<p role="alert" class="text-sm font-semibold text-accent">{form.error}</p>
				{/if}
				<button
					type="submit"
					class="rounded bg-accent px-5 py-2 font-semibold text-bg transition hover:opacity-90"
				>
					Send
				</button>
			</form>

			<aside class="space-y-4 self-start rounded border border-muted/50 p-4 text-sm">
				<h2 class="flex items-center gap-2 text-base font-semibold">
					<PhoneIcon class="size-5 text-accent" aria-hidden="true" />
					Prefer a call?
				</h2>
				<p>
					Add your phone number and the best time to call, and we will ring you. That is the best
					way to talk about anything personal.
				</p>
				<p class="text-muted">
					We use your details only to reply to you. See our
					<a href={resolve('/(public)/privacy')} class="underline">privacy page</a>.
				</p>
			</aside>
		</div>
	{/if}
</Page>

<style>
	/* The boxes for a chosen topic slide in gently. Not for people who asked for less movement. */
	.rise {
		animation: rise 0.25s ease-out;
	}
	/* The tick on the thank-you message pops in */
	.pop {
		animation: rise 0.4s ease-out;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(0.5rem);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.rise,
		.pop {
			animation: none;
		}
	}
</style>
