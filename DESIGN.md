# MyFit — Design Language

Status: v0.1, decided 2026-10-30. Decisions came from a Q&A with the owner, backed by mocks of the real screens. Open questions are at the end.

This file answers "how should this look and behave?". [`docs/`](docs/README.md) answers "how is the code structured?"; the code rules for UI are in [`docs/reference/frontend.md`](docs/reference/frontend.md). When they seem to disagree, ask; don't guess.

## How to use this file

Resolve a design question in this order:

1. **This file.** Product-specific decisions win.
2. **Platform guidance** where this file is silent: Apple HIG and Material Design 3 for behavior, touch, and navigation.
3. **Accessibility**: WCAG 2.2 AA is the floor, not a goal. Nothing here may go below it.
4. **General craft**: Nielsen's heuristics, Norman's feedback and signifiers, _Refactoring UI_ for hierarchy and spacing, Nielsen Norman Group for "when to use X over Y".

If a decision isn't covered, make the smallest choice consistent with the priorities below, then add it here.

## Who it's for

Serious macro trackers. They care about precise protein, carbs and fat, adjust targets, and review trends. They log on a phone, often one-handed, in short bursts, and expect it to work offline. They want accuracy without friction.

Design for this person, not a casual dieter. That means numbers first, no hand-holding, no guilt.

## Priorities

When two goals conflict, the higher one wins.

1. **Speed of logging.** Fewest taps and seconds to record a meal. Detail and accuracy controls may sit one level deeper, never in the way.
2. **Precision.** Show real numbers with their targets and units. Never trade a number for an adjective.
3. **Calm.** Information without judgment. Offline is a normal state, not an error.
4. **Native feel.** Safe areas, back gestures and haptics where available. Never at the cost of one consistent identity.

## Principles

1. **Numbers first, always with context.** Write `889 / 2,100 kcal`, not `889 kcal`. A value without its target or unit is incomplete.
2. **The result is the confirmation.** After a save, show the outcome, not a message about it (see Feedback).
3. **Judge only what is certain.** A day in progress can only be over a limit or have met a minimum. Under-target is judged once the day is finished.
4. **Color never works alone.** Every status has an icon or a word as well as a color.
5. **One-handed by default.** Primary actions sit in reach, and every control has a 44px hit area.
6. **Local-first is invisible.** Don't show sync, offline or loading chrome unless the user can act on it.
7. **Expressive, never manipulative.** Motion and delight are welcome. Streaks, shame and urgency are not.

## Never

These are rejected in review.

- Streaks, "you missed a day" nudges, or any guilt mechanic.
- Red for going over a calorie or macro target. Red means error or destructive, nothing else.
- Blocking dialogs for non-critical information. Dialogs are for destructive or irreversible confirmations only.
- A swipe or long-press as the only way to do something. Gestures are shortcuts; a visible control must exist too.
- Status shown by color alone.
- Hardcoded user-visible strings (see Copy).
- A tap target under 44px.

## Voice and copy

- **App UI: plain and precise.** Short, literal, active. `310 kcal over`. `Couldn't save. Try again.` No exclamation marks, no emoji, no "oops".
- **Chat assistant: warmer.** Conversational and friendly, still brief ("Hey there!" is fine). It never scolds or praises weight outcomes.
- Name things the way the user would: "calorie goal", not "macro target record".
- Errors say what happened and what to do next. No apology, no blame.
- Buttons say exactly what they do: `Log`, `Save`, `Cancel`, never `OK`.
- Every string goes through Paraglide with keys in `messages/en.json`.
- Format: `kcal` and `g` after a space, thousands separators, `tabular-nums` wherever digits line up. kcal and gram values in lists are whole numbers, except amounts under 10, which keep one decimal so 0.5 g doesn't read as 1 g (`formatAmount` in `lib/format.ts`); editors may show one decimal. Build displayed numbers with `formatNumber` or `formatAmount`, never `toFixed` or `Math.round`, so separators follow the app language. In a Diary meal card, only the meal's total says `kcal`; the entries under it show the bare number. The Activity card works the same way, with the day's calories burned as its total.
- Macro order and letters are **C F P** (carbs, fat, protein) in summaries, with the identity colors below.

## Surfaces

Pick the surface by the job, not by what is easiest to build.

| Job                                             | Surface                                                                    |
| ----------------------------------------------- | -------------------------------------------------------------------------- |
| A task with inputs or several steps             | **Page** (a route; back works)                                             |
| Quick secondary content or actions, status      | **Responsive dialog** (bottom drawer on phones, centred dialog from 768px) |
| Picking one item from a long list               | **Searchable picker** (popover with a search field)                        |
| Picking a day                                   | **Calendar** (popover under the date)                                      |
| Confirming a destructive or irreversible action | **Dialog**                                                                 |
| A short list of actions, or a hint              | **Dropdown menu / tooltip**                                                |
| Results of a user action that can fail          | Inline message, then toast if gone                                         |

