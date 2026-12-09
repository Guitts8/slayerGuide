import { checkCheckpoint, isCheckpointId, type CheckpointId, type CheckpointReport } from './checkpoints';
import { evaluate, type Reason } from './conditions';
import type { Profile } from './profile';
import { nextPromotion } from './promotions';
import { PRIORITIES, type DetailName, type Priority, type Rule } from './rules';

/** Stage unlocks the wiki lists, in order, for the "what comes next" hint. */
export const UNLOCKS = [
  { stage: 80, key: 'soulWeapon' },
  { stage: 100, key: 'cyclicForest' },
  { stage: 120, key: 'classes' },
  { stage: 300, key: 'spirits' },
  { stage: 320, key: 'engraving' },
] as const;
export type UnlockKey = (typeof UNLOCKS)[number]['key'];

export const DICE_FOR_ETHER_MAX_ROLL = 40_000;

export type Detail =
  | { name: 'nextUnlock'; stage: number; key: UnlockKey }
  | { name: 'diceForEther'; have: number | null; need: number };

function buildDetail(name: DetailName, profile: Profile): Detail | null {
  switch (name) {
    case 'nextUnlock': {
      if (profile.stage === null) return null;
      const stage = profile.stage;
      const next = UNLOCKS.find((unlock) => unlock.stage > stage);
      return next ? { name, stage: next.stage, key: next.key } : null;
    }
    case 'diceForEther':
      return { name, have: profile.dice, need: DICE_FOR_ETHER_MAX_ROLL };
  }
}

function checkpointFor(rule: Rule, profile: Profile): CheckpointReport | null {
  if (rule.checkpoint === undefined) return null;
  let id: CheckpointId | null = null;
  if (rule.checkpoint === 'nextPromotion') {
    const next = nextPromotion(profile.promotion)?.name;
    if (isCheckpointId(next)) id = next;
  } else {
    id = rule.checkpoint;
  }
  return id === null ? null : checkCheckpoint(id, profile);
}

export interface Recommendation {
  rule: Rule;
  /** Profile facts that triggered the rule; empty for general advice. */
  reasons: Reason[];
  checkpoint: CheckpointReport | null;
  detail: Detail | null;
}

/**
 * Runs every rule against the profile and returns the ones that apply, most
 * urgent first.
 */
export function recommend(profile: Profile, rules: readonly Rule[]): Recommendation[] {
  const matches: Recommendation[] = [];
  for (const rule of rules) {
    const result = evaluate(rule.when, profile);
    if (!result.holds) continue;
    const detail = rule.detail ? buildDetail(rule.detail, profile) : null;
    // A hint about the next unlock is noise once there is nothing left to unlock.
    if (rule.detail === 'nextUnlock' && detail === null) continue;
    matches.push({
      rule,
      reasons: result.reasons,
      checkpoint: checkpointFor(rule, profile),
      detail,
    });
  }
  const rank = (priority: Priority) => PRIORITIES.indexOf(priority);
  const general = (match: Recommendation) => (match.reasons.length === 0 ? 1 : 0);
  // Within a priority, advice triggered by the player's own numbers comes before
  // general advice; Array.prototype.sort is stable, so file order breaks ties.
  return matches.sort((a, b) => rank(a.rule.priority) - rank(b.rule.priority) || general(a) - general(b));
}
