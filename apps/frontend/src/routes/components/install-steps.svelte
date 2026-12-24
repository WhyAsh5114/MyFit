<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';

	const platforms = [
		{
			name: m['home.installIos'],
			steps: [
				m['home.installIosOpen'],
				m['home.installIosShare'],
				m['home.installIosAdd'],
				m['home.installLogin']
			]
		},
		{
			name: m['home.installAndroid'],
			steps: [
				m['home.installAndroidOpen'],
				m['home.installAndroidMenu'],
				m['home.installAndroidAdd'],
				m['home.installLogin']
			]
		}
	];
</script>

<div class="grid gap-8 sm:grid-cols-2 sm:gap-10">
	{#each platforms as platform (platform.name)}
		<div class="flex flex-col gap-4">
			<h3 class="font-semibold">{platform.name()}</h3>
			<ol class="flex flex-col gap-3">
				{#each platform.steps as step, index (step)}
					<li class="flex gap-3 leading-relaxed text-muted-foreground">
						<span class="text-foreground tabular-nums" aria-hidden="true">{index + 1}</span>
						{step()}
					</li>
				{/each}
			</ol>
		</div>
	{/each}
</div>
