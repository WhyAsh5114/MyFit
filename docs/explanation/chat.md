# Chat

The chat logs and edits food and activities in conversation. It follows one rule: **a tool runs where its data is.**

## The user agrees before the first message

Until the user agrees, the page shows `chat-notice.svelte` in place of the whole conversation, so nothing can be sent: not a message, a retry or a confirmed card. The notice names the AI provider, its country and what it gets. `lib/features/assistant/chat/notice.ts` remembers the answer in `localStorage`, for one account on one device, so a new device asks again. The API doesn't check it.

When the provider changes, change its name in `notice.ts` so everyone is asked again, along with the notice's text and the [privacy policy](../reference/writing.md#privacy-policy).

## Rated and reported replies

Disliking a reply (`reply-actions.svelte`) asks for a reason and reports it. It sends the PostHog event `chat_reply_reported` with the reason, the chat id and the message id, never the text ([Analytics](analytics.md#content-is-hidden-by-default)). To read a reported reply, look up the `ChatMessage` with that id in our database, where sync has put it. Google Play requires reporting inside the app, so don't replace it with a link to email. A like sends `chat_reply_liked` with the same ids. Neither is saved with the message, so a reload forgets the rating.

## Regenerating a reply

Regenerate drops the last reply, lookups included, and asks the question again. The next save deletes the old message. `canRegenerate` refuses a reply with a card: the user may have confirmed it, and a model that forgot it would propose the same change twice. Try again, after an error, keeps the answered cards instead (`messagesToRetry`).

## Tools over user data run in the app

The user's diary lives on the device (see [Local-first data](local-first.md)), so the server declares these tools without an `execute` (under `apps/api/src/features/chat/tools/`, split by resource), and the app answers them. `lib/features/assistant/tools/app-tools.ts` lists every such tool with the function that answers it. The function returns the answer, or `null` to leave it to the user on the tool's card. If it throws, the model is told the call failed. The functions sit in `lib/features/assistant/tools/{resource}/` (with shared helpers in `_common/`), and the tool cards mirror that grouping under `chat/components/parts/tools/`, where `tool-cards.ts` lists the card for each tool:

- `readFoodEntries` reads the local diary from `onToolCall`. The server sees only the result.
- `createFoodEntry` waits for the user to confirm its card and pick the meal. The entry is logged at `eatenAt` (the model's local time) or now. The model makes one call per food. `groupParts` (`lib/features/assistant/chat/group-parts.ts`) puts calls that follow each other on one card (`food-entry/create-many.svelte`), whose confirm logs every ticked food in one write and answers all the calls: `logged: false` for a food left out.
- `deleteFoodEntries` shows the entries it names, read from the device, for one confirm.
- `updateFoodEntries` shows each entry with its old and new values, for one confirm.
- `readActivityEntries` reads each day's activity from `onToolCall`. What the goal adds for the day (a fixed amount or steps) is listed apart as `daily`, without an id, because only the goal page can change it. `stepsCounted` tells the model that a walk or a run is already in the day's steps.
- `createActivityEntry` shows the name and the calories for one confirm. When steps count on that day, the card shows the same reminder as Add activity.
- `updateActivityEntries` and `deleteActivityEntries` work like the food ones, on activities the user logged.
- `readRecipes` reads the user's saved recipes (with ingredient ids and scaled macros) from `onToolCall`.
- `logRecipe` shows the saved recipe with its scaled foods, a half-portion stepper and the meal picker; confirming logs each ingredient as its own food entry with `recipeId` set.
- `createRecipe` shows the proposed recipe's macro chart and ingredients (heaviest first) for one confirm, flagging duplicate names before saving.
- `updateRecipe` shows the calorie and macro delta plus only the name and ingredient changes (added, edited, removed) for one confirm.
- `deleteRecipes` shows the recipes it names, read from the device, for one confirm; entries already logged from them stay in the diary.

A change that names only entries, recipes or recipe ingredients the device doesn't have is answered at once, because its card would be empty. When only some are missing, the card shows the rest, and the answer lists the missing ids.

A call can also stay open: the user sends a message instead of confirming, or the app closes. `resolveMessages` in `apps/api/src/features/chat/messages.ts` closes every open call with the same message before the model sees it: not completed, nothing changed, don't repeat it unless the user still wants it.

### Adding a tool

1. Declare it in the resource's file under `apps/api/src/features/chat/tools/` and add it to that resource's tools.
2. Add its function to `app-tools.ts`, or `waitForUser` when only the user can answer. A tool the server runs skips this step.
3. Add its card to `tool-cards.ts`, typing the card's `part` as `ToolPart<'yourTool'>`. Build a card the user confirms from `chat/components/parts/tools/_common/`: `proposal-card.svelte` asks for the confirm, inside `create-states.svelte` for something new, or `tool-states.svelte` for a change to saved data, whose `result-card.svelte` lists what was done. The confirm button calls `session.confirm`, which writes, answers the model, and leaves the card open when the write fails.

`pnpm check` fails until steps 2 and 3 are done.

## The model never makes up calories burned

An activity is logged at the number the user gives. Without one, the model asks what their watch or app showed, and estimates only when the user asks it to, saying so. From a photo that shows both, it takes active calories, because total calories also count energy at rest, which is already in the goal. It never suggests how much to burn. These rules are in `apps/api/src/features/chat/system-prompt.ts`.

## Tools over public data run on the server

`searchFoods` (the Open Food Facts table) and `webSearch` (Exa, only while `EXA_API_KEY` is set) run on the server. One request can take several steps (`stopWhen`).

The app sends the user's local date and time and their meal names with each request, because the server's clock can be on another day.

## Thinking is kept but not shown

A reasoning model's thinking is part of the stored message, because the app sends it back with the next request, and DeepSeek [rejects a tool conversation without it](https://api-docs.deepseek.com/guides/thinking_mode). The user never sees it. `batchReasoning` (`apps/api/src/features/chat/batch-reasoning.ts`) sends it about twice a second instead of once per token, because every piece makes the phone update the whole message.

`groupParts` (`lib/features/assistant/chat/group-parts.ts`) gathers the thinking and the lookups between two things the user reads into one line (`chat/components/parts/steps.svelte`). A new tool that only looks something up joins `LookupPart` there.

## Chats are saved locally and synced

`Chat` and `ChatMessage` are ordinary synced models. A message is stored as the AI SDK message, with `parts` as JSON. A `ChatSession` saves after a send, after each tool answer, and when a response finishes. It writes only the messages that changed, and deletes one the chat dropped. It never brings back a chat that was deleted, here or on another device.

The open conversation outlives its page, so it isn't rebuilt when the page reloads its data. The exception is a change from another device, such as a card confirmed there, which must not ask again here: once no reply is in progress, the chat opens again from the database (`openChat` in `chat/components/chat.svelte.ts`).

When a reply fails, Try again keeps the reply up to its last answered tool call and asks the model to go on from there (`messagesToRetry` in `lib/features/assistant/chat/model.ts`). The app may already have written what the user confirmed, so a model that forgot it would propose it a second time.

A new chat is named by a separate call, `POST /api/chat/title`, which the app makes beside the first message and saves when it returns. If the call fails, the chat keeps the default title.

## Photos are stored outside the message

The app uploads a photo to `POST /api/chat/images` (S3-compatible storage; SeaweedFS in `docker-compose.yml`), and the message part keeps `chat-image:<id>`. The API turns that into image data for the model and serves the image back to the app.

A message carries up to `CHAT_IMAGES_PER_MESSAGE` photos. One request sends the model the same number, newest first, and describes older ones in words, so every photo of the newest message reaches it.

### Pasting a photo on Android

Android's WebView tells the keyboard that a text box takes only text, so Gboard refuses to insert an image from its clipboard. `ImagePasteWebView.java` replaces Capacitor's WebView (through the app's own `capacitor_bridge_layout_main.xml`), accepts the image, and dispatches it to the page as an ordinary `paste` event. The chat therefore has one paste handler for every platform. Only multi-line boxes accept images, and the message box is the only one in the app: a page that adds another `<textarea>` gets these events too.

This is native code, so it reaches users with a store release. An older binary keeps refusing the image.
