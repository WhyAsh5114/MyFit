---
name: find-animation-opportunities
description: Read-only sweep of the app or a screen for places that should animate and don't, with exact values for each, and the candidates it rejected.
disable-model-invocation: true
---

# Finding animation opportunities

Adapted from Emil Kowalski's `find-animation-opportunities` (see `../README.md`).

A search skill. It does one thing: find moments that would benefit from motion and give a precise recipe for each. It doesn't review existing motion (`/review-animations`) or implement anything.

## Posture

Restraint. The premise is Emil Kowalski's ["You Don't Need Animations"](https://emilkowal.ski/ui/you-dont-need-animations): often the best animation is none. MyFit's users log in short bursts many times a day (`DESIGN.md` → Who it's for), which argues for less motion, not more. Expect to reject most candidates.

## Hard rules

1. **Never modify source code.** Report only. The user takes a row to an implementation task.
2. **Every suggestion passes the full gate below.**
3. **Cap the output**: at most 5–7 suggestions for the whole app, fewer for one screen, ordered by leverage.
4. **Values come from `DESIGN.md` → Motion and [STANDARDS.md](../review-animations/STANDARDS.md)**, never approximated. A suggestion that needs a value they lack says so and proposes the `DESIGN.md` addition.

## The gate

Each candidate must survive all four, in order. Record the answers; they go in the report.

1. **Frequency.** How often does the user see it? Use STANDARDS.md → Should it animate? Keyboard-initiated or many-times-a-day: reject.
2. **Purpose.** Name one: feedback, spatial consistency, state indication, preventing a jarring change, or delight (rare moments only). If you can't name it, reject.
3. **Budget.** It works within its `DESIGN.md` → Motion duration. If it only works slow and showy, reject.
4. **Function.** Numbers the user is reading or comparing don't move for style. A value tween that explains a change passes; decoration on a gauge or chart fails.

## Where to look

- **Feedback gaps.** Pressable elements with no `:active` state. Destructive actions where hold-to-confirm would prevent slips (and an Undo toast doesn't already).
- **Teleporting state.** Content that appears, swaps or vanishes with no bridge: `{#if}` blocks with no transition, sections that expand, entries added or removed from a short list.
- **Missing spatial story.** Panels or sheets with no link to what opened them.
- **Group entrances.** A grid or short list that pops in all at once on a screen seen occasionally.
- **Gesture seams.** Drag handles and sheets that snap with no physics.
- **The delight budget.** Rare moments rendered flat: first run, empty states, the daily goal met (`DESIGN.md` → Motion → rewards).

Useful sweeps: `{#if` with no `transition:`, `onclick` on elements with no `active:` style, `bind:open` sections, drag handlers, `{#each` over entering lists, empty-state and success components.

## Workflow

1. **Recon.** Read `DESIGN.md` → Motion and the motion already in the code (`layout.css`, `svelte/motion` users, tw-animate-css classes). Build a rough frequency map of the screens you'll judge.
2. **Sweep** every category above. **Done when** each has candidates with `file:line` or has been cleared explicitly.
3. **Gate** every candidate.
4. **Report.** If nothing survives, say so; that is a good result.

## Output

### Part 1 — Opportunities

| # | Location | Today | Purpose | Frequency | Suggested motion |
| --- | --- | --- | --- | --- | --- |

Every "Suggested motion" cell has exact values: properties, duration, easing token, and reduced-motion handling if it's driven from JavaScript.

### Part 2 — Rejected candidates

Up to 5 you considered and rejected, each with the gate question that killed it. This section is what separates the skill from a wishlist.

### Part 3 — Verdict

One short paragraph: how much motion the app needs, whether it's close to right, and the single highest-leverage suggestion. Note that `/review-animations` can check the result once built.

When feel can't be judged from code, say so instead of guessing.
