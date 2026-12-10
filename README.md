# Slayer Legend Guide

[![CI](https://github.com/Guitts8/slayerGuide/actions/workflows/ci.yml/badge.svg)](https://github.com/Guitts8/slayerGuide/actions/workflows/ci.yml)

A fan-made upgrade advisor for the mobile idle RPG *Slayer Legend*. You enter where your account stands (level, stage, promotion, gear, a few stats) and it answers three questions: **what to upgrade now**, **why it applies to you**, and **where the advice comes from**.

**Live app:** https://guitts8.github.io/slayerGuide/ (installable on a phone, works offline)

![The plan for a player on Adamant: a numbered list of what to do first, each step followed by why](docs/screenshot.png)

The game publishes no damage formulas, so this is not a calculator. It is a **rule engine**: 70 pieces of advice gathered from the community wiki and a few community guides, each with a machine-readable trigger, a priority, a confidence level and a source link. A long-time player reviews the rules in a shared spreadsheet, and his feedback shaped the layout: the answer comes first, and a target is useless without the ways to reach it.

## What it does

The answer comes first: **section 1 is one numbered list of what to do, most urgent first**, and each step says why right after it. The order follows the wiki's own diagnosis:

1. **Blockers.** An overdue promotion, a lost promotion fight (with a different fix for running out of time, dying, losing narrowly or barely denting the boss), a stage wall. Nothing else pays off while one of these is open.
2. **The next multiplier.** Every target the next promotion is missing, multipliers (weapon, class) before stat increments, each with ordered ways to get there. Missing 57 quintillion base ATK, for example, lists gold into ATK, the gold plan, multipliers before levels, Extra ATK rerolls, Over Points, companion options and engravings.
3. **The resource that limits your phase of the game** (gold before Ether, cubes and attribute stones until about stage 1,300, gated currencies after), then the other tips your numbers trigger.

The rest is reference, in numbered sections a player can cite ("see 3.2"): the next promotion's checklist, the gold plan (ten income layers marked open or locked for your account), the daily and weekend routine, things good to know, tips for every account (folded) and the sources.

Each step explains itself ("Ether usually comes around level 1,000; you are level 1,050"), shows how much to trust it (*Wiki*, *External guide*, *Community*, *Inference* or *Unverified*) and links to its source.

## Engineering decisions

| Decision | Why |
| --- | --- |
| Rules are JSON data, not code | Adding or fixing advice means editing a JSON file, not touching the engine. The same file was reviewed as a spreadsheet by a player first. |
| Conditions are a small expression language (`all`, `any`, `not`, `num`, `flag`, `is`, `promo`, `gear`, `fact`) | Serialisable, testable, and every leaf can report *which* value made it true, which is what powers the "why this shows up for you" list. |
| Derived facts (`promotionOverdue`, `classBelowCheckpoint`, ...) live in code | Some triggers need a computation, such as comparing your level with the next promotion's usual level. Facts return their numbers so the explanation can quote them. |
| Rules are validated when they load, collecting every error | A typo in a rule file fails the build with the full list of problems instead of silently dropping advice. |
| A reachability test | Eight sample players at different points of the game must, together, trigger every rule, so no rule can have a condition that never fires. |
| The engine is pure TypeScript with no React imports | Recommendations and their order are plain functions, `recommend(profile, rules)` and `buildPlan(profile, matches)`, tested without a browser. |
| Profile loading validates each field on its own | Data in local storage can come from an older version or be edited by hand; one bad field resets only that field. |
| No runtime dependencies besides React and two font packages | Smaller bundle, less to audit. The service worker and manifest are written by hand. |
| Gaps map to steps in data (`paths.json`), and gold income is data too (`gold.json`) | The same reasoning as the rules: content changes without code changes, validated on load, with steps hidden when they do not apply yet (Over Points before level 400, say). |
| Saved profiles migrate between versions | Version 1 had a single "stuck" choice; version 2 lets a player be stuck on a stage and a promotion at once. Old saved profiles are converted on load instead of discarded. |
| Strict Content Security Policy on the built page | `default-src 'self'`, no inline scripts, no third-party requests. Fonts are self-hosted for the same reason. |
| Same visual identity as my security tools | Numbered sections, hairlines, square corners and monospace for data, so the portfolio reads as one body of work. The accent is the portfolio's software blue. |
| Offline support with a generated service worker | A small Vite plugin writes the list of built files into `sw.js` with a per-build cache name, so each deploy replaces the old cache. |

## Run it locally

Requires Node.js 22 or newer.

```bash
npm install
npm run dev        # development server
npm test           # unit tests (Vitest)
npm run typecheck  # TypeScript, strict mode
npm run build      # production build in dist/
```

## Project structure

```
src/
  engine/        rule engine: profile, conditions, facts, checkpoints, recommend
  data/rules/    the 60 rules as JSON, one file per area
  data/paths.json  steps to close each checklist gap
  data/gold.json   the gold income layers
  i18n/          English and Portuguese text, and how reasons are worded
  ui/            React components and styles
sw/sw.js         service worker template filled in at build time
tests/           unit tests for the engine, the data and the explanations
```

### Adding a rule

Add an object to the file of its area in `src/data/rules/`:

```json
{
  "id": "SOU-01",
  "area": "equipment",
  "priority": "next",
  "confidence": "wiki",
  "when": { "all": [{ "num": "stage", "gte": 80 }, { "is": "soulWeapons", "in": ["none"] }] },
  "text": {
    "en": { "when": "...", "do": "...", "why": "..." },
    "pt": { "when": "...", "do": "...", "why": "..." }
  },
  "sources": [{ "label": "Soul Weapons", "url": "https://slayerlegend.wiki/equipment/soul-weapons" }]
}
```

Then run `npm test`: the validator checks the fields, the condition and the source, and the data test checks that the new rule can fire.

## Sources and credits

- [slayerlegend.wiki](https://slayerlegend.wiki/), the community wiki, for most rules. Advice is paraphrased in my own words and every card links to the page it comes from.
- [Clashiverse's Slayer Legend build guide](https://clashiverse.com/slayer-legend-guide-best-skills-builds/) for the promotion checkpoints. These rules are labelled *External guide* in the app.
- Threads on [r/SlayerLegend](https://www.reddit.com/r/SlayerLegend/) about getting the Orr and what to do after it, for the summon pity numbers and the order players follow. These tips are labelled *Community*.
- [NamuWiki](https://en.namu.wiki/w/%EC%8A%AC%EB%A0%88%EC%9D%B4%EC%96%B4%20%ED%82%A4%EC%9A%B0%EA%B8%B0) and [mTurboGamer](https://mturbogamer.com/2023/03/slayer-legend-how-to-get-sword-of-light-orr/) for how the Orr is obtained, summon pity levels, promotion costumes and daily quests, none of which the community wiki documents. NamuWiki content is under CC BY-NC-SA 2.0 KR; the app paraphrases it and links back.
- Fonts: [Space Grotesk](https://github.com/floriankarsten/space-grotesk) and [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), both under the SIL Open Font License 1.1, self-hosted through Fontsource.
- The app icon is an original drawing made for this project.

## Disclaimer

Fan-made tool. Not affiliated with or endorsed by the developer or publisher of *Slayer Legend*. It uses no game assets: no art, icons, fonts or text from the game. The rules were last checked on 9 December 2026, and the game changes over time.
