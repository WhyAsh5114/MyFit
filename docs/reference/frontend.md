# Frontend conventions

Code rules for `apps/frontend`. How the app should look and behave is in [`DESIGN.md`](../../DESIGN.md); data access is in [Data layer](data-layer.md).

## Svelte 5

```ts
// Computed values are derived.
let caloriesRemaining = $derived(targetCalories - caloriesConsumed);
let stats = $derived.by(() => {
	if (!macroMetrics) return null;
	return calculateDailyNutritionStats({ metrics: macroMetrics /* ... */ });
});

// Page data comes from the route's load.
let { data }: PageProps = $props();
const diary = $derived(data.diary);

// A derived declared with `let` can be reassigned (Svelte 5.25+). The new value holds
// until a dependency changes; then it recomputes from the source again.
let { entry }: Props = $props();
let quantityG = $derived(entry.quantityG);
function nudge(by: number) {
	quantityG += by; // a local edit; a new `entry` resets it
}

// Effects are for side effects only.
$effect(() => {
	if (query.isSuccess && query.data) goto(resolve('/somewhere'));
});
```

- **Compute with `$derived` or `$derived.by()`.** Setting state inside an `$effect` to compute a value is a bug waiting to happen.
- **Branch inside `$derived.by()` with early returns, not a ternary in `$derived()`.** Return the empty case first, then build the value, so each case reads on its own line:

  ```ts
  // Null until the body metrics for a calorie goal are set.
  let stats = $derived.by(() => {
  	if (!macroMetrics) return null;
  	return calculateDailyNutritionStats({ metrics: macroMetrics, foodEntries, activityEntries });
  });
  ```

  Keep `$derived(expr)` for a single expression with no branch, such as `$derived(data.diary)`.

