# Health evidence

Rules for every health number, limit, formula and recommendation in MyFit: in the code, on screen, in the user docs and in what the chat is told. People act on these, so each one needs a source that would change a doctor's advice, not one study that happened to agree.

## Pick the source

Use the highest kind that covers the claim, and the newest of that kind:

1. **A current guideline** from a global or national health body (WHO, EFSA, CDC, NICE, NHS), or a guideline or position stand from a medical or scientific society (EASL, ISSN).
2. **A meta-analysis or systematic review**, of randomised trials where they exist.

A single trial, an observational study, a narrative review, a textbook or a blog is not enough, however often it is quoted. When nothing better exists, leave the claim out and say so to the user. Don't ship it with a caveat.

A formula, such as a BMR equation, may cite the paper that defines it. Pair it with a review that tests how well it works.

## Look for it

- **Search every time.** Don't cite from memory. Look for the current edition of a guideline and for reviews from the last five years, even when the code already has a source.
- **Replace an older source** when a newer one of the same or a higher kind covers the claim. Keep it when none does, and say in your summary that you looked.
- **Read the source.** Find the sentence or the number in the guideline or the abstract itself. A search summary, or another paper citing it, doesn't count.
- **Check who was studied.** If that is narrower than the people who will see the claim, such as athletes or people with obesity, say so on the docs page.
- **When good sources disagree**, follow the higher kind, then the newer one, and tell people about the disagreement on the docs page.

## Write it

- Say no more than the source does. "Makes gallstones more likely" is not "causes gallstones".
- Keep each number in one constant in `lib/domain/`, and show it in the docs with a placeholder.
- List the source on the docs page that explains the number, with its kind and year ([user docs](writing.md#user-docs)).
- When a number is MyFit's own choice, or differs from its source, say that on the page.
