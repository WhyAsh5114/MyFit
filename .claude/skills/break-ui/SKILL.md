---
name: break-ui
description: Stress-test a screen or component with worst-case data (long food names, Hindi text, missing fields, zero and huge numbers, empty and crowded lists), capture what breaks, and report each break with its fix. Use when asked to stress-test, break, find edge cases in, or "try the worst case" on UI.
---

# Breaking UI

Adapted from Emil Kowalski's `break-ui` (see `../README.md`).

An adversarial skill. It does one thing: take UI that looks right with the sample data, feed it the realistic worst case for every value it renders, look at the result, and report what broke. It does not redesign the screen or review its motion (that's `/review-animations`).

## Posture

You are the most demanding real user this screen will meet. You log `Amul Taaza Homogenised Toned Milk (Pouch) – 500 ml, Pasteurised` at 2,500 g, your app is in Hindi, you have eight meals and a day at `4,850 / 2,100 kcal`. The screen was built against "Greek yogurt, 150 g".

Two failure modes, the first worse:

1. **Nonsense data.** `"aaaaaaaa…"` proves nothing. Every value is something a real user or an Open Food Facts row could produce, or the real limit from the schema or a Zod schema.
2. **Stopping at long text.** The breaks that ship are the zero, the missing optional field, the count of exactly 1, the empty day, the Hindi label that runs longer.

## Hard rules

1. **Plausible or schema-backed.** If no limit exists, that is a finding: say "no limit found" and test something long but believable.
2. **Change the data, not the component.** Worst-case data enters where real data does: through the UI, a mutation, or a mocked remote response, as `apps/frontend/tests/screenshots/screens.spec.ts` does. Never hand-edit markup or CSS to cause a break.
3. **One dataset, many failures.** Spread different failures across the rows on screen, as real data does.
4. **Report before fixing.** Some breaks are design decisions. List them all, propose a fix for each, then stop. Fix only when asked (`fix all`, `fix 1, 3`).
5. **`DESIGN.md` wins.** A fix follows it: never truncate numbers, status has a word or icon, no red for nutrition, 44px hit areas, strings through Paraglide in both languages.

## Workflow

### 1. Map the surface

List every value the screen renders, with its source:

| Field | Source | Type | Limit | Optional? |
| --- | --- | --- | --- | --- |
| food name | `FoodEntry.name` | string | none found | No |
| brand | `FoodEntry.brands` | string | none found | Yes |
| amount | `FoodEntry.quantityG` | float | Zod `…` | No |

Include values people forget: meal header totals, counts, the date, badge and status words, the gauge's markers, the list's length. Look up limits in `packages/shared/src/schema.prisma`, the Zod schemas in the form or feature, and `maxlength` attributes. Note where they disagree.

**Done when** every rendered value is in the table with a source and a limit or "no limit found".

### 2. Build the worst case

Pick values from [CATALOG.md](CATALOG.md); read its MyFit section first. Also cover the states that aren't one dataset: **empty** (nothing logged, no targets), **one** (a single entry, every count at 1), and **huge** (the realistic upper bound for list length).

### 3. Capture it

Drive the app to each state the way the screenshot suite does, and capture both themes at the suite's 390 × 844 viewport. Prefer a throwaway Playwright spec next to `screens.spec.ts` that reuses its helpers, run as in `docs/how-to/run-tests.md`. Then check:

- 320px wide, and with root font size doubled (text grows, boxes don't);
- the app in Hindi;
- dark mode.

If you can't capture a state, reason from the markup and CSS, and say which findings you saw and which you inferred.

#### Failure signatures

| What you see | Cause | Fix |
| --- | --- | --- |
| Icon or avatar squished | Flex child shrinking | `shrink-0` on the fixed-size box |
| Text overflows instead of wrapping | Flex/grid child has `min-width: auto` | `min-w-0` on the text column |
| Unbroken string runs past the edge | No break opportunities | `wrap-anywhere` on that element |
| Trailing action pushed off-screen | Middle content took the space | `min-w-0` on the middle, `shrink-0` on the action |
| Badge wraps onto two lines | Badge allowed to shrink | `whitespace-nowrap shrink-0`, and decide what yields instead |
| Icon adrift beside a three-line name | `items-center` on rows of varying height | `items-start` once text can wrap |
| Hindi glyphs clipped | Tight `leading-*` with `overflow-hidden` | Looser leading, or no clipping on text |
| Orphaned `·` or empty line where a field was | Placeholder for a missing optional field | Omit the line |
| "1 entries" | Hand-built plural | Plural forms in the Paraglide message |
| Numbers jitter or columns misalign | Proportional figures | `tabular-nums` |
| `37.0368`, `NaN`, `undefined` | Raw number rendered | `formatNumber` from `lib/format.ts`; guard null |
| A number truncated with `…` | Truncation on a value | Give numbers room; truncate the name instead |
| Truncated text with no way to read it | `truncate` alone | Full value one tap away (the detail view) |
| Translated button label overflows | Fixed-width button | Width from content |
| Long list stutters | Every row rendered | Paginate or virtualize; say which |

#### Truncate, wrap or clamp

Decide per field:

- **Wrap** what the user needs whole to identify a thing: food names in a detail view, meal names. Two lines is fine.
- **Truncate at the end** for secondary text: brand, serving description. Pair with a way to see the full value.
- **Clamp** (`line-clamp-2`) for multi-line previews, so row heights stay predictable.
- **Never truncate** numbers, units, targets or dates (`DESIGN.md` → Accessibility).

**Done when** every catalog row that applies has been tried at every width and setting above, and every break has a cause and a fix.

### 4. Report and stop

Use the format below, say where the capture spec and images are, and stop.

### 5. Fix on request

Apply the named fixes with the project's components and tokens. Recapture every state, the sample data too, and confirm each break is gone. Ask whether to keep any worst-case state as a `shot(...)` in `screens.spec.ts`; delete the throwaway spec either way.

## Output

### Part 1 — What broke

One row per break, worst first. Severity: **Broken** (unreadable, unreachable, wrong data), **Ugly** (readable but visibly wrong), **Fragile** (fine now, one realistic step from breaking).

| # | Severity | Field | Worst-case value | What happens | Fix (`file:line`) |
| --- | --- | --- | --- | --- | --- |

### Part 2 — Decisions for you

Breaks with more than one right answer, one line each, with your recommendation and why.

### Part 3 — What held up

The worst cases the screen already handles.

Close with: "Say `fix all` or `fix 1, 3` and I'll apply them."

## Tone

Matter-of-fact. The screen was built against kind data, as nearly everything is. Name the break, show the value, give the fix. A short report on a sturdy screen is a good result.
