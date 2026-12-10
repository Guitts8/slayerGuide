import { checkCheckpoint, isCheckpointId, type CheckItem, type CheckpointId, type CheckpointReport } from './checkpoints';
import type { Profile } from './profile';
import { nextPromotion } from './promotions';
import type { Recommendation } from './recommend';

/**
 * Turns the matched rules and the next promotion's checklist into one ordered
 * list of things to do. The order follows the wiki's own diagnosis:
 *
 *   1. Blockers: an overdue promotion, a lost promotion fight, a stuck stage.
 *      Nothing else pays off while one of these is open.
 *   2. The next multiplier: each target the next promotion is missing,
 *      multipliers (weapon, class) before stat increments.
 *   3. The resource that limits this phase of the game, then the other tips
 *      triggered by the player's own numbers.
 *
 * Routine, reference and general tips stay out of the list: they do not
 * compete for "what do I do first".
 */
export type PlanStep =
  | { kind: 'rule'; match: Recommendation }
  | { kind: 'gap'; item: CheckItem; checkpoint: CheckpointId };

export interface Plan {
  steps: PlanStep[];
  checklist: CheckpointReport | null;
  /** The rule that sources the checklist (CHK-01..04), if one matched. */
  checklistRule: Recommendation | null;
  routine: Recommendation[];
  info: Recommendation[];
  /** Advice that applies to every account and did not earn a place in the list. */
  general: Recommendation[];
}

// "Chase multipliers, let increments fill the gaps": gear and class first.
const GAP_ORDER: readonly CheckItem['key'][] = [
  'weapon',
  'classGrade',
  'baseAtk',
  'deathStrikePct',
  'critDamageMaxed',
  'weaponEnhance',
  'bossSpiritLevel',
  'accessory',
];

const isPersonal = (match: Recommendation) => match.reasons.length > 0;

export function buildPlan(profile: Profile, matches: readonly Recommendation[]): Plan {
  const next = nextPromotion(profile.promotion);
  const checkpointId = next && isCheckpointId(next.name) ? next.name : null;
  const checklist = checkpointId ? checkCheckpoint(checkpointId, profile) : null;
  const checklistRule = matches.find((match) => match.rule.checkpoint === 'nextPromotion') ?? null;
  const tips = matches.filter((match) => match.rule.checkpoint !== 'nextPromotion');

  const blockers = tips.filter((match) => match.rule.priority === 'now' && isPersonal(match));
  const gaps: PlanStep[] =
    checklist && checkpointId
      ? GAP_ORDER.flatMap((key) => checklist.items.filter((item) => item.key === key && item.status === 'missing')).map(
          (item) => ({ kind: 'gap', item, checkpoint: checkpointId }),
        )
      : [];
  const personalNext = tips.filter((match) => match.rule.priority === 'next' && isPersonal(match));
  // The phase bottleneck (BOT-01..03) frames every other tip, so it leads.
  const bottleneck = personalNext.filter((match) => match.rule.id.startsWith('BOT-'));
  const otherNext = personalNext.filter((match) => !match.rule.id.startsWith('BOT-'));

  return {
    steps: [
      ...blockers.map((match): PlanStep => ({ kind: 'rule', match })),
      ...gaps,
      ...bottleneck.map((match): PlanStep => ({ kind: 'rule', match })),
      ...otherNext.map((match): PlanStep => ({ kind: 'rule', match })),
    ],
    checklist,
    checklistRule,
    routine: tips.filter((match) => match.rule.priority === 'routine'),
    info: tips.filter((match) => match.rule.priority === 'info'),
    general: tips.filter((match) => !isPersonal(match) && (match.rule.priority === 'now' || match.rule.priority === 'next')),
  };
}
