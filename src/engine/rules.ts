import { isCheckpointId, type CheckpointId } from './checkpoints';
import type { Condition } from './conditions';
import { isFactName } from './facts';
import { CHOICE_FIELDS, FLAG_FIELDS, NUMBER_FIELDS, parseGear } from './profile';
import { isPromotionName } from './promotions';

export const LANGS = ['en', 'pt'] as const;
export type Lang = (typeof LANGS)[number];

export const PRIORITIES = ['now', 'next', 'routine', 'info'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const AREAS = ['promotions', 'stats', 'equipment', 'resources', 'daily', 'farming'] as const;
export type Area = (typeof AREAS)[number];

/**
 * How much to trust a rule. `wiki`: stated by slayerlegend.wiki. `external`:
 * a third-party build guide. `inference`: the author's reading of the wiki.
 * `unverified`: the wiki hints at it but gives no numbers. `community`: what
 * players report on the subreddit, one or a few accounts' experience.
 */
export const CONFIDENCES = ['wiki', 'external', 'community', 'inference', 'unverified'] as const;
export type Confidence = (typeof CONFIDENCES)[number];

export const DETAILS = ['nextUnlock', 'diceForEther'] as const;
export type DetailName = (typeof DETAILS)[number];

export interface RuleText {
  when: string;
  do: string;
  why: string;
}

export interface Source {
  label: string;
  url: string;
}

export interface Rule {
  id: string;
  area: Area;
  priority: Priority;
  confidence: Confidence;
  when: Condition;
  /** A fixed checkpoint, or the one of the player's next promotion. */
  checkpoint?: CheckpointId | 'nextPromotion';
  detail?: DetailName;
  text: Record<Lang, RuleText>;
  sources: Source[];
}

type Json = Record<string, unknown>;

export function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function oneOf(options: readonly string[], value: unknown): boolean {
  return typeof value === 'string' && options.includes(value);
}

const CONDITION_KEYS = ['always', 'all', 'any', 'not', 'num', 'flag', 'fact', 'is', 'promo', 'gear'] as const;

export function checkCondition(value: unknown, path: string, errors: string[]): void {
  if (!isObject(value)) {
    errors.push(`${path}: a condition must be an object`);
    return;
  }
  const kind = CONDITION_KEYS.find((key) => key in value);
  if (kind === undefined) {
    errors.push(`${path}: unknown condition ${JSON.stringify(value)}`);
    return;
  }
  const allowed: Record<(typeof CONDITION_KEYS)[number], string[]> = {
    always: ['always'],
    all: ['all'],
    any: ['any'],
    not: ['not'],
    num: ['num', 'gte', 'lt'],
    flag: ['flag'],
    fact: ['fact'],
    is: ['is', 'in'],
    promo: ['promo', 'gte', 'in'],
    gear: ['gear', 'gte', 'lt'],
  };
  for (const key of Object.keys(value)) {
    if (!allowed[kind].includes(key)) errors.push(`${path}: "${key}" does not belong in a "${kind}" condition`);
  }

  switch (kind) {
    case 'always':
      if (value.always !== true) errors.push(`${path}.always: must be true`);
      return;
    case 'all':
    case 'any': {
      const parts = value[kind];
      if (!Array.isArray(parts) || parts.length === 0) {
        errors.push(`${path}.${kind}: must be a non-empty list`);
        return;
      }
      parts.forEach((part, i) => checkCondition(part, `${path}.${kind}[${i}]`, errors));
      return;
    }
    case 'not':
      checkCondition(value.not, `${path}.not`, errors);
      return;
    case 'num': {
      if (!oneOf(NUMBER_FIELDS, value.num)) errors.push(`${path}.num: unknown number field ${String(value.num)}`);
      const bounds = ['gte', 'lt'].filter((key) => key in value);
      if (bounds.length === 0) errors.push(`${path}: a "num" condition needs gte or lt`);
      for (const key of bounds) {
        if (typeof value[key] !== 'number') errors.push(`${path}.${key}: must be a number`);
      }
      return;
    }
    case 'flag':
      if (!oneOf(FLAG_FIELDS, value.flag)) errors.push(`${path}.flag: unknown flag ${String(value.flag)}`);
      return;
    case 'fact':
      if (!isFactName(value.fact)) errors.push(`${path}.fact: unknown fact ${String(value.fact)}`);
      return;
    case 'is': {
      const field = value.is;
      if (typeof field !== 'string' || !Object.hasOwn(CHOICE_FIELDS, field)) {
        errors.push(`${path}.is: unknown choice field ${String(field)}`);
        return;
      }
      const options: readonly string[] = CHOICE_FIELDS[field as keyof typeof CHOICE_FIELDS];
      if (!Array.isArray(value.in) || value.in.length === 0) {
        errors.push(`${path}.in: must be a non-empty list`);
        return;
      }
      for (const option of value.in) {
        if (!oneOf(options, option)) errors.push(`${path}.in: "${String(option)}" is not an option of ${field}`);
      }
      return;
    }
    case 'promo': {
      if (value.promo !== 'current' && value.promo !== 'next') errors.push(`${path}.promo: must be current or next`);
      if (!('gte' in value) && !('in' in value)) errors.push(`${path}: a "promo" condition needs gte or in`);
      if ('gte' in value && !isPromotionName(value.gte)) errors.push(`${path}.gte: unknown promotion ${String(value.gte)}`);
      if ('in' in value) {
        if (!Array.isArray(value.in) || value.in.length === 0) errors.push(`${path}.in: must be a non-empty list`);
        else for (const name of value.in) if (!isPromotionName(name)) errors.push(`${path}.in: unknown promotion ${String(name)}`);
      }
      return;
    }
    case 'gear': {
      if (value.gear !== 'weapon' && value.gear !== 'accessory') errors.push(`${path}.gear: must be weapon or accessory`);
      const bounds = ['gte', 'lt'].filter((key) => key in value);
      if (bounds.length === 0) errors.push(`${path}: a "gear" condition needs gte or lt`);
      for (const key of bounds) {
        if (typeof value[key] !== 'string' || parseGear(value[key]) === null) {
          errors.push(`${path}.${key}: expected gear like "Mythic G1", got ${JSON.stringify(value[key])}`);
        }
      }
      return;
    }
  }
}

export function checkSources(value: unknown, path: string, errors: string[]): void {
  if (!Array.isArray(value) || value.length === 0) {
    errors.push(`${path}: needs at least one source`);
    return;
  }
  value.forEach((source: unknown, i) => {
    if (!isObject(source) || typeof source.label !== 'string' || source.label === '') {
      errors.push(`${path}[${i}]: needs a label`);
    } else if (typeof source.url !== 'string' || !source.url.startsWith('https://')) {
      errors.push(`${path}[${i}]: url must start with https://`);
    }
  });
}

function checkText(value: unknown, path: string, errors: string[]): void {
  if (!isObject(value)) {
    errors.push(`${path}: missing`);
    return;
  }
  for (const key of ['when', 'do', 'why']) {
    const text = value[key];
    if (typeof text !== 'string' || text.trim() === '') errors.push(`${path}.${key}: must be non-empty text`);
  }
}

/**
 * Checks every rule and collects all problems before failing, so a content
 * edit shows the whole list of mistakes at once instead of one per run.
 */
export function validateRules(raw: unknown): Rule[] {
  const errors: string[] = [];
  if (!Array.isArray(raw)) throw new Error('rules: expected a list');
  const seen = new Set<string>();

  raw.forEach((rule: unknown, index) => {
    if (!isObject(rule)) {
      errors.push(`rules[${index}]: must be an object`);
      return;
    }
    const id = typeof rule.id === 'string' ? rule.id : `rules[${index}]`;
    if (!/^[A-Z]{3}-\d{2}$/.test(String(rule.id))) errors.push(`${id}: id must look like ABC-01`);
    if (seen.has(id)) errors.push(`${id}: duplicate id`);
    seen.add(id);
    if (!oneOf(AREAS, rule.area)) errors.push(`${id}.area: unknown area ${String(rule.area)}`);
    if (!oneOf(PRIORITIES, rule.priority)) errors.push(`${id}.priority: unknown priority ${String(rule.priority)}`);
    if (!oneOf(CONFIDENCES, rule.confidence)) errors.push(`${id}.confidence: unknown confidence ${String(rule.confidence)}`);
    checkCondition(rule.when, `${id}.when`, errors);
    if ('checkpoint' in rule && rule.checkpoint !== 'nextPromotion' && !isCheckpointId(rule.checkpoint)) errors.push(`${id}.checkpoint: unknown checkpoint`);
    if ('detail' in rule && !oneOf(DETAILS, rule.detail)) errors.push(`${id}.detail: unknown detail`);
    if (!isObject(rule.text)) errors.push(`${id}.text: missing`);
    else for (const lang of LANGS) checkText(rule.text[lang], `${id}.text.${lang}`, errors);
    checkSources(rule.sources, `${id}.sources`, errors);
  });

  if (errors.length > 0) throw new Error(`Invalid rules:\n${errors.join('\n')}`);
  return raw as Rule[];
}
