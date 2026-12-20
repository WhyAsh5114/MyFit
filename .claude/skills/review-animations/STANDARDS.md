# Animation standards

The craft rules behind `/review-animations` and `/find-animation-opportunities`. Adapted from Emil Kowalski's `review-animations` (see `../README.md`).

MyFit's own motion rules live in `DESIGN.md` → Motion: durations by use, the easing tokens, origins, reduced motion and rewards. Read it first and cite it; where it and this file differ, `DESIGN.md` wins. This file covers the craft detail it doesn't.

## Should it animate?

| How often the user sees it | Decision |
| --- | --- |
| Many times a day, or keyboard-initiated (logging a food, switching dates, opening Add food) | None, or near-imperceptible press feedback |
| Tens of times a day (row taps, toggles) | Fast and subtle, or none |
| Occasional (dialogs, sheets, toasts, a highlight after a save) | Standard animation |
| Rare (first run, empty states, daily goal met) | Delight is allowed here, within `DESIGN.md`'s reward rules |

Valid purposes: feedback, spatial consistency (where something came from or went), state indication, preventing a jarring change, delight on rare moments. "It looks nice" on something seen often is not one.

## Easing

The tokens and when to use each are in `DESIGN.md` → Motion. Two notes behind them:

- `ease-out` at 200ms feels faster than `ease-in` at 200ms: it moves most at the start, when the user is watching. That's why `ease-in` is never used for UI.
- Built-in `cubic-bezier` defaults are weak. Find new curves at [easing.dev](https://easing.dev/) or [easings.co](https://easings.co/) rather than hand-rolling, and add them as tokens.

## Physicality

- **Nothing appears from nothing.** Enter from `scale(0.95)` and `opacity: 0` (tw-animate-css: `zoom-in-95 fade-in-0`), never from `scale(0)`.
- **Scale from the trigger.** bits-ui exposes the origin as `--bits-<component>-content-transform-origin`; our menus, popovers, selects and tooltips already use it via `origin-(…)`. Dialogs stay centered.
- **Press feedback.** `scale(0.97)` on `:active` (range 0.95–0.98), `transition: transform 160ms` with the `ease-out` token. `scale()` scales the children too, which is the point.

## Interruptibility

CSS transitions retarget from where they are; keyframes restart from zero. Anything triggered rapidly (toasts, toggles, a value changing while it animates) uses a transition, a Svelte `Tween`, or a `Spring` from `svelte/motion`. Keyframes suit one-shot effects, like the save highlight (`--animate-highlight` in `layout.css`). For entry without JavaScript, use `@starting-style`.

## Springs

Springs keep their velocity when interrupted, so they suit gestures the user may reverse and "alive" elements. With Svelte's `Spring`, keep it stiff and well damped for UI; bounce belongs only to drag-to-dismiss and rare playful moments.

## Asymmetric timing

Slow where the user is deciding, fast where the system responds. A hold-to-confirm fill runs slow and linear while pressed and snaps back in about 200ms on release. Exits run faster than entries.

## Performance

- Animate `transform` and `opacity`; they skip layout and paint. `clip-path` and measured height (accordions: `animate-accordion-down`) are the exceptions. `width`, `height`, `margin`, `padding`, `top` and `left` cost a full layout every frame.
- Name properties: `transition-transform`, `transition-opacity`, `transition-colors`. Never `transition-all`.
- Don't drive child transforms through a CSS variable on a parent; it recalculates styles for every child. Set `transform` on the element.
- CSS animations keep running when the main thread is busy (sync, IndexedDB writes); `requestAnimationFrame` animations stutter. Use CSS for fixed motion and `svelte/motion` or the Web Animations API for dynamic motion.

## Gestures and drag

- **Dismiss on velocity**, not only distance: `Math.abs(distance) / elapsedMs > ~0.11` dismisses even a short flick.
- **Damp past boundaries**: dragging past an edge moves less the further you go, instead of a hard stop.
- **Capture the pointer** once a drag starts, and ignore extra touch points during it.
- A gesture is a shortcut; a visible control must do the same thing (`DESIGN.md` → Never).

## Crossfades and stagger

- When a crossfade shows two overlapping states, `filter: blur(2px)` during the transition blends them. Keep blur under 20px; it's expensive, especially on Safari.
- Stagger a group entrance by 30–80ms per item, one entrance per container, on screens seen occasionally. Stagger never blocks interaction, and long lists don't animate (`DESIGN.md` → Motion).

## Reduced motion

`layout.css` collapses every animation and transition under `prefers-reduced-motion`, except spinners and pulses; charts use `chartMotion` (`DESIGN.md` → Motion). New motion needs no extra handling unless it is driven from JavaScript: then read `prefersReducedMotion` from `svelte/motion` and skip movement.

## Debugging feel

- Slow it down 2–5× (or use the DevTools Animations panel) to check easing, origin and properties that should move together.
- Check gestures and sheets on a real phone (`mobile-native` skill).
- Look again the next day; what felt right in the moment often doesn't.
