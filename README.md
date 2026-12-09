# Slayer Legend Guide

[![CI](https://github.com/Guitts8/slayerGuide/actions/workflows/ci.yml/badge.svg)](https://github.com/Guitts8/slayerGuide/actions/workflows/ci.yml)

A fan-made upgrade advisor for the mobile idle RPG *Slayer Legend*. You enter where your account stands (level, stage, promotion, gear, a few stats) and it answers three questions: **what to upgrade now**, **why it applies to you**, and **where the advice comes from**.

**Live app:** https://guitts8.github.io/slayerGuide/ (installable on a phone, works offline)

![The plan for a player on Adamant: the Ether checklist shows 1 of 5 targets met, followed by the steps to get the Orr](docs/screenshot.png)

The game publishes no damage formulas, so this is not a calculator. It is a **rule engine**: 60 pieces of advice gathered from the community wiki and two guides, each with a machine-readable trigger, a priority, a confidence level and a source link. A long-time player reviewed every rule before it went in, and his feedback shaped the plan layout: a target is useless without the ways to reach it.

## What it does

The plan reads like a document, in numbered sections a player can cite ("see 3.2"):

1. **Next goal.** The next promotion, how much it multiplies ATK and HP, and, before the Mithril to Ether fights, a checklist of what a build guide expects: weapon, class grade, base ATK, Death Strike, boss spirits. Every target you miss comes with **how to get there**: ordered steps, each with its source. Missing 57 quintillion base ATK, for example, lists gold into ATK, the gold plan, multipliers before levels, Extra ATK rerolls, Over Points, companion options and engravings.
2. **Now.** What to do first, triggered by your own numbers.
3. **Gold plan.** Every ATK level is bought with gold, so the ten layers of gold income (pushing deeper, where to farm, LUK, Miho's Gold Rush, Todd, ads and Hot Time, Extra Gold engravings, Skill Mastery nodes, the Lucky Pendent, Extra Monster Gold rolls) are listed in order, marked open or locked for your account, with what unlocks them.
4. to 6. **Next, Routine, Good to know.** Personal tips first; general tips for every account are folded away.
7. **Sources.** Every page the content paraphrases.

Each tip explains itself ("Ether usually comes around level 1,000; you are level 1,050"), shows how much to trust it (*Wiki*, *External guide*, *Inference* or *Unverified*) and links to its source.
- **English and Portuguese,** switchable at any time, with numbers like "150 quadrillion" / "150 quatrilhões" written the way each language says them.
- **Private.** The profile is saved in your browser's local storage and never leaves the device. There is no backend and no analytics.

## Engineering decisions

| Decision | Why |
| --- | --- |
| Rules are JSON data, not code | Adding or fixing advice means editing a JSON file, not touching the engine. The same file was reviewed as a spreadsheet by a player first. |
| Conditions are a small expression language (`all`, `any`, `not`, `num`, `flag`, `is`, `promo`, `gear`, `fact`) | Serialisable, testable, and every leaf can report *which* value made it true, which is what powers the "why this shows up for you" list. |
| Derived facts (`promotionOverdue`, `classBelowCheckpoint`, ...) live in code | Some triggers need a computation, such as comparing your level with the next promotion's usual level. Facts return their numbers so the explanation can quote them. |
| Rules are validated when they load, collecting every error | A typo in a rule file fails the build with the full list of problems instead of silently dropping advice. |
| A reachability test | Six sample players at different points of the game must, together, trigger every one of the 60 rules, so no rule can have a condition that never fires. |
| The engine is pure TypeScript with no React imports | Recommendations are a plain function `recommend(profile, rules)`, tested without a browser. |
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
- [NamuWiki](https://en.namu.wiki/w/%EC%8A%AC%EB%A0%88%EC%9D%B4%EC%96%B4%20%ED%82%A4%EC%9A%B0%EA%B8%B0) and [mTurboGamer](https://mturbogamer.com/2023/03/slayer-legend-how-to-get-sword-of-light-orr/) for how the Orr is obtained, which the community wiki does not document.
- Fonts: [Space Grotesk](https://github.com/floriankarsten/space-grotesk) and [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), both under the SIL Open Font License 1.1, self-hosted through Fontsource.
- The app icon is an original drawing made for this project.

## Disclaimer

Fan-made tool. Not affiliated with or endorsed by the developer or publisher of *Slayer Legend*. It uses no game assets: no art, icons, fonts or text from the game. The rules were last checked on 9 December 2026, and the game changes over time.
