import { isPromotionName, type PromotionName } from './promotions';

export const RARITIES = ['Common', 'Great', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Immortal'] as const;
export type Rarity = (typeof RARITIES)[number];

/** Grades run G4 (lowest) to G1 (highest) inside each rarity. */
export const GRADES = [4, 3, 2, 1] as const;
export type Grade = (typeof GRADES)[number];

export interface Gear {
  rarity: Rarity;
  grade: Grade;
}

export const LOSS_OPTIONS = ['timeout', 'death', 'close', 'far'] as const;
export type PromotionLoss = (typeof LOSS_OPTIONS)[number];

export const SOUL_WEAPON_OPTIONS = ['none', 'innocence', 'more'] as const;
export type SoulWeapons = (typeof SOUL_WEAPON_OPTIONS)[number];

/** Numbers the player may leave blank: a blank never satisfies a condition. */
export const NUMBER_FIELDS = [
  'level',
  'stage',
  'classGrade',
  'weaponEnhance',
  'atkLevel',
  'hpLevel',
  'hpRecLevel',
  'critChanceLevel',
  'baseAtk',
  'deathStrikePct',
  'bossSpiritLevel',
  'dice',
] as const;
export type NumberField = (typeof NUMBER_FIELDS)[number];

export const FLAG_FIELDS = [
  'stuckStage',
  'stuckPromotion',
  'critDamageMaxed',
  'fusionClose',
  'skillBarStalls',
  'usesTodd',
  'spareMythicG1',
  'blackOrbsUnlocked',
] as const;
export type FlagField = (typeof FLAG_FIELDS)[number];

export const CHOICE_FIELDS = {
  promotionLoss: LOSS_OPTIONS,
  soulWeapons: SOUL_WEAPON_OPTIONS,
} as const;
export type ChoiceField = keyof typeof CHOICE_FIELDS;

export type Profile = Record<NumberField, number | null> &
  Record<FlagField, boolean> & {
    promotion: PromotionName;
    weapon: Gear | null;
    accessory: Gear | null;
    promotionLoss: PromotionLoss | null;
    soulWeapons: SoulWeapons | null;
  };

export const EMPTY_PROFILE: Profile = {
  level: null,
  stage: null,
  classGrade: null,
  weaponEnhance: null,
  atkLevel: null,
  hpLevel: null,
  hpRecLevel: null,
  critChanceLevel: null,
  baseAtk: null,
  deathStrikePct: null,
  bossSpiritLevel: null,
  dice: null,
  stuckStage: false,
  stuckPromotion: false,
  critDamageMaxed: false,
  fusionClose: false,
  skillBarStalls: false,
  usesTodd: false,
  spareMythicG1: false,
  blackOrbsUnlocked: false,
  promotion: 'Stone',
  weapon: null,
  accessory: null,
  promotionLoss: null,
  soulWeapons: null,
};

/** Orders gear across rarities: Mythic G4 < Mythic G1 < Immortal G4. */
export function gearRank(gear: Gear): number {
  return RARITIES.indexOf(gear.rarity) * GRADES.length + GRADES.indexOf(gear.grade);
}

export function parseGear(text: string): Gear | null {
  const match = /^(\w+) G([1-4])$/.exec(text);
  if (!match) return null;
  const [, rarity, grade] = match;
  if (!isRarity(rarity)) return null;
  return { rarity, grade: Number(grade) as Grade };
}

export function formatGear(gear: Gear): string {
  return `${gear.rarity} G${gear.grade}`;
}

function isRarity(value: unknown): value is Rarity {
  return typeof value === 'string' && (RARITIES as readonly string[]).includes(value);
}

function isGear(value: unknown): value is Gear {
  if (typeof value !== 'object' || value === null) return false;
  const { rarity, grade } = value as Record<string, unknown>;
  return isRarity(rarity) && (GRADES as readonly unknown[]).includes(grade);
}

function isOneOf<T extends string>(options: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (options as readonly string[]).includes(value);
}

/**
 * Rebuilds a profile from untrusted JSON (localStorage, an old app version).
 * Each field is checked on its own, so one bad value costs that field only.
 */
export function parseProfile(raw: unknown): Profile {
  const profile: Profile = { ...EMPTY_PROFILE };
  if (typeof raw !== 'object' || raw === null) return profile;
  const source = raw as Record<string, unknown>;

  for (const field of NUMBER_FIELDS) {
    const value = source[field];
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) profile[field] = value;
  }
  for (const field of FLAG_FIELDS) {
    if (typeof source[field] === 'boolean') profile[field] = source[field];
  }
  if (isPromotionName(source.promotion)) profile.promotion = source.promotion;
  if (isGear(source.weapon)) profile.weapon = { rarity: source.weapon.rarity, grade: source.weapon.grade };
  if (isGear(source.accessory)) profile.accessory = { rarity: source.accessory.rarity, grade: source.accessory.grade };
  // Version 1 of the app had a single "stuck" choice; carry it over.
  if (source.stuck === 'stage' && source.stuckStage === undefined) profile.stuckStage = true;
  if (source.stuck === 'promotion' && source.stuckPromotion === undefined) profile.stuckPromotion = true;
  if (isOneOf(LOSS_OPTIONS, source.promotionLoss) && profile.stuckPromotion) profile.promotionLoss = source.promotionLoss;
  if (isOneOf(SOUL_WEAPON_OPTIONS, source.soulWeapons)) profile.soulWeapons = source.soulWeapons;
  return profile;
}
