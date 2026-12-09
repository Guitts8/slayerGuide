import { CHECKPOINTS, isCheckpointId } from './checkpoints';
import { gearRank, type Profile } from './profile';
import { nextPromotion } from './promotions';

/**
 * Facts the player never types in but the rules need, worked out from the
 * profile. Each returns the numbers that made it true, so the app can say why
 * a rule fired ("Iron usually comes around level 90; you are level 120").
 */
export type FactResult = { holds: false } | { holds: true; params: Record<string, string | number> };

const NO: FactResult = { holds: false };

function promotionOverdue(profile: Profile): FactResult {
  const next = nextPromotion(profile.promotion);
  if (!next?.typical) return NO;
  if ('level' in next.typical) {
    if (profile.level !== null && profile.level >= next.typical.level) {
      return { holds: true, params: { next: next.name, at: next.typical.level, level: profile.level, by: 'level' } };
    }
    return NO;
  }
  const [, bandEnd] = next.typical.stages;
  if (profile.stage !== null && profile.stage > bandEnd) {
    return { holds: true, params: { next: next.name, at: bandEnd, stage: profile.stage, by: 'stage' } };
  }
  return NO;
}

function classBelowCheckpoint(profile: Profile): FactResult {
  const next = nextPromotion(profile.promotion);
  if (!next || !isCheckpointId(next.name)) return NO;
  const spec = CHECKPOINTS[next.name];
  if (profile.classGrade === null || profile.classGrade >= spec.classGrade) return NO;
  return { holds: true, params: { next: next.name, need: spec.classGrade, have: profile.classGrade } };
}

const SPIKE_LOOKAHEAD = 3;

function nearStageSpike(profile: Profile): FactResult {
  if (profile.stage === null) return NO;
  const spike = Math.floor(profile.stage / 10) * 10 + 10;
  if (spike - profile.stage > SPIKE_LOOKAHEAD) return NO;
  return { holds: true, params: { spike, big: spike % 20 === 0 ? 'yes' : 'no' } };
}

function hasOrr(profile: Profile): FactResult {
  return profile.weapon?.rarity === 'Immortal' ? { holds: true, params: {} } : NO;
}

function hasClass(profile: Profile): FactResult {
  return profile.classGrade !== null && profile.classGrade > 0 ? { holds: true, params: { grade: profile.classGrade } } : NO;
}

function noClass(profile: Profile): FactResult {
  return profile.classGrade === 0 ? { holds: true, params: {} } : NO;
}

const MYTHIC_G1 = gearRank({ rarity: 'Mythic', grade: 1 });

function weaponBelowMythicG1(profile: Profile): FactResult {
  if (profile.weapon === null || gearRank(profile.weapon) >= MYTHIC_G1) return NO;
  return { holds: true, params: {} };
}

export const FACTS = {
  promotionOverdue,
  classBelowCheckpoint,
  nearStageSpike,
  hasOrr,
  hasClass,
  noClass,
  weaponBelowMythicG1,
} as const satisfies Record<string, (profile: Profile) => FactResult>;

export type FactName = keyof typeof FACTS;

export function isFactName(value: unknown): value is FactName {
  return typeof value === 'string' && Object.hasOwn(FACTS, value);
}
