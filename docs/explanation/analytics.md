# Analytics

PostHog shows how people move through the app: funnels, retention, replays and errors. It may learn what people do, never what they eat, type or ask. This page explains how the app keeps both halves of that true. The setup is in `#lib/services/analytics.ts`.

## People are counted by id

`identifyAccount` sends the account's user id and nothing else. PostHog counts distinct people by that id, so one account on two devices is one person. An email or a name would add nothing to the count.

The account root identifies the account on every start, not only at login. Without that, a browser that loses PostHog's storage while the user stays signed in would count as a new person. The login form also identifies the account, so its login event belongs to it.

To find someone who reported a bug, look up their user id in our database by email, then search PostHog for the id.

## Content is hidden by default

- **Events** carry how something was done (`source: 'manual'`, `food_count: 3`), never the food, the amount or the message.
- **Autocapture** records which element was tapped, without its text, labels or links.
- **Replays** keep the layout, taps and navigation. All text and input is masked, attributes that repeat text (such as `aria-label`) are masked, and the user's photos are blocked.
- **URLs** lose the parameters that hold typed text, such as `search`. Add a parameter to `PRIVATE_URL_PARAMS` when a page puts typed text in its URL.

A new screen is hidden without extra work. A new event must follow the first rule by hand. `tests/e2e/analytics.spec.ts` searches everything a session sends to PostHog, replays included, for private text.

These settings live in the app, so they win over the "Privacy and masking" settings of the PostHog project.