- **Use `$effect` only for side effects**: navigation, DOM work, syncing with something outside Svelte.
- **Reassign a `$derived` when you need a local value that follows its source.** Since Svelte 5.25, a `$derived` declared with `let` is writable: an assignment overrides it until a dependency changes, then it recomputes. Use it for an optimistic value or an editable copy of a prop or `data`, instead of `$state` plus an `$effect` that syncs it (ESLint's `svelte/prefer-writable-derived` flags that pattern). A `const` derived stays read-only.
- **Use `$state` for local UI state only**, never for a copy of `data`.
- **Model a flow with more than two states as one value**, not several booleans. See [Architecture → State](architecture.md#state).

## Components (shadcn-svelte)

```svelte
<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
</script>

<Button disabled={mutation.isPending}>
	{#if mutation.isPending}<Spinner />{:else}Save <SaveIcon />{/if}
</Button>

<div class={cn('base-class', { 'conditional-class': condition })}>
```

- **Import from `#lib/components/ui/`**, with namespace imports for compound components. Never import `bits-ui` directly (ESLint enforces this).
- **Use `cn()` from `#lib/utils`** for every conditional class.
- **Use `<Spinner />` in a button, `<Skeleton />` for a section** loading remote data. Local data never shows a skeleton (see [Data layer](data-layer.md#readers-and-loads)).
- **Use `<Empty.Root>`, `<Empty.Header>` and `<Empty.Content>`** for empty states.
- **Use `ResponsiveDialog`** (`lib/components/responsive-dialog.svelte`) for a secondary panel, never a bare `Drawer`.
- **Keep a drawer, sheet or panel the user opens in the history** with `HistoryOverlay` (`lib/hooks/history-overlay.svelte.ts`), so Back closes it ([DESIGN.md → Surfaces](../../DESIGN.md#surfaces)). Bind it: `bind:open={() => panel.open, (open) => (panel.open = open)}`, as `sync-component.svelte` does with `ResponsiveDialog`. A plain `<a href={...}>` from it keeps the overlay's entry by default, so Back from the new page reopens the overlay; that suits an overlay the user browses and comes back to (such as the calorie goal breakdown). A link or action from a menu or a one-way overlay (the phone sidebar, the sync panel's Log in) closes the overlay with `overlay.followLink` (on `<a onclick={...}>`) or `overlay.closeThen(() => goto(...))`, never `data-sveltekit-replacestate` or `goto(..., { replace: true })`: replacing a shallow-routing entry keeps the underlying page's `navigationIndex` in SvelteKit, so Back from the next page updates the URL without rendering the previous route (ESLint rejects `data-sveltekit-replacestate`). A dialog the app raises leaves `open` out and is open while it is mounted.

## Forms (superforms and Zod 4)

```ts
// schema.ts: the schema and its type live together.
export const foodEntryFormSchema = z.object({/* ... */});
export type FoodEntryFormSchema = z.infer<typeof foodEntryFormSchema>;

// In the component. A field left out of `initial` starts at the schema's default.
const form = spaForm(foodEntryFormSchema, {
	initial: initialData,
	onValid: onSubmit,
	onInvalid: () => toast.error(m['errors.formInvalid']())
});
```

- **Create every form with `spaForm`** (`#lib/hooks/spa-form.js`), not `superForm`. There are no server actions, so it sets up superforms to validate and save on the device, and keeps what was typed after a save.
- **`onValid` gets the parsed data.** For a check the schema can't make, call `setError` with its second argument and return without saving (`activity-form.svelte.ts`).
- **Let the parent page inject the submit button** through a `submit` snippet, so the form works on both create and edit pages. The form renders it inside its own `<form>`, so the button needs no `form` id.

## i18n (Paraglide)

```svelte
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
</script>

<p>{m['foodDiary.noFoodFound']()}</p>
```

- **Every user-visible string has a key in `messages/en.json`.** That includes `aria-label`, `placeholder`, `alt` and toast text. The user docs at `/docs`, the privacy policy and the terms of service are the exceptions: their text is Markdown ([writing.md → User docs](writing.md#user-docs)).
- **English is the only language for now.** Hindi was removed in December 2026 because nobody had checked the translation. To bring it back, restore the files that commit deleted, translate what changed since, and show the language card in Settings again.
- Keys are namespaced `feature.camelCase`, such as `foodDiary.addManually`.
- **Format dates and numbers with `#lib/format.ts`** (`formatDate(date, 'long' | 'short' | 'time')`, `formatNumber`), which use the app's language. Never pass `'en-US'` or call `toLocaleString()` without a locale.
- **Show an enum value through a message**, not by reformatting its name: `Absolute` is `m['foodDiary.targets.absolute']()`.
- **Show a nutrient's name with `nutrientLabel(key)`** (`food-diary/_common/nutrients.ts`). The `label` in `@myfit/shared/nutrition` is English, for the model.
- **Give every Zod check a message from Paraglide**, as a function so it reads the current language: `.min(1, { error: () => m['validation.required']() })`. Zod's default messages are English.

## Capacitor and native

The app must work as a plain web app. Native features (Health, the back button and so on) only add to it. A new web bundle can run inside an older binary, so code that uses a plugin must cope with the plugin, or a newer method, being absent.

- **Check the platform and the plugin.** `Capacitor.isNativePlatform()` says the app is native, not that this binary has the plugin; `Capacitor.isPluginAvailable('<Plugin>')` is also true on the web for a plugin with a web stub (the updater, App, Health). Check both before using a native-only plugin, as `features/ota/has-updater.ts` does, and `try/catch` methods a newer plugin version might add.
- **A feature whose plugin is missing hides itself or does nothing.** Don't gate bundles by native version.
- **Gate platform-specific code with `Capacitor.getPlatform()`** (`'android'`, `'ios'`, `'web'`).
- **Initialize plugins in the root `+layout.svelte`**, once. Child routes don't re-initialize them.
- **`getDb()` is browser-only and opens lazily.** The first call runs the IndexedDB migrations and later calls share the client, so await it inside each reader and mutation. Never call it during prerender.
- **Pad screen roots with `env(safe-area-inset-*)`.** The app targets Android 16 (API 36), which enforces edge-to-edge: the webview extends under the system bars, and the `windowOptOutEdgeToEdgeEnforcement` opt-out and the StatusBar plugin's `overlaysWebView` and `backgroundColor` no longer work, so the app doesn't use the StatusBar plugin. Capacitor's SystemBars handles older WebViews. The root layout sets the system bar icon style from the in-app theme, which can differ from the device's. `Sheet.Content`, `Drawer.Content` and `Sidebar` pad the screen edges they touch themselves (and `Sheet.Content` offsets its close button), so content inside them does not add safe-area padding again.
- **Keep `viewport-fit=cover`** in `app.html`.
- **Pages scroll inside the shell's `ScrollArea`, not the window.** `routes/(app)/+layout.svelte` opens a new path at the top and restores the position on Back, with SvelteKit's `snapshot`. A page with its own scroller handles its own position. A `load` that returns `fullScreen: true` renders its pages without the shell: no menu, breadcrumbs or scroller, so they pad the safe areas themselves (onboarding).
- **Touch baseline lives in `layout.css`:** no tap highlight, no overscroll on the page, `touch-action: manipulation` on controls, and no long-press selection on buttons. Size a full-screen root with `h-dvh` (or `min-h-svh` for a first screen that must never be cut off), never `h-screen`. A sideways swipe surface such as a carousel gets `touch-pan-y`, so vertical scrolling stays with the page.
- **Number inputs set `inputmode`:** `decimal` for amounts, `numeric` for whole numbers such as age or a barcode, so phones show the right keypad.
- The static adapter outputs to `build/`, which is Capacitor's `webDir`.
