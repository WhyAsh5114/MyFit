<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { page } from '$app/state';
	import * as Breadcrumb from '#lib/components/ui/breadcrumb/index.js';
	import { formatDate } from '#lib/format.js';
	import { getLocalTimeZone, parseDate } from '@internationalized/date';
	import { Slash } from '@lucide/svelte';
	import z from 'zod';

	type Item = {
		label: string;
		href: string;
	};

	/** Each route segment's name in the app's language. */
	const SEGMENT_LABELS: Record<string, () => string> = {
		dashboard: m['nav.dashboard'],
		chat: m['nav.chat'],
		settings: m['nav.settings'],
		docs: m['nav.docs'],
		'first-day': m['breadcrumb.firstDay'],
		'log-food': m['breadcrumb.logFood'],
		'set-a-goal': m['breadcrumb.setAGoal'],
		features: m['breadcrumb.features'],
		terms: m['breadcrumb.terms'],
		calculations: m['breadcrumb.calculations'],
		'about-your-goal': m['breadcrumb.aboutYourGoal'],
		'food-diary': m['nav.foodDiary'],
		goal: m['breadcrumb.goal'],
		body: m['foodDiary.goal.body'],
		'weight-change': m['foodDiary.goal.weightChange'],
		macros: m['foodDiary.goal.macros'],
		goals: m['breadcrumb.goals'],
		targets: m['breadcrumb.targets'],
		activity: m['breadcrumb.activity'],
		meals: m['breadcrumb.meals'],
		metrics: m['breadcrumb.metrics'],
		recipes: m['breadcrumb.recipes'],
		new: m['breadcrumb.new'],
		edit: m['breadcrumb.edit'],
		'add-food': m['breadcrumb.addFood'],
		manual: m['breadcrumb.manual'],
		scan: m['breadcrumb.scan'],
		history: m['breadcrumb.history'],
		'edit-food': m['breadcrumb.editFood'],
		'add-activity': m['breadcrumb.addActivity'],
		'edit-activity': m['breadcrumb.editActivity'],
		share: m['breadcrumb.share'],
		account: m['breadcrumb.account'],
		onboarding: m['breadcrumb.onboarding'],
		'setup-account': m['breadcrumb.setupAccount'],
		'privacy-policy': m['breadcrumb.privacyPolicy'],
		'terms-of-service': m['breadcrumb.termsOfService']
	};

	/** `recipeName` names the recipe's crumb. `search` stays on the recipe crumbs: it holds the day to log on. */
	function pathnameToItems(pathname: string, search: string, recipeName?: string): Item[] {
		const parts = pathname.split('/').filter((part) => part !== '');

		return (
			parts
				// A chat is named by its picker below the header, not by its id.
				.filter((part, index) => !(parts[0] === 'chat' && index > 0))
				.map((part, index) => {
					const inRecipes = parts[0] === 'food-diary' && parts[1] === 'recipes' && index > 0;
					const fullPath = `/${parts.slice(0, index + 1).join('/')}${inRecipes ? search : ''}`;
					const named = SEGMENT_LABELS[part];
					if (named) return { label: named(), href: fullPath };

					try {
						const date = parseDate(part);
						return {
							label: formatDate(date.toDate(getLocalTimeZone()), 'short'),
							href: fullPath
						};
					} catch {
						// Not a date, continue processing
					}

					try {
						z.uuid().parse(part);
						return {
							label: (inRecipes && recipeName) || m['breadcrumb.item'](),
							href: fullPath
						};
					} catch {
						// Not a UUID, continue processing
					}

					// A segment without a name yet. Add it to SEGMENT_LABELS so it is translated.
					const label = part
						.split('-')
						.map((word, idx) => (idx === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word))
						.join(' ');

					return { label, href: fullPath };
				})
		);
	}

	let items = $derived(pathnameToItems(page.url.pathname, page.url.search, page.data.recipe?.name));
</script>

<!-- The current page is the last crumb, so keep the end of a long trail in view. The right padding
     keeps the last crumb's 44px hit area inside the scroller, clear of the sync button. -->
<div
	class="-ml-2 no-scrollbar min-w-0 flex-1 scroll-fade-x overflow-x-auto py-3 pr-1.5 pl-2"
	{@attach (node) => {
		void page.url.pathname;
		const toEnd = () => (node.scrollLeft = node.scrollWidth);
		toEnd();
		// The text is wider once the web font has loaded.
		void document.fonts.ready.then(toEnd);
	}}
>
	<Breadcrumb.Root>
		<Breadcrumb.List class="flex-nowrap">
			{#each items as item, idx (item.href)}
				<Breadcrumb.Item class="whitespace-nowrap">
					<Breadcrumb.Link href={item.href}>
						{item.label}
					</Breadcrumb.Link>
				</Breadcrumb.Item>
				{#if idx !== items.length - 1}
					<Breadcrumb.Separator>
						<Slash />
					</Breadcrumb.Separator>
				{/if}
			{/each}
			<!-- Room after the last crumb, so its tap area clears the sync button. -->
			<li class="w-3 shrink-0" aria-hidden="true"></li>
		</Breadcrumb.List>
	</Breadcrumb.Root>
</div>
