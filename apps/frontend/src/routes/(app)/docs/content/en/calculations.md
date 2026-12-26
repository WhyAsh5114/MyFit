---
title: Calculations
summary: The exact formulas behind every number in the diary.
---

## Food you eat

Every food stores its nutrition per 100 g. MyFit scales each value to the amount you ate.

```
amount eaten = value per 100 g × grams ÷ 100
```

- Meal and day totals add up the exact values and round only what is shown, so a total can differ by 1 from the numbers above it.
- A quantity in servings is turned into grams first, using the serving size on the food.
- Calories come from the food's own value. MyFit doesn't recalculate them from the macros.
- “{{warning}}” means the calories are far from 4 × carbs + 9 × fat + 4 × protein. The gap allowed is 10 kcal or 10%, whichever is larger. Alcohol, fiber and sweeteners can cause it on a correct label.

## Calorie goal

```
calorie goal = BMR + activity + thermic effect + daily change
```

Calories left are the calorie goal minus the calories you've eaten.

### {{bmr}}

MyFit uses the Harris-Benedict equation, as revised in 1984. Body fat isn't part of it.

```
Male: 88.362 + 13.397 × weight + 4.799 × height − 5.677 × age
```

```
Female: 447.593 + 9.247 × weight + 3.098 × height − 4.33 × age
```

Weight is in kg, height in cm and age in years.

### {{activity}}

A fixed amount and the activities you log are added as they are. Steps are turned into a distance using your height, then into calories. Only what walking burns on top of resting is added, because your BMR already covers the whole day.

```
km = steps × height in cm × 0.43 ÷ 100,000
```

```
kcal = {{walkingRate}} × weight in kg × km
```

### {{tef}}

MyFit adds a share of the calories in each macro you log, using 4 kcal per gram of carbs and protein, 9 for fat and 7 for alcohol.

| Calories from | Share added    |
| ------------- | -------------- |
| {{carbs}}     | {{carbsTef}}   |
| {{fat}}       | {{fatTef}}     |
| {{protein}}   | {{proteinTef}} |
| {{alcohol}}   | {{alcoholTef}} |

A food with calories but no macros counts as {{fallbackTef}} of its calories. No food adds more than 30% of its calories.

### Daily change

The weight change you pick is spread evenly over the week, at {{kcalPerKg}} kcal per kg. It is negative when you want to lose weight.

```
daily change = kg per week × {{kcalPerKg}} ÷ 7
```

## Worked example

A 30-year-old man weighs 80 kg and is 180 cm tall. He wants to lose 0.25 kg a week. So far today he has walked 8,000 steps and eaten 50 g of rolled oats.

| Part                              |            Calories |
| --------------------------------- | ------------------: |
| {{bmr}}                           |      {{exampleBmr}} |
| Activity ({{exampleSteps}} steps) | {{exampleActivity}} |
| Thermic effect of the oats        |      {{exampleTef}} |
| Daily change (−0.25 kg a week)    |   {{exampleChange}} |
| **Calorie goal**                  | **{{exampleGoal}}** |
| Eaten (50 g × 370 kcal ÷ 100)     |    {{exampleEaten}} |
| **Calories left**                 | **{{exampleLeft}}** |

## {{macroTargets}}

A target in grams stays the same every day. A percentage is a share of the day's calorie goal, so its grams rise and fall with the goal. A gram counts as 4 kcal for carbs and protein, and 9 kcal for fat.

```
grams = calorie goal × percentage ÷ 100 ÷ kcal per gram
```

## On target and off target

A finished day is on target when the calories eaten fall in this range of the calorie goal:

| Aim              | On target   |
| ---------------- | ----------- |
| {{goalCut}}      | 80% to 102% |
| {{goalMaintain}} | 93% to 107% |
| {{goalBulk}}     | 95% to 115% |

Today is flagged only once you are over: past 100% when cutting or maintaining, and past 115% when bulking.

## Micronutrients

References are the US Dietary Reference Intakes for your age and sex, except saturated fat, which follows the Dietary Guidelines for Americans.

- Amounts to reach: {{nutrientsToReach}}.
- Limits to stay under: {{nutrientsToLimit}}.
- Fiber is 14 g per 1,000 kcal of your calorie goal, saturated fat is 10% of the goal's calories, and sodium is 2,300 mg for everyone.

## Sources

The research behind these formulas. Papers are in English, and some need payment to read in full.

### {{bmr}}

No equation is best for everyone, and any of them can be more than 10% off for one person. In reviews of many studies, the original Harris-Benedict equation did well for people with overweight and severe obesity, and was right on average for athletes. The 1984 revision gives similar results. For adults in general, an older review preferred the Mifflin-St Jeor equation.

- [The Harris Benedict equation reevaluated: resting energy requirements and the body cell mass](https://doi.org/10.1093/ajcn/40.1.168)\
  Study · 1984
- [Estimates of resting energy expenditure and total energy expenditure using predictive equations in adults with overweight and obesity](https://doi.org/10.1093/nutrit/nuac031)\
  Meta-analysis · 2022
- [Adequacy of basal metabolic rate prediction equations in individuals with severe obesity](https://doi.org/10.1111/obr.13739)\
  Meta-analysis · 2024
- [Accuracy of resting metabolic rate prediction equations in athletes](https://doi.org/10.1007/s40279-023-01896-z)\
  Meta-analysis · 2023
- [Comparison of predictive equations for resting metabolic rate in healthy nonobese and obese adults](https://doi.org/10.1016/j.jada.2005.02.005)\
  Review · 2005

### {{activity}}

Walking burns about {{walkingRate}} kcal per kg per km on top of resting, the average for adults aged 18 to 41 in a meta-analysis. Adults over about 60 burn around 17% more. The Compendium gives nearly the same number once resting calories are taken out. The step length of 43% of your height is a common rule of thumb.

- [The metabolic cost of walking in healthy young and older adults](https://doi.org/10.1038/s41598-019-45602-4)\
  Meta-analysis · 2019
- [2024 Adult Compendium of Physical Activities](https://pubmed.ncbi.nlm.nih.gov/38242596/)\
  Reference table · 2024

### {{tef}}

Digestion costs 20–30% of the calories in protein, 5–10% in carbs, 0–3% in fat and 10–30% in alcohol. MyFit uses the middle of each range, except for alcohol, where 16% is its own lower figure. More protein in a meal raises the cost, as a meta-analysis found.

- [Diets for body weight reduction](https://doi.org/10.1080/15502783.2026.2740266)\
  ISSN position stand · 2026
- [Diets and body composition](https://doi.org/10.1186/s12970-017-0174-y)\
  ISSN position stand, for alcohol · 2017
- [Effects of varying protein amounts and types on diet-induced thermogenesis](https://doi.org/10.1016/j.advnut.2024.100332)\
  Meta-analysis · 2024

### Daily change

{{kcalPerKg}} kcal per kg is a rule of thumb. It is close for people with a lot of body fat. Leaner people need a smaller deficit for each kg they lose.

An expert panel advises against using it to predict weight over months, because you burn less as you get lighter. MyFit uses it only for the daily change. Update your bodyweight as it changes, and your BMR follows.

- [Energy balance and its components: implications for body weight regulation](https://doi.org/10.3945/ajcn.112.036350)\
  Consensus statement · 2012
- [What is the required energy deficit per unit weight loss?](https://doi.org/10.1038/sj.ijo.0803720)\
  Study · 2008

### On target and off target

The on-target ranges are MyFit's own choice, not a research finding.