Rules:

- **Popovers are not a surface for content.** Anything with more than a line or two of text, or any action, is a responsive dialog. The one exception is a picker, a trigger that shows the current choice: over a list it opens a search field (chat history), and over a date it opens a calendar (the diary).
- A bottom drawer alone looks wrong on desktop, so secondary panels use `ResponsiveDialog` (`lib/components/responsive-dialog.svelte`), never a bare `Drawer`.
- Don't stack overlays. A drawer never opens a dialog over itself except to confirm a destructive action.
- Drawers and sheets have a visible close control.
- **Back closes what the user opened.** A drawer, sheet or panel the user opens is a step in the history: Back (the system gesture, the Android button, the browser) closes it and stays on the page. What Back does after a link inside it depends on the overlay. A link from a menu or a one-way action, such as the phone sidebar or the sync panel's Log in, takes the overlay's place, so Back from the next page returns with it closed. A link from an overlay the user browses and comes back to, such as a list they open items from, keeps the overlay's step, so Back returns to it open. A dialog the app raises (the tab lock, another account, a failed load) is not a step, and neither are menus, the picker and tooltips, which close on Escape or a tap outside.
- A form with more than a few fields that saves on its own is a page. A sub-form that only edits fields of the form beneath it may be a full-height sheet instead (the nutrition editor, the recipe's food picker): it saves nothing itself, and a page would have to carry the parent's unsaved input across a navigation. A side sheet is 5/6 of the screen wide (`w-5/6`), so a strip of the page beneath stays in view and the sheet reads as a layer over it; content that needs the full width goes in a bottom drawer instead.

## Touch targets

Every interactive element has a **hit area of at least 44×44px**. The drawn size is free: a 32px icon may sit inside a 44px target. This keeps the dense, data-first look while staying one-handed.

- Neighbouring hit areas must not overlap. If two controls are closer than their hit areas allow, increase the gap, don't shrink the target.
- Full-width rows count: the row height is the target height.

- The `tap` utility in `layout.css` grows a control's hit area to 44px without changing how it is drawn. `Button` has it on every size; add it to any other small control.
- A button on the same row as an input is drawn at the input's height (`class="h-11"`), so the row's edges line up.

- A slider that sets an exact number has − and + buttons beside its value, one step each: a finger can't hit one stop among many. Weight change per week moves by 0.1 kg.

## Color

The static app shell applies the saved theme before first paint and follows the system if no preference is set. ModeWatcher handles changes after startup. The browser's theme color, which fills the status bar of the installed web app, matches `--background` in the theme on screen. When that token changes, update the hex values in `app.html`, `account-root.svelte` and `static/manifest.json`.

The page is a step darker than what sits on it, in both themes: cards, inputs and outline buttons are `--card` in light mode, on a `0.97` page. Keep that step visible. `--muted`, `--secondary` and `--accent` are a step darker again, so a gray button shows on the page and on a card.

All colors come from the tokens in `apps/frontend/src/routes/layout.css`. Don't introduce literal colors in components.

The landing page has one primary action. Open app leads directly to login. On wide screens, center the headline and action vertically in the hero, independently of the navigation. Group the MyFit logo and name with the headline. The copy and gauge segments appear once on entry. Each example fades in once, about a quarter of the way into the viewport (up to 220px). The text and chat slide up. The breakfast controls stay in place so a tap lands where it started. Keyboard focus reveals it immediately. Skip these entrances for reduced motion. Keep the photo bright in light mode. Shade the area behind the gauge so its labels stay readable in both themes.

The landing page uses two examples in a continuous two-column grid that extends the hero's center divider on wide screens and stacks on phones, followed by a short closing band with the same Open app action, then the steps to install the web app on iPhone and Android, just before the footer. The installed app and the store apps hide those steps. Visitors can try adding foods to a sample breakfast without changing their diary. The chat example uses a screenshot of the app asking about preparation and portion size before showing an estimate. Capture both themes when the chat changes.

### Forms and cards

- **A form sits directly on the page, never in a card** (decided 2026-12-26). `FormHeader` gives it a title, a line of description and an optional icon or action; its fields follow, and its Save button sits at the bottom. A card is for something the user reads, taps or moves: a goal part, a food, a meal, a chat proposal.
- Exceptions: settings that apply at once (theme, language) and onboarding.
- **The login page says what continuing agrees to** (decided 2026-12-28): 18 or over, and the Terms of Service. It is a line under Continue with links to the terms and the privacy policy, not a checkbox to tick.

### Panels and selection

- A boxed area inside a card or a form (a slider readout, a note) is `rounded-lg border bg-muted/50`. An option to choose is `bg-card`, like a card, because it is tapped. Don't use `bg-secondary` for it: `--secondary` is navy in dark mode and clashes with the neutral card.
- Blue marks only what is on or chosen. A checked option card gets `border-primary bg-primary/5`. A badge inside an option card is `outline`; one that needs emphasis adds `border-primary/45 text-primary` instead of a solid blue fill.

### Identity colors (what a thing is)

Fixed meanings, never reused for status:

| Macro                         | Token                                    |
| ----------------------------- | ---------------------------------------- |
| Carbs                         | `--chart-carbs`                          |
| Fat                           | `--chart-fat`                            |
| Protein                       | `--chart-protein`                        |
| Calories consumed / remaining | `--chart-consumed` / `--chart-remaining` |

A macro bar or letter always keeps its identity color. Status never recolors it; status appears as an icon and word next to it.

### Status colors (how it went)

There are two nutrition statuses and no red:

| Status     | Color           | Icon                |
| ---------- | --------------- | ------------------- |
| On target  | success (green) | `✓`                 |
| Off target | warning (amber) | `▲` over, `▼` under |

- The icon and color carry the status; the number beside it (`912 kcal over`) carries how far. There is no separate badge, and severity never escalates to red.
- Text uses the darker **ink** tokens (`--success-ink`, `--warning-ink`); fills use `--success` and `--warning`. `--warning` as small text on white is about 2.5:1, below the 4.5:1 minimum.
- The rules for which status a value gets live in `lib/domain/nutrition/status.ts`. A screen that judges a day's calories asks `judgeDay` (`lib/domain/nutrition/day-verdict.ts`), so the diary, the activity forms and the share cards always agree.
- Red (`--destructive`) is for errors and destructive actions only.

### When status applies

- **Today (in progress)** shows only certain facts: a ceiling already passed (amber `▲`), or a floor already met (green `✓`). Everything else stays neutral. Being under at 1 pm is normal.
- **Past days (finished)** are judged: on target, or off target with direction.
- The Diary gauge is a 270° arc split by macro (each macro's share of the calories eaten, in its identity color) with a tick at the goal. Past the goal, the arc is scaled to what was eaten, and an amber band outside the arc spans the excess only when the day is off target. Its middle holds only the kcal left (or over) and the status; calories burned show on the Activity card, not on the gauge. When a calorie goal exists, an outline Goal button below the gauge opens a `ResponsiveDialog` with a single-arc 270° gauge matching the Diary gauge's sweep (monochrome BMR, Activity and TEF segments at true proportions, a radial tick and thin 3px outer band marking any deficit or brand-blue surplus, with the calorie goal centered inside and the TDEE summary badge spaced below it) and borderless rows below (Body, Activity and Weight change, each with its current setting and a chevron, opening its page of the goal; then Digesting food (TEF), worked out from logged foods by macro, which opens nothing) and an Edit goal button. Without a goal, the button below the gauge is a filled Set goal that opens Body, the one part a goal needs. Bars to its right give the numbers: calories, then C F P in grams against each macro's target. The calorie bar turns amber under the same rule as the band. The day's actions (Log by chat, Share) are docked in a bar under the scrolling day (decided 2026-12-28): always in reach of the thumb, and out of the way between the summary and the meals. A floating button would cover the last meal's `+`. Without a goal the summary keeps the same shape and height: the gauge is an empty track showing kcal eaten, a bar without a target shows the amount over an empty bar, and the action reads Set goal. Never fill in a default goal, since a made-up target reads like the user's own.
- **The date opens a calendar** (decided 2026-12-28). The arrows still move one day. Only a day off target gets a colored mark (`▲`, `▼`); any other day with food gets a grey dot, so the month needs no legend. The last column averages each calendar week, as signed kcal against the goal, amber when off target. Screens too narrow for 44px days leave that column out. A Today button shows under the days when the calendar is away from today.
- **The 7-day average is the second page of the Diary summary** (decided 2026-12-28), one swipe away. People open the diary mostly to log food, and look at longer trends only now and then, so the average takes no room above the meals. It covers the last 7 finished days up to the day on screen, never a calendar week, so it doesn't start over each week. Days without food are left out and counted (`5 of 7 days logged`), not read as zero. Fewer than 4 of the 7 give the numbers without a status; longer ranges need the same share. An average is judged by the rule for a single finished day, against the average of the days' own goals. Without a goal the page shows only what was eaten. With nothing to average it stays, with an empty state, so the dots never move between days. The rules live in `lib/domain/nutrition/calorie-balance.ts`.
- **Trend**, opened from the 7-day average, shows the average of 7, 30 or 90 days, and the days behind it as bars over or under each day's own goal, because the goal moves with activity. The chart sits on the page with only the goal line and a few labels: no card, grid or legend (decided 2026-12-28). Bars use the diary's blue and amber, and the number above says the rest. Tapping a bar changes that number to the day's, with a button that opens it. Ranges over 7 days fade the bars behind a line, the 7-day average, with a gap where fewer than 4 of the 7 days were logged. The weight change under the chart is an estimate from calories and says so. The page never suggests eating less to make up for a day.
- **Meals and Activity open like an accordion, and start closed** (decided 2026-12-28), so the whole day fits on one screen. The header has a chevron after the name, and keeps the macros and total while closed. `+` is its own button beside the header, so adding food is still one tap; an empty meal has nothing to open, so its whole row adds. Logging or changing an entry opens its meal to show the highlight. What someone opened stays open for that day until they restart the app.
- **Activity the app adds opens what it adds, not a form** (decided 2026-12-28). Its amount comes from the goal, so both link to that setting, the page with the goal's own Activity card. Daily steps opens a page: the steps, the calories they add, the last 7 days, and Refresh. The refresh button sits at the bottom, under one line that says where and when the steps were read, or why they can't be: no access (the button asks for it), a failed read, or a device without Health, which has no button. The last saved count stays on screen in every case. The daily fixed amount has nothing to refresh, so it opens a drawer with its share of the goal before food.
- Add activity and Edit activity show what the calories do to the day as two bars, Now and After. They share one line for the goal: a bar to its left is over, a bar to its right is what is left, and both use one scale so their lengths compare. Now is faded and After is the emphasized one. Each row has its own number and status, and turns amber under the same rule as the gauge. When editing, the first row is the day without this entry and reads Without. With no goal, the bars are left out. The page never suggests how much to burn, for a cut or a bulk.
- The Diary summary has four pages in a `Carousel`: the gauge and macro bars, the 7-day average, then micronutrients over two pages. Swiping is the shortcut. The dots under it are buttons that open each page, so the summary keeps working without the swipe gesture. The micronutrient pages show twelve nutrients, six per page in two columns of three rows, so a page is no taller than the gauge. Vitamin A and folate are left out: they are stored in IU or as two fields, and converting them to the RDA's unit depends on the food's source. They are shown against published references (US Dietary Reference Intakes by age and sex, from the body metrics; `lib/domain/nutrition/micronutrients.ts`). These are reference values, not goals the user set, so they appear only once body metrics exist. Their bars are neutral grey, because the colors belong to the macros. A ceiling's reference reads `≤` (`6.1/≤18 g`); a word label beside the name doesn't fit the half-width column on a phone. Each line has a fixed height, so a status icon never shifts a row, and a cell too narrow for the name and value side by side (a 320px phone) puts the value under the name. Status shows only what is certain, on any day: a floor that is met (green `✓`) or a ceiling that is passed (amber `▲`, bar turns amber). Being under is never judged, because many foods have no micronutrient values. A one-line note under the grid says that values may be missing or inexact.

### Judging a finished day depends on the goal

Direction comes from `weeklyCaloricChange` on the macro targets: negative is a cut, about zero is maintain, positive is a bulk. Starting bands for calories as a share of the target, to tune with real use:

| Goal     | On target   | Off target              |
| -------- | ----------- | ----------------------- |
| Cut      | up to 102%  | under 80%, or over 102% |
| Maintain | within ±7%  | outside ±7%             |
| Bulk     | 95% to 115% | under 95%, or over 115% |

Protein is a floor: on target at 95% or more. Carbs and fat are bands: on target within ±10%. Nutrient limits are either ceilings (sodium, added sugar, saturated fat) or floors (fibre), and each knows which.

## Typography and numbers

- Fonts: `Space Grotesk Variable` for UI text and headings, and `JetBrains Mono Variable` for aligned numbers and instrument labels (defined in `apps/frontend/src/routes/layout.css`). Keep headings at `-0.02em` tracking. Don't add other display faces; reuse the installed variable fonts.
- Numbers that line up use `tabular-nums`, which sets them and their descendants in `JetBrains Mono Variable`.
- Small uppercase meta lines and field labels use the `label-mono` utility (`0.6875rem`, weight `500`, uppercase, `--muted-foreground`).
- Secondary text uses `--muted-foreground`; it is for supporting text, never for the main reply or the only place a status appears.
- Chat assistant replies use normal text color. The assistant's thinking is never shown.

## Layout, density and shape

- Page gutter is 16px; content is capped at `max-w-xl` and centered. Use the Tailwind spacing scale with `gap-*`, not per-element margins.
- Lists and rows are dense but 44px or taller wherever they are tappable.
- Scroll a page or list with `ScrollArea type="scroll"`. Its scrollbar sits over the content and shows only while scrolling, as on a phone, where a desktop browser's own scrollbar takes width from the content. Style the content wrapper with `viewportClass` (`*:flex *:flex-col`). Where the content runs under a header or a docked bar, `viewportClass="scroll-fade-y"` fades its edges while there is more to scroll to. A scroller that manages its own scrolling, like the chat's message scroller, stays native; a base rule in `layout.css` gives those a thin muted thumb on a clear track.
- Components come from the shadcn-svelte **vega** style (preset `bIkeymG`: neutral base, Lucide), with `--radius: 0.75rem`, `Space Grotesk Variable` and `JetBrains Mono Variable` overriding the preset defaults in `layout.css`. Reuse its shapes: surfaces are flat (borders define edges, and `--shadow-2xs`, `--shadow-xs` and `--shadow-sm` are zeroed out), while overlays keep `shadow-lg`. Don't add new radii or shadows; stick to the tokens in `layout.css` and `lib/components/ui/`. The brand blue (`--primary`), dark-mode navy (`--secondary`) and status tokens are ours and stay when the preset is re-applied.
- Default Lucide icons (`stroke-width="2"`) render at `1.75` stroke width via `layout.css`; icons given an explicit stroke width keep it.

### Customised shadcn components

Re-adding or reinstalling a component with the CLI overwrites these edits, so re-apply them (or add the component with `-o` into a scratch project and merge by hand):

- **44px hit areas:** `button` (base gets `relative tap`), `input` and `input-group` (`h-11`), `input-otp-slot` (`size-11`), `select-trigger` (`h-11`, `tap`), `dropdown-menu-item` and `select-item` (`min-h-11`), `switch`, `radio-group-item` and `checkbox` (larger `after:` inset; `checkbox` is also drawn at 20px), `toggle` (`h-11`), `sidebar-menu-button` and `sidebar-menu-sub-button` (`h-11`), `breadcrumb-link` (`tap`).
- **Motion:** `accordion-content` uses the `ease-out` token, opening in 200 ms and closing in 150 ms (shadcn's default is 200 ms both ways on the browser's softer `ease-out`).
- **`dialog-content` and `sheet-content`:** a `closeLabel` prop for the close button, defaulting to `m['common.close']()`.
- **Safe-area insets:** `sheet-content`, `drawer-content` and desktop `sidebar` pad every screen edge they touch with `env(safe-area-inset-*, 0px)`, and `sheet-content` offsets its close button by the top and right insets on edges that meet the screen. Mobile `sidebar` drops `p-0` so `sheet-content`'s safe-area padding applies without duplicating it on `Sidebar.Header` or `Sidebar.Footer`.
- **`sidebar/context.svelte.ts`:** `openMobile` is a `HistoryOverlay`, so Back closes the phone sidebar.
- **Light fill:** `input`, `input-group`, `textarea`, `select-trigger`, `radio-group-item`, `checkbox`, `input-otp-slot`, `questionnaire-choice`, `questionnaire-input` and the outline `button` have `bg-card`. The generated versions show the page through, which reads as disabled on our gray page.
- **`slider`:** `aria-label` goes on the thumb, which is the element with the slider role. Give a slider `class="h-11"` for its hit area.
- **`empty-media`:** the icon tile is `rounded-xl`.
- **Toast buttons:** `layout.css` gives sonner's action buttons the same hit area.
- **Motion (Motion and `review-animations`):** no `transition-all`; each names its properties: `button` (`transition-[color,background-color,border-color,box-shadow,translate]`), `badge`, `input-otp-slot`, `tabs-trigger`, `switch` and `checkbox` (colors and shadow), `progress` (`transition-transform`), `accordion-trigger` and `sidebar-rail` (`transition-colors`). `sheet-content` eases out, 200ms in and 150ms out. `layout.css` overrides vaul-svelte's 500ms drawer default to 300ms in and 220ms out on `ease-drawer`. `message-scroller-button` leaves in 150ms with `ease-out`. `sidebar-menu-button` and `sidebar-group-label` don't animate layout (`transition-colors`, `transition-opacity`).
- **Week column:** `calendar` takes a `weekSummary` snippet and a `weekSummaryLabel`, which add a column at the end of each week.
- **Plain caption:** `calendar-month-select` and `calendar-year-select` have no border, and `calendar-header` no gap, so the month and year read as a title.
- **App language:** `calendar` defaults `locale` to Paraglide's `getLocale()`, and `chart-tooltip` formats numbers with `formatNumber` (`lib/format.ts`). The generated versions use `'en-US'` and the browser's locale. Screen-reader labels come from Paraglide: `sidebar-trigger` and the phone `sidebar` sheet (`sidebar.menu`), `breadcrumb` (`breadcrumb.label`) and `message-scroller-button` (`common.scrollTo…`); the generated versions are English.
- Chat message rows use `content-visibility: auto`, which clips anything hanging outside the row, so controls inside them need real 44px height, not `tap`.
- Safe-area insets are always respected. Never override `viewport-fit=cover`.

## Motion

Expressive, but purposeful. Motion explains cause and effect, rewards completion, and never delays input.

| Use                             | Duration     | Notes                                          |
| ------------------------------- | ------------ | ---------------------------------------------- |
| Press, hover, toggles           | 100–150 ms   | `ease-out`; color changes use `ease`           |
| Menus, popovers, tooltips       | 125–250 ms   | `ease-out`, scaled from the trigger            |
| Sheets, drawers, route changes  | 200–300 ms   | Spring or `ease-drawer`; interruptible         |
| Charts and number changes       | 250–400 ms   | Tween values; don't re-animate on every render |
| Reward moments (daily goal met) | up to 600 ms | At most once per day; ignorable, never blocks  |

- **Decide whether before how.** Something the user does many times a day (logging a food, switching dates) or from the keyboard gets no motion, or only press feedback. Motion needs a purpose: feedback, showing where something came from or went, a state change, or bridging an abrupt change.
- **Easing tokens** live in `layout.css`: `ease-out` (entering, exiting, the default), `ease-in-out` (moving on screen), `ease-drawer` (sheets and drawers). They are stronger than Tailwind's defaults. Never `ease-in` for UI: it delays the start, which is what the user watches. Exits run faster than entries.
- **Enter from `scale(0.95)` and transparent**, never from `scale(0)`. Menus, popovers, selects and tooltips scale from their trigger (bits-ui's `--bits-*-content-transform-origin`); dialogs stay centered.
- **Animate `transform` and `opacity`**, naming the property (`transition-transform`, not `transition-all`). A measured-height accordion is the one exception.
- **Interruptible by default.** Anything triggered rapidly uses a CSS transition, a Svelte `Tween` or `Spring`; keyframes are for one-shot effects like the save highlight.
- The craft detail behind these rules (springs, gestures, stagger, performance) is in `.claude/skills/review-animations/STANDARDS.md`. Run `/review-animations` on motion changes and `/find-animation-opportunities` to look for gaps.
- Respect `prefers-reduced-motion`: replace movement with an instant change or a fade. layerchart charts take their `motion` from `chartMotion` (`lib/components/chart-motion.svelte.ts`), which does both. layerchart animates a pie only as it appears, so a pie that changes with the day (the Diary gauge) sweeps in with `chartMotion` and tweens later changes itself, with a Svelte `Tween` and `chartTween` from the same file. Start that `Tween` at the first values, not zero: marks drawn from it mount at their first angle.
- Rewards celebrate the day, not a streak. No countdowns, no loss framing.
- Don't animate layout for long lists; animate only the item that changed.

## Setting the goal

- **An overview, and a page for each part** (decided 2026-12-26): `/food-diary/goal` shows the goal before food is logged, its macros in grams, and a card for each part: Body, Activity, Weight change and Macros. A card has the part's icon, its current setting and what it adds to the goal, and opens the part's page (`/food-diary/goal/body` and so on). The whole card is the button, so it has a 1px border and no chevron. A part's page holds nothing about the others, so there is one thing to think about at a time. The extra tap is worth it.
- A part's page opens with the same icon and title as its card and a line saying what the part does. Its fields follow. Above Save, one line shows the goal the change would give, and Macros adds the split in grams. With Steps from my phone chosen, the number reads `1,854 kcal + your steps`, because the steps aren't known yet, and a line says what 10,000 steps would add for this body. Below it is today's count with the same line as Daily steps, or the button that asks for access. MyFit asks to read steps and nothing else.
- Save keeps that part only and lands on the overview, where its card is highlighted. Coming from the overview, saving is a step back; coming from the breakdown, the overview takes the form's place. Back never returns to a form already saved.
- A weight change faster than guidelines advise shows one note below the slider, for its most serious point only. It is a card with an amber info icon that slides in, links to `/docs/pace` and leaves when the pace is back in range. It never blocks Save. The limits are in `lib/domain/nutrition/pace-advice.ts`.
- Body is required, because there is no calorie goal without it. Without one, Set goal on the diary opens Body straight away. The other parts have defaults, which the first save writes too.
- Options that need settings are cards that open to hold them when chosen (Activity). A fixed amount has − and + beside its input, 50 kcal each.
- Meals aren't part of the goal. Edit meals, the last row of the diary's list, opens them and returns to that day. The row has a card's shape without its fill, because it holds no food.

## Onboarding

- **Five short steps, and none is required after the first** (decided 2026-12-26): About you, Body, Activity, Weight change, Macros. A new step has to earn its place, because a long onboarding loses people. Set up later, in the header, leaves without a goal. Once the body is set it reads Skip the rest: the choice on screen is kept if it can be saved, and later parts keep what they had, or get their defaults.
- **It fills the screen**, without the menu and breadcrumbs, so nothing leads away from it. The header has Back, the progress and the skip button. Next stays in view at the bottom, however tall the step is. No other screen does this.
- **The gauge is the thread.** It starts empty and gains a piece on each step: calories at rest, activity, the weight change, then the macros. It moves aside when a step has its own graphic, and turns into the diary's gauge at the end. With reduced motion it changes place at once.
- Body has one ruler, shared by weight, height and age. Dragging it, − and +, the arrow keys and typing in the chosen tile all set the value. A measure not looked at yet is muted, and Next opens it, so no starting value is saved by accident.
- Weight change draws the next 12 weeks with the pace usually advised in gray. A pace past it turns the line amber and shows the same note as the goal page.
- Goal setup in Settings runs it again (`/onboarding?redo`), starting from the saved goal. Only then does the first step have Back, which returns to Settings.
- The diary takes the place of all the steps in the history, so Back from it goes to where onboarding was opened from.
- Each step saves its own part as it closes. The fields and notes come from the goal pages (`lib/components/goal`), so both change together.

## Adding food

- **Add food leads with Your foods** (decided 2026-11-13): foods from the diary in one list, ranked by frequency and recency together. Each entry counts 1, and its weight halves every 14 days (`lib/domain/food-history/rank.ts`).
- While the user types, up to 3 matches from Your foods sit above the food database results. They work offline.
- A row's + logs the food again at its last amount. It goes in the meal filter's meal, or else the meal usually logged at this time of day, and lands on the diary with the entry highlighted. Tapping the row opens it to change the amount first.
- **Recipes** (decided 2026-12-21) sit above Your foods: up to 5, ranked by use the same way (each time a recipe is logged counts once, whatever its number of foods), and up to 3 matches while typing. A recipe row's + logs every food at its saved amount, in the meal filter's meal or else the meal usually logged at this time, and lands on the diary with all the new entries highlighted. Tapping the row opens it to set portions (− and + move half a portion), time and meal first. A row's second line is its calories and then its foods' names, which avoids a food count that would need plural forms.
- A logged recipe is only its food entries. Each entry remembers the recipe it came from, for the ranking, and nothing on the diary shows it.
- A diary row shows its amount in the unit it was logged in, grams or servings.
- All recipes, the link on Add food's Recipes heading, lists every recipe with the same rows and holds Create. A recipe is edited from the pencil on its page. Without recipes, the heading offers Create and a line says what a recipe is, once Your foods has something to make one from. Recipes belong to no day, so their pages sit at `/food-diary/recipes`; the link carries the day and meal being added to, and the breadcrumbs keep them. Opened without a day, they log today. Foods are picked in a full-height sheet over the form (see Surfaces): Your foods first, the food database while typing. + adds a food at its last logged amount, or one serving (else 100 g) from the database, and the sheet stays open so several foods go in quickly; the same button, now a ✓, takes the food out. The form's top card holds the name, the recipe's macro chart (as on a food entry) and Add foods; the foods follow as separate rows. A row shows its kcal and amount beside a small ring that fills clockwise from the top to the food's share of the recipe's calories, in its macro colours on a grey track, and the share as a percentage at the row's end (one food is the whole recipe, so its ring is full and the percentage is left out). The percentage sits outside the ring: inside a ring small enough for a row, it is too small to read. Tapping a row opens it in place (one at a time) to change the amount, in grams or servings, or remove the food. A recipe's foods list heaviest first, by the calories each adds; a changed food moves to its place only when its row closes, so the row being edited never moves. Its entries keep that order in the diary, where foods logged at the same time have nothing else to sort by. Deleting a recipe shows an Undo toast and leaves the entries logged from it in the diary.

## Feedback

- **Inline confirmation by default.** After a create or edit, land on the result and highlight the changed row briefly, scrolled into view. When the user stays on the page, the save button changes to `Saved ✓` for about two seconds.
- **Toasts are for what can't be shown in place:** errors, undo after a destructive action, and system events (update ready, session expired). Copying text is one more: nothing on screen changes, so "Copied" is a short toast.
- **Delete shows an Undo toast.** Deleting is quiet but reversible.
- Optimistic by default: writes are local and instant, so never show a spinner for them.
- Haptics are an enhancement where the plugin exists (see Capacitor in `docs/reference/frontend.md`); never the only signal.

How it is built: the mutation's `onSuccess` records the changed id in one small shared store; the list reads it, scrolls to the row and plays a CSS highlight. Save buttons read the mutation's `isSuccess` and reset on a timer. Toasts remain only for the cases above.

## System state

- A **persistent quiet indicator** in the header shows sync state (cloud icon). It never uses banners or toasts for routine states.
- Tapping it opens a **responsive dialog** with status, last sync time, any error and the one action available.
- Surface only what is actionable: signed out, repeated sync failures, a conflict. Offline and syncing are neutral.
- Edits keep saving locally in every state; say so when sync is paused.

## Accessibility

- Text contrast 4.5:1, large text and UI components 3:1.
- Never convey meaning by color alone; status has an icon or word.
- Visible focus ring on every interactive element.
- Support dynamic text size without clipping; let text wrap, never truncate numbers.
- Labels on every icon-only control.

## Chat

- The chat is the same product, not a skin. It follows every rule above except voice (warmer).
- The chat has one row under the app header: a picker showing the open chat's title (search and switch chats there) beside the new chat button. On touch, opening it leaves the search field unfocused so the keyboard doesn't cover the list, and it stays below the trigger, capped to the space above the keyboard. The breadcrumb stops at `Chat`.
- **Before the first chat, a notice says where messages go** (decided 2026-12-28). It takes the place of the conversation instead of opening a dialog over it, and names the AI company, its country and what it gets. The last row of that list opens the privacy policy, so the screen has one button: it agrees and opens the chat. Leaving the page is how to decline.
- Enter adds a line in the message box, on every device; only the Send button sends. Messages often run to several lines, and an early send can't be taken back.
- A message carries up to four photos, from the camera, the file picker (several at once) or a paste. Above the message box they sit in one row that scrolls sideways; once sent, they wrap two to a row above the text. Both crop to a square; tapping one opens the whole photo in a responsive dialog, scaled to fit whatever its shape. On desktop that dialog is as wide as the photo (`fitContent`).
- A tool action needing a decision (confirm a food entry, answer a clarification) is a card inside the conversation, not a modal.
- Tool card actions are one row of two buttons: `Cancel` beside the action, both `min-h-11` with text only — icons live in rows and badges, not on actions. Deletes take `destructive`, everything else the default button; a `Spinner` replaces the label while the mutation runs.
- **Foods proposed together share one card** (decided 2026-12-27), shaped like the recipe card: the macro chart of the ticked foods, then a row per food with a checkbox and its share ring, and one button that logs them (`Log 4`). Unticking a food strikes it through and takes it off the totals. Tapping its row shows its macros. Foods for one meal have one meal picker above the buttons; with several meals or times, each group's heading is its own picker with its calories. Once logged, the card lists what was logged and names the foods left out. One food alone keeps its own card.
- **A finished reply has one row of actions: copy, like, dislike, regenerate** (decided 2026-12-28). Dislike opens a menu of reasons, and picking one reports the reply, which Google Play requires for AI replies. The icons are muted, have no box and sit in the middle of their tap area. The row moves left so the first icon lines up with the text; the message clips that button to about 34px wide, an accepted exception to the 44px rule. A rating fills its icon. A reply with no text has no copy. Only the last reply has regenerate, and not once it has shown a card, because asking again could log the same food twice.
- A stale pending card becomes `Skipped` when the user moves on.
- **What the assistant looks up is one muted line** (decided 2026-12-27), not a row per step: `Thinking...`, then the lookup in progress, then `Checked: diary, food database, web` once it has moved on. The line changes in place, and opens to a compact list of the lookups, which can't be tapped. The pages the web searches found share one Sources row at the end. A reply that looked nothing up has no line.
- While a card streams in, show a spinner and a short label, not a skeleton.

## Reviewing a screen

Run `pnpm --filter @myfit/frontend screenshots` to see every screen in light and dark after a change (see [`docs/how-to/run-tests.md`](docs/how-to/run-tests.md)). Before merging UI, check:

- [ ] Every tappable thing has a 44px hit area; nothing overlaps.
- [ ] Surface matches the job (page, drawer, dialog, menu).
- [ ] Numbers carry their unit and target; digits are tabular.
- [ ] Status has an icon or word, uses ink for text, and never uses red for nutrition.
- [ ] In-progress days are not judged.
- [ ] Confirmation is inline; toasts only for errors, undo, system events and "Copied".
- [ ] All strings come from Paraglide.
- [ ] Reduced motion and dark mode both look right.
- [ ] Works one-handed, offline, and with the keyboard open.

## Known gaps

Screens that break a rule above and need design work to fix. They are bugs, not examples: don't copy them. Delete an item when its fix lands.

- **A gesture is the only way** (Never): meals reorder only by dragging the handle (`food-diary/meals/components/meal-item.svelte`). Add Move up and Move down to a row menu.
- **Touch targets** were checked at mobile width in a browser, not on a real device. Check the header first.

## Open questions

- **Visual identity:** a separate design session may further refine color, shape and signature details, and reopen the Typography rule (`Space Grotesk Variable` and `JetBrains Mono Variable` only) or the Layout rule (no new radii or shadows). Until then, those rules stand.
- **Haptics:** which actions get one (log, delete, goal met)? Not decided.
- **Red for far-off finished days:** the mocks used red for "far off" and this file removes it, since you rejected red for going over. If protein far below the floor should read stronger than amber, say so; the default is amber with a stronger word.
- **Defining "finished":** this file says past days. If a "close the day" action is wanted, it changes that rule.
- **Units:** metric only for now. Imperial would change the number format rules.
