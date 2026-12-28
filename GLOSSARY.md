# MyFit

MyFit is a nutrition tracker for people who log macros precisely. These are the product's words. Use them in code, docs, UI copy and conversation, and add a term when one is settled. The format is in `.claude/skills/domain-modeling/GLOSSARY-FORMAT.md`.

## Diary

**Diary**:
The record of what a user ate and did, shown one day at a time.
_Avoid_: log, journal

**Diary day**:
One calendar day in the user's local time zone, which entries belong to by when they happened.
_Avoid_: date (alone), UTC day

**Finished day**:
A diary day before today. Only a finished day is judged on or off target.
_Avoid_: closed day, complete day

**7-day average**:
The average calories of the last 7 finished days, against the average of their calorie goals. Days without food are left out. A calendar week appears only in the diary's calendar.
_Avoid_: weekly average, rolling average, week (for these 7 days)

**Trend**:
The page that shows how days and their average went against the calorie goal over 7, 30 or 90 days.
_Avoid_: statistics, report, history

**Meal**:
A user-named group in the diary that food entries sit in, such as Breakfast. Meals have an order and can be hidden.
_Avoid_: category, slot

**Food entry**:
A food the user ate, with its amount, time and nutrition per 100 g.
_Avoid_: log, item, food (alone)

**Activity entry**:
Something that burned calories on a diary day. The user logs one with a name and its calories; the app generates one a day from steps or a fixed amount, as set on the goal page. They add up.
_Avoid_: exercise, workout

## Foods

**Food database**:
The public catalogue of packaged and generic foods (from Open Food Facts) that the user searches or scans.
_Avoid_: nutrition data (in UI copy), products

**Your foods**:
The foods a user has logged before, ranked by how often and how recently they logged each.
_Avoid_: history, recents, favourites

**Recipe**:
A user-named set of foods with their amounts, logged in one step. Logging it adds each food as its own food entry; the diary has no recipe entry, and editing or deleting the recipe never changes entries already logged.
_Avoid_: combo, template, meal (a meal is a group in the diary)

## Goals

**Macros**:
Carbs, fat and protein, always in that order (C F P).
_Avoid_: macronutrients (in UI copy)

**Calorie goal**:
The calories a user aims to eat in a day, derived from their metrics, activity, thermic effect and weekly change.
_Avoid_: calorie target, budget, limit

**Thermic effect (TEF)**:
Shown as "Digesting food (TEF)". The energy spent digesting and processing food, calculated from the macros of logged food entries and added to the day's calorie goal.
_Avoid_: digestion calories, DIT (in UI copy)

**Macro targets**:
The user's daily amounts for carbs, fat and protein, and their weekly weight change, which sets whether they are cutting, maintaining or bulking.
_Avoid_: macro goals, plan

**Metrics**:
The user's bodyweight, height, body fat, age and sex, under Body on the goal page. All but body fat are used to estimate the calories they burn at rest.
_Avoid_: body stats, profile

**On target / Off target**:
How a finished day went against a goal. Off target has a direction, over or under. There is no third status.
_Avoid_: good / bad, failed, missed

## Assistant

**Chat**:
A conversation with the assistant, which can read the diary and propose entries for the user to confirm.
_Avoid_: AI, bot, conversation (as a feature name)
