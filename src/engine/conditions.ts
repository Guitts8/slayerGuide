import { FACTS, type FactName } from './facts';
import {
  gearRank,
  parseGear,
  type ChoiceField,
  type FlagField,
  type Gear,
  type NumberField,
  type Profile,
} from './profile';
import { nextPromotion, promotionIndex, type PromotionName } from './promotions';

/**
 * A rule's trigger, written as data so rules live in JSON and not in code.
 * Leaves read one profile field; `all`, `any` and `not` combine them.
 */
export type Condition =
  | { always: true }
  | { all: readonly Condition[] }
  | { any: readonly Condition[] }
  | { not: Condition }
  | { num: NumberField; gte?: number; lt?: number }
  | { flag: FlagField }
  | { fact: FactName }
  | { is: ChoiceField; in: readonly string[] }
  | { promo: 'current' | 'next'; gte?: PromotionName; in?: readonly PromotionName[] }
  | { gear: 'weapon' | 'accessory'; gte?: string; lt?: string };

/** One fact that made a condition true, kept so the app can show it. */
export type Reason =
  | { kind: 'num'; field: NumberField; op: 'gte' | 'lt'; expected: number; actual: number }
  | { kind: 'flag'; field: FlagField }
  | { kind: 'fact'; fact: FactName; params: Record<string, string | number> }
  | { kind: 'is'; field: ChoiceField; value: string }
  | { kind: 'promo'; which: 'current' | 'next'; value: PromotionName }
  | { kind: 'gear'; which: 'weapon' | 'accessory'; op: 'gte' | 'lt'; expected: Gear; actual: Gear };

export interface Evaluation {
  holds: boolean;
  reasons: Reason[];
}

const FALSE: Evaluation = { holds: false, reasons: [] };

function holds(reasons: Reason[]): Evaluation {
  return { holds: true, reasons };
}

function evaluateNum(c: { num: NumberField; gte?: number; lt?: number }, profile: Profile): Evaluation {
  const actual = profile[c.num];
  if (actual === null) return FALSE;
  const reasons: Reason[] = [];
  if (c.gte !== undefined) {
    if (actual < c.gte) return FALSE;
    reasons.push({ kind: 'num', field: c.num, op: 'gte', expected: c.gte, actual });
  }
  if (c.lt !== undefined) {
    if (actual >= c.lt) return FALSE;
    reasons.push({ kind: 'num', field: c.num, op: 'lt', expected: c.lt, actual });
  }
  return holds(reasons);
}

function evaluatePromo(
  c: { promo: 'current' | 'next'; gte?: PromotionName; in?: readonly PromotionName[] },
  profile: Profile,
): Evaluation {
  const name = c.promo === 'current' ? profile.promotion : nextPromotion(profile.promotion)?.name;
  if (name === undefined) return FALSE;
  if (c.gte !== undefined && promotionIndex(name) < promotionIndex(c.gte)) return FALSE;
  if (c.in !== undefined && !c.in.includes(name)) return FALSE;
  return holds([{ kind: 'promo', which: c.promo, value: name }]);
}

function evaluateGear(c: { gear: 'weapon' | 'accessory'; gte?: string; lt?: string }, profile: Profile): Evaluation {
  const actual = profile[c.gear];
  if (actual === null) return FALSE;
  const reasons: Reason[] = [];
  for (const op of ['gte', 'lt'] as const) {
    const bound = c[op];
    if (bound === undefined) continue;
    // Bounds are validated when the rules load, so parseGear cannot fail here.
    const expected = parseGear(bound) as Gear;
    const ok = op === 'gte' ? gearRank(actual) >= gearRank(expected) : gearRank(actual) < gearRank(expected);
    if (!ok) return FALSE;
    reasons.push({ kind: 'gear', which: c.gear, op, expected, actual });
  }
  return holds(reasons);
}

export function evaluate(condition: Condition, profile: Profile): Evaluation {
  if ('always' in condition) return holds([]);
  if ('all' in condition) {
    const reasons: Reason[] = [];
    for (const part of condition.all) {
      const result = evaluate(part, profile);
      if (!result.holds) return FALSE;
      reasons.push(...result.reasons);
    }
    return holds(reasons);
  }
  if ('any' in condition) {
    for (const part of condition.any) {
      const result = evaluate(part, profile);
      if (result.holds) return result;
    }
    return FALSE;
  }
  // A negated fact is never shown as a reason: "you are not X" explains little.
  if ('not' in condition) return evaluate(condition.not, profile).holds ? FALSE : holds([]);
  if ('num' in condition) return evaluateNum(condition, profile);
  if ('flag' in condition) {
    return profile[condition.flag] ? holds([{ kind: 'flag', field: condition.flag }]) : FALSE;
  }
  if ('fact' in condition) {
    const result = FACTS[condition.fact](profile);
    return result.holds ? holds([{ kind: 'fact', fact: condition.fact, params: result.params }]) : FALSE;
  }
  if ('is' in condition) {
    const value = profile[condition.is];
    if (value === null || !condition.in.includes(value)) return FALSE;
    return holds([{ kind: 'is', field: condition.is, value }]);
  }
  if ('promo' in condition) return evaluatePromo(condition, profile);
  return evaluateGear(condition, profile);
}
