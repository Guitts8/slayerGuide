import type { CheckItem } from './checkpoints';
import { evaluate, type Condition } from './conditions';
import type { Profile } from './profile';
import { checkCondition, checkSources, isObject, LANGS, type Lang, type Source } from './rules';

/**
 * Turns a gap in a checklist into steps. "You need 60 quintillion base ATK"
 * is only useful next to the ways to get there; those ways live in
 * data/paths.json, keyed by checklist item.
 */
export interface PathStep {
  id: string;
  /** Hidden when the condition does not hold (a step for level 400+ players). */
  when?: Condition;
  /** Points to the gold plan section. */
  gold?: true;
  text: Record<Lang, string>;
  refs?: string[];
  sources: Source[];
}

export const PATH_KEYS = [
  'baseAtk',
  'deathStrikePct',
  'weapon',
  'orr',
  'weaponEnhance',
  'classGrade',
  'bossSpiritLevel',
  'accessory',
  'critDamageMaxed',
] as const;
export type PathKey = (typeof PATH_KEYS)[number];
export type Paths = Record<PathKey, PathStep[]>;

/** One layer of gold income. Layers multiply each other, so each one counts. */
export interface GoldLayer {
  id: string;
  unlock: Condition;
  unlockHint?: Record<Lang, string>;
  text: Record<Lang, { title: string; do: string }>;
  refs?: string[];
  sources: Source[];
}

/** The Orr is an Immortal weapon whose route the wiki does not document. */
function pathKeyFor(item: CheckItem): PathKey {
  if (item.key === 'weapon' && item.target.rarity === 'Immortal') return 'orr';
  return item.key;
}

export function stepsFor(item: CheckItem, profile: Profile, paths: Paths): PathStep[] {
  return paths[pathKeyFor(item)].filter((step) => step.when === undefined || evaluate(step.when, profile).holds);
}

export interface GoldLayerStatus {
  layer: GoldLayer;
  unlocked: boolean;
}

export function goldPlan(profile: Profile, layers: readonly GoldLayer[]): GoldLayerStatus[] {
  return layers.map((layer) => ({ layer, unlocked: evaluate(layer.unlock, profile).holds }));
}

function checkLocalized(value: unknown, path: string, errors: string[], fields?: readonly string[]): void {
  if (!isObject(value)) {
    errors.push(`${path}: missing`);
    return;
  }
  for (const lang of LANGS) {
    const text = value[lang];
    if (fields === undefined) {
      if (typeof text !== 'string' || text.trim() === '') errors.push(`${path}.${lang}: must be non-empty text`);
      continue;
    }
    if (!isObject(text)) {
      errors.push(`${path}.${lang}: missing`);
      continue;
    }
    for (const field of fields) {
      const part = text[field];
      if (typeof part !== 'string' || part.trim() === '') errors.push(`${path}.${lang}.${field}: must be non-empty text`);
    }
  }
}

function checkRefs(value: unknown, path: string, ruleIds: ReadonlySet<string>, errors: string[]): void {
  if (value === undefined) return;
  if (!Array.isArray(value)) {
    errors.push(`${path}: must be a list of rule ids`);
    return;
  }
  for (const ref of value) {
    if (typeof ref !== 'string' || !ruleIds.has(ref)) errors.push(`${path}: unknown rule ${String(ref)}`);
  }
}

/** Same approach as validateRules: check everything, then report every problem. */
export function validatePaths(raw: unknown, ruleIds: ReadonlySet<string>): Paths {
  const errors: string[] = [];
  if (!isObject(raw)) throw new Error('paths: expected an object');
  for (const key of Object.keys(raw)) {
    if (!(PATH_KEYS as readonly string[]).includes(key)) errors.push(`paths.${key}: not a checklist item`);
  }
  const seen = new Set<string>();
  for (const key of PATH_KEYS) {
    const steps = raw[key];
    if (!Array.isArray(steps) || steps.length === 0) {
      errors.push(`paths.${key}: needs at least one step`);
      continue;
    }
    steps.forEach((step: unknown, i) => {
      const at = `paths.${key}[${i}]`;
      if (!isObject(step)) {
        errors.push(`${at}: must be an object`);
        return;
      }
      if (typeof step.id !== 'string' || !/^[A-Z]{3}-\d+$/.test(step.id)) errors.push(`${at}.id: must look like ATK-1`);
      else if (seen.has(step.id)) errors.push(`${at}.id: duplicate ${step.id}`);
      else seen.add(step.id);
      if (step.when !== undefined) checkCondition(step.when, `${at}.when`, errors);
      if (step.gold !== undefined && step.gold !== true) errors.push(`${at}.gold: must be true when present`);
      checkLocalized(step.text, `${at}.text`, errors);
      checkRefs(step.refs, `${at}.refs`, ruleIds, errors);
      checkSources(step.sources, `${at}.sources`, errors);
    });
  }
  if (errors.length > 0) throw new Error(`Invalid paths:\n${errors.join('\n')}`);
  return raw as unknown as Paths;
}

export function validateGold(raw: unknown, ruleIds: ReadonlySet<string>): GoldLayer[] {
  const errors: string[] = [];
  if (!Array.isArray(raw) || raw.length === 0) throw new Error('gold: expected a non-empty list');
  const seen = new Set<string>();
  raw.forEach((layer: unknown, i) => {
    const at = `gold[${i}]`;
    if (!isObject(layer)) {
      errors.push(`${at}: must be an object`);
      return;
    }
    if (typeof layer.id !== 'string' || !/^GLD-\d{2}$/.test(layer.id)) errors.push(`${at}.id: must look like GLD-01`);
    else if (seen.has(layer.id)) errors.push(`${at}.id: duplicate ${layer.id}`);
    else seen.add(layer.id);
    checkCondition(layer.unlock, `${at}.unlock`, errors);
    const alwaysOpen = isObject(layer.unlock) && layer.unlock.always === true;
    // A layer that can be locked must say how to unlock it.
    if (!alwaysOpen) checkLocalized(layer.unlockHint, `${at}.unlockHint`, errors);
    checkLocalized(layer.text, `${at}.text`, errors, ['title', 'do']);
    checkRefs(layer.refs, `${at}.refs`, ruleIds, errors);
    checkSources(layer.sources, `${at}.sources`, errors);
  });
  if (errors.length > 0) throw new Error(`Invalid gold plan:\n${errors.join('\n')}`);
  return raw as GoldLayer[];
}
