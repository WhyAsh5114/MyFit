# Skills

Project skills for Claude Code. `.agents/skills` links here, so other agents read the same set.

| Skill                           | Invoked by | Use it to                                                                   |
| ------------------------------- | ---------- | --------------------------------------------------------------------------- |
| `grill-me`                      | you        | stress-test a plan or design before any code is written                     |
| `improve-codebase-architecture` | you        | find shallow modules worth deepening, as an HTML report, then grill one     |
| `grilling`                      | model      | the interview loop behind `grill-me` and the architecture review            |
| `codebase-design`               | model      | the deep-module vocabulary (module, interface, seam, depth) for design work |
| `domain-modeling`               | model      | sharpen terms in `GLOSSARY.md` and record ADRs in `docs/adr/`               |
| `writing-for-agents`            | model      | write or edit a skill, `CLAUDE.md`, or any doc an agent reads               |
| `review-animations`             | you        | review motion against `DESIGN.md` → Motion; ends in Block or Approve        |
| `find-animation-opportunities`  | you        | find the few places that should animate, with exact values; changes nothing |
| `break-ui`                      | model      | stress-test a screen with worst-case data and report what breaks            |
| `mobile-native`                 | model      | fix what makes the app feel like a website on a phone                       |

## Vendored skills

They are copies, not a plugin, so the set stays small and we can edit them.

- `grill-me`, `improve-codebase-architecture`, `grilling`, `codebase-design`, `domain-modeling` and `writing-for-agents` come from [mattpocock/skills](https://github.com/mattpocock/skills) at commit `5863806` (MIT, see `LICENSE-mattpocock-skills`). To update one, copy the newer files over it and review the diff.
- `review-animations`, `find-animation-opportunities`, `break-ui` and `mobile-native` are adapted from [emilkowalski/skills](https://github.com/emilkowalski/skills) at commit `64eb3de` (MIT, see `LICENSE-emilkowalski-skills`). They were rewritten for MyFit: Svelte and Tailwind instead of React and Motion, `DESIGN.md` as the authority, and MyFit's data in the `break-ui` catalog. To update one, read the upstream diff and port the changes by hand.

Add a skill only for a task that recurs. Rules that every task needs belong in `CLAUDE.md`, rules for one area of the code in `.claude/rules/`; facts belong in `docs/`, and a skill links to them instead of copying them.
