<script lang="ts">
	import AppUpdater from './components/app-updater.svelte';
	import Backup from './components/backup.svelte';
	import DeleteAccount from './components/delete-account.svelte';
	import GoalSetup from './components/goal-setup.svelte';
	// import LocaleSwitcher from './components/locale-switcher.svelte';
	import OtaUpdater from './components/ota-updater.svelte';
	import ThemeSwitcher from './components/theme-switcher.svelte';

	let { data } = $props();
</script>

<ThemeSwitcher />
<!-- Hidden while English is the only language. -->
<!-- <LocaleSwitcher /> -->
<GoalSetup />
<AppUpdater />
<OtaUpdater />
<Backup />
<DeleteAccount userId={data.ownerId} />
