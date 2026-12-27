<script lang="ts">
	import PlusCircleIcon from '@lucide/svelte/icons/circle-plus';
	import ScanBarcodeIcon from '@lucide/svelte/icons/scan-barcode';
	import SearchIcon from '@lucide/svelte/icons/search';
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { m } from '#lib/paraglide/messages.js';
</script>

<Empty.Root>
	<Empty.Header>
		<Empty.Media variant="icon">
			<SearchXIcon />
		</Empty.Media>
		<Empty.Title>{m['foodDiary.noFoodFound']()}</Empty.Title>
		<Empty.Description>{m['foodDiary.noFoodFoundDescription']()}</Empty.Description>
	</Empty.Header>
	<Empty.Content class="grid gap-2">
		<Button href={resolve(`food-diary/${page.params.date}/add-food/scan`)}>
			<ScanBarcodeIcon />{m['foodDiary.scanBarcode']()}
		</Button>

		<Button variant="secondary" href={resolve(`food-diary/${page.params.date}/add-food`)}>
			<SearchIcon />{m['foodDiary.searchForFoods']()}
		</Button>

		<Button variant="outline" href={resolve(`food-diary/${page.params.date}/add-food/manual`)}>
			<PlusCircleIcon />{m['foodDiary.addManually']()}
		</Button>
	</Empty.Content>
</Empty.Root>
