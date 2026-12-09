import { validateGold, validatePaths, type GoldLayer, type Paths } from '../engine/guidance';
import { validateRules, type Rule } from '../engine/rules';
import gold from './gold.json';
import paths from './paths.json';
import daily from './rules/daily.json';
import equipment from './rules/equipment.json';
import farming from './rules/farming.json';
import promotions from './rules/promotions.json';
import resources from './rules/resources.json';
import stats from './rules/stats.json';

/** Date the content was last checked against its sources. */
export const RULES_CHECKED_ON = '2026-12-09';

// Validated at load: a broken content file fails loudly instead of silently
// dropping advice. The tests run the same checks on every push.
export const RULES: readonly Rule[] = validateRules([
  ...promotions,
  ...stats,
  ...equipment,
  ...resources,
  ...daily,
  ...farming,
]);

const ruleIds = new Set(RULES.map((rule) => rule.id));

export const PATHS: Paths = validatePaths(paths, ruleIds);
export const GOLD_LAYERS: readonly GoldLayer[] = validateGold(gold, ruleIds);
