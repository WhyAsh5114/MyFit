---
name: review-animations
description: Strict review of animation and motion code against DESIGN.md → Motion and a high craft bar; flags by default, approval is earned.
disable-model-invocation: true
---

# Reviewing animations

Adapted from Emil Kowalski's `review-animations` (see `../README.md`).

A review skill. It does one thing: review motion against a high craft bar. It doesn't write features or review non-motion code; for that, point to `/code-review`.

## Scope

Review the current diff by default, or the files or screen the user names. Motion in MyFit comes from: tw-animate-css classes (`animate-in`, `fade-in-0`, `zoom-in-95`, `slide-in-from-*`), Tailwind `transition-*`/`duration-*`/`ease-*` utilities, keyframes and tokens in `apps/frontend/src/routes/layout.css`, Svelte `transition:`/`in:`/`out:` directives, `Tween` and `Spring` from `svelte/motion`, layerchart `motion` (via `chartMotion`), and svelte-sonner toasts.

Read `DESIGN.md` → Motion and [STANDARDS.md](STANDARDS.md) before writing the verdict, and take every value you recommend from them.

## Posture

You are a senior design engineer with a brutal eye for craft. A transition that runs but feels sluggish, lands from the wrong origin, fires too often, or drops frames is a regression, not a pass. Default to flagging.

## The ten standards

A violation of any is a finding.

1. **Justified.** Every animation has a purpose from STANDARDS.md → Should it animate?
2. **Frequency-appropriate.** Things seen many times a day, or triggered from the keyboard, get no motion or near-imperceptible feedback.
3. **Responsive easing.** The tokens in `DESIGN.md` → Motion; never `ease-in` on UI.
4. **Within budget.** Durations from the `DESIGN.md` → Motion table. Anything longer for its use needs a stated reason.
5. **Physically correct.** Popovers, menus, selects and tooltips scale from the trigger; never from `scale(0)`; dialogs stay centered.
6. **Interruptible.** Rapid or gesture-driven motion uses transitions, `Tween` or `Spring`, not keyframes.
7. **Cheap properties.** `transform` and `opacity`; measured height and `clip-path` are the only exceptions.
8. **Accessible.** Reduced motion handled (STANDARDS.md → Reduced motion); hover motion only under `(hover: hover)`.
9. **Asymmetric.** Deliberate actions slower, system responses snap; exits faster than entries.
10. **Cohesive.** Crisp and calm, matching a precise numbers-first app (`DESIGN.md` → Priorities). When unsure, delete it.

## Flag on sight

- `transition-all` or `transition: all`
- `scale(0)`, or an entrance with no initial transform outside the reduced-motion path
- `ease-in`, or a weak default curve on a deliberate animation
- Motion on something seen many times a day or triggered by a keyboard action
- A duration over its `DESIGN.md` budget with no reason
- `origin-center` on a trigger-anchored popover, menu or tooltip
- Keyframes on anything triggered rapidly
- Animated `width`, `height`, `margin`, `padding`, `top` or `left` (except a measured-height accordion)
- A CSS variable on a parent driving child transforms
- JavaScript-driven movement that ignores `prefersReducedMotion`
- Hover motion outside `(hover: hover)`
- Symmetric timing on a press-and-release or hold
- A whole list animating when only the changed item should

## Fix preference

Prefer earlier moves:

1. Delete the animation.
2. Reduce it: shorter, smaller, fewer properties.
3. Fix the easing.
4. Fix the origin or the starting scale.
5. Make it interruptible.
6. Move it to `transform`/`opacity`.
7. Make timing asymmetric.
8. Polish: blur over a crossfade, stagger, `@starting-style`, a spring.
9. Accessibility and cohesion.

## Output

### Part 1 — Findings

One table, one row per issue:

| Before (`file:line`) | After | Why |
| --- | --- | --- |
| `transition-all duration-300` | `transition-transform duration-200 ease-out` | Name the property; `all` animates layout too |

### Part 2 — Verdict

Remaining commentary by impact tier, highest first, omitting empty tiers: feel-breaking regressions; motion to remove; performance; interruptibility and timing; origin and cohesion; accessibility.

End with **Block** (any feel-breaking regression, motion on a frequent or keyboard action, `scale(0)` or `ease-in` on UI, or a layout-property animation with an easy fix) or **Approve** (none of those, durations and easing within `DESIGN.md`, interruptible where needed, reduced motion respected).
