import { validateRules, type Rule } from '../engine/rules';
import daily from './rules/daily.json';
import equipment from './rules/equipment.json';
import farming from './rules/farming.json';
import promotions from './rules/promotions.json';
import resources from './rules/resources.json';
import stats from './rules/stats.json';

/** Date the rules were last checked against their sources. */
export const RULES_CHECKED_ON = '2026-12-09';

// Validated at load: a broken rule file fails loudly instead of silently
// dropping advice. The tests run the same check on every push.
export const RULES: readonly Rule[] = validateRules([
  ...promotions,
  ...stats,
  ...equipment,
  ...resources,
  ...daily,
  ...farming,
]);
