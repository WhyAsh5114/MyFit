<script lang="ts">
	import { page } from '$app/state';
	import LogFoodForm from '../../components/add-edit-entries/log-food-form.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<LogFoodForm
	source="manual"
	userId={data.ownerId}
	meals={data.meals}
	defaultEatenAt={data.eatenAt}
	defaultMealId={page.url.searchParams.get('meal-id')}
	allowProductEdit
/>
