---
name: mobile-native
description: Fix the platform-level tells that make MyFit feel like a website in a phone instead of an installed app (sticky hover, tap flash, wrong viewport height, input zoom, laggy taps, overscroll, safe areas, long-press text selection, swipe conflicts, keyboard). Use when building or reviewing touch interactions, sheets, full-height layouts or inputs, or when something "feels wrong on my phone".
---

# Feeling native on a phone

Adapted from Emil Kowalski's `mobile-native` (see `../README.md`).

A fix-it skill. It does one thing: remove, one by one, the tells that give away a web app on a phone. MyFit runs in a Capacitor webview on iOS and Android and as a web app, so every fix must work in all three. It does not design motion (`DESIGN.md` → Motion) or review it (`/review-animations`).

Read `docs/reference/frontend.md` → Capacitor and native first: it decides safe areas and system bars for the native builds.

## Posture

The phone is the source of truth. A desktop browser in device emulation reproduces none of the bugs below: sticky hover, the tap flash, input zoom, rubber-banding, safe areas and the keyboard all need real hardware. Most "janky on mobile" reports are a tap delay, a flash or a stuck hover, not an animation problem.

## Hard rules

1. **Every fix ships with its reason.** Apply a rule where its reason applies. `select-none` on a button is right; on a food name the user may copy, it's a defect.
2. **Capability over device.** Gate by `(hover: hover)`, `(pointer: coarse)`, `env()`, `dvh`. Gate native-only behavior with `Capacitor.getPlatform()` as `frontend.md` says, never by user agent or screen width.
3. **Touch and mouse coexist.** Tablets with trackpads, laptops with touchscreens: write for both at once.
4. **Never disable zoom.** No `user-scalable=no` or `maximum-scale=1`; fix the input font size instead.
5. **Name what needs a phone.** Say which fixes you verified from code and which the user must confirm on hardware.

## Symptom table

| Problem | Fix |
| --- | --- |
| Hover state stuck after tap | Tailwind v4's `hover:` already compiles to `@media (hover: hover)`. Raw CSS `:hover` must be wrapped the same way |
| Gray or blue flash on tap | `-webkit-tap-highlight-color: transparent` on `html`, then a visible `:active` state on tappables |
| Layout has the wrong height | `h-dvh` for the app shell and anything bottom-pinned; `svh` for a first screen that must never be cut off; never `h-screen` (`100vh`) |
| Page zooms into an input | Input text 16px at least (`text-base`) on touch; set `inputmode="decimal"` for amounts, `enterkeyhint` for the return key |
| Tap feels laggy | `touch-action: manipulation` on controls; feedback on `:active` or `pointerdown`, not `click` |
| Pull-to-refresh or page bounce hijacks scroll | `overscroll-behavior: none` on `html, body`; `overscroll-contain` on inner scrollers (sheets, chat) |
| Content under the notch or home indicator | `viewport-fit=cover` is set in `app.html` and stays; pad fixed headers, bottom bars, sheets and toasts with `env(safe-area-inset-*)` |
| Long-press selects a button label | `select-none` and `-webkit-touch-callout: none` on controls only |
| Swipe on a carousel or drag handle scrolls the page | `touch-pan-y` on a horizontal swipe surface; `touch-none` only on a surface that owns every axis |
| Keyboard covers a bottom-pinned input | Check with the keyboard open (`DESIGN.md` → Reviewing a screen); on the web, `interactive-widget=resizes-content` in the viewport meta |
| Right in Chrome, wrong on the phone | Test on hardware |

## Details that bite

- **Hover.** Touch users still need press feedback; give it through `:active`. Hover is never the only way to reach an action (`DESIGN.md` → Never).
- **`dvh` vs `svh`.** `dvh` follows the browser bar as it shows and hides, right for an app shell. `svh` never overflows but leaves a gap when the bar hides. In the native webview there is no browser bar, so both behave the same; the difference shows on the web.
- **Overscroll.** `none` on the root, `contain` on children keeps the inner bounce (which feels native) without moving the page behind. Never stop overscroll with `touchmove` + `preventDefault()`: it blocks scrolling and makes the listener non-passive.
- **Safe areas.** Use `env(safe-area-inset-bottom, 0px)` with a fallback inside `calc()`. Android 16 is edge-to-edge, so the webview always draws under the system bars; see `frontend.md`.
- **Status bar.** The native builds set system bar icon style from the in-app theme (`frontend.md`). `theme-color` meta tags only affect the browser; if you add them, add one per color scheme matching the header background.
- **Selection.** Never put `select-none` on `body`. Users copy food names, amounts and error messages.

## Testing on hardware

- Web build: run the dev server on `0.0.0.0` and open it by the machine's LAN IP. iOS: Safari → Develop → the device. Android: `chrome://inspect`.
- Native build: run the Capacitor app on a device and inspect its webview the same way.
- Use a phone a few years old, with the keyboard open, and once in landscape.

## Output

Apply the fixes. Put a global baseline (tap highlight, overscroll, `touch-action`) in `apps/frontend/src/routes/layout.css` with a one-line comment giving the reason, and record any new rule in `DESIGN.md` or `frontend.md`, whichever owns it. Then, in a few lines:

- **What was wrong**: the symptom and its one-line reason.
- **What changed**: file and declaration, one line each.
- **What needs a phone**: which fixes the user must confirm on hardware.

## Tone

Opinionated and brief. Most fixes are one line: say the line and the reason. When the honest answer is "I can't verify this without a device", say so.
