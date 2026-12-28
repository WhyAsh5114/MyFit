<script lang="ts">
	import AppUpdater from './components/app-updater.svelte';
	import Backup from './components/backup.svelte';
	import GoalSetup from './components/goal-setup.svelte';
	import LocaleSwitcher from './components/locale-switcher.svelte';
	import OtaUpdater from './components/ota-updater.svelte';
	import ThemeSwitcher from './components/theme-switcher.svelte';
</script>

<ThemeSwitcher />
<LocaleSwitcher />
<GoalSetup />
<AppUpdater />
<OtaUpdater />
<Backup />
