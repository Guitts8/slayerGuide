# Slayer Legend Guide

[![CI](https://github.com/Guitts8/slayerGuide/actions/workflows/ci.yml/badge.svg)](https://github.com/Guitts8/slayerGuide/actions/workflows/ci.yml)

A fan-made upgrade advisor for the mobile idle RPG *Slayer Legend*. You enter where your account stands (level, stage, promotion, gear, a few stats) and it answers three questions: **what to upgrade now**, **why it applies to you**, and **where the advice comes from**.

**Live app:** https://guitts8.github.io/slayerGuide/ (installable on a phone, works offline)

![The guide for a player stuck on the Arcanite promotion: a checklist shows 2 of 6 targets met](docs/screenshot.png)

The game publishes no damage formulas, so this is not a calculator. It is a **rule engine**: 60 pieces of advice gathered from the community wiki and one build guide, each with a machine-readable trigger, a priority, a confidence level and a source link. A long-time player reviewed every rule before it went in.

## What it does

- **Prioritised advice.** Every rule that applies to your account lands in one of four groups: *Do now*, *Next*, *Routine*, *Good to know*. Within a group, advice triggered by your own numbers comes before general advice.
- **Explains itself.** Each card lists the facts from your profile that triggered it, for example "Gold usually comes around level 300; you are level 320." Advice that applies to every account says so.
- **Promotion checklists.** Before the Mithril, Orichalcum, Arcanite, Adamant and Ether fights, a checklist compares your weapon, class grade, base ATK, Death Strike and boss spirits with what the guide expects, item by item: met, missing or not filled in.
- **Honest about its sources.** Every card shows where it comes from (*Wiki*, *External guide*, *Inference* or *Unverified*) and links to the page it paraphrases.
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
| No runtime dependencies besides React | Smaller bundle, less to audit. The service worker and manifest are written by hand. |
| Strict Content Security Policy on the built page | `default-src 'self'`, no inline scripts, no third-party requests. |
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
- The app icon is an original drawing made for this project.

## Disclaimer

Fan-made tool. Not affiliated with or endorsed by the developer or publisher of *Slayer Legend*. It uses no game assets: no art, icons, fonts or text from the game. The rules were last checked on 9 December 2026, and the game changes over time.
