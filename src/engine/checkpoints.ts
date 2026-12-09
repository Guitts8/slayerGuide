import { gearRank, type Gear, type Profile } from './profile';

/**
 * What a guide expects you to bring to a promotion fight (or to a stage
 * range). Every field is a minimum; a missing field is simply not checked.
 */
export interface CheckpointSpec {
  weapon?: Gear;
  weaponEnhance?: number;
  classGrade?: number;
  accessory?: Gear;
  baseAtk?: number;
  deathStrikePct?: number;
  critDamageMaxed?: true;
  bossSpiritLevel?: number;
}

export const CHECKPOINTS = {
  Mithril: { weapon: { rarity: 'Mythic', grade: 4 }, classGrade: 15 },
  Orichalcum: { weapon: { rarity: 'Mythic', grade: 3 }, classGrade: 15 },
  Arcanite: {
    weapon: { rarity: 'Mythic', grade: 1 },
    weaponEnhance: 100,
    classGrade: 17,
    baseAtk: 150e15,
    deathStrikePct: 1_000,
    critDamageMaxed: true,
  },
  // The Orr is an Immortal weapon; any Immortal grade satisfies the check.
  Adamant: {
    weapon: { rarity: 'Immortal', grade: 4 },
    classGrade: 18,
    baseAtk: 1.2e18,
    deathStrikePct: 1_700,
  },
  // The guide gives 60 to 70 quintillion; the lower end is the minimum.
  Ether: {
    weapon: { rarity: 'Immortal', grade: 4 },
    classGrade: 18,
    baseAtk: 60e18,
    deathStrikePct: 2_700,
    bossSpiritLevel: 40,
  },
  stage200: {
    weapon: { rarity: 'Mythic', grade: 1 },
    classGrade: 17,
    accessory: { rarity: 'Mythic', grade: 4 },
  },
} as const satisfies Record<string, CheckpointSpec>;

export type CheckpointId = keyof typeof CHECKPOINTS;

export function isCheckpointId(value: unknown): value is CheckpointId {
  return typeof value === 'string' && Object.hasOwn(CHECKPOINTS, value);
}

export type CheckStatus = 'met' | 'missing' | 'unknown';

export type CheckItem =
  | { key: 'weapon' | 'accessory'; target: Gear; actual: Gear | null; status: CheckStatus }
  | {
      key: 'weaponEnhance' | 'classGrade' | 'baseAtk' | 'deathStrikePct' | 'bossSpiritLevel';
      target: number;
      actual: number | null;
      status: CheckStatus;
    }
  | { key: 'critDamageMaxed'; target: true; actual: boolean; status: CheckStatus };

export interface CheckpointReport {
  id: CheckpointId;
  items: CheckItem[];
  met: number;
}

function numberStatus(actual: number | null, target: number): CheckStatus {
  if (actual === null) return 'unknown';
  return actual >= target ? 'met' : 'missing';
}

function gearStatus(actual: Gear | null, target: Gear): CheckStatus {
  if (actual === null) return 'unknown';
  return gearRank(actual) >= gearRank(target) ? 'met' : 'missing';
}

export function checkCheckpoint(id: CheckpointId, profile: Profile): CheckpointReport {
  const spec: CheckpointSpec = CHECKPOINTS[id];
  const items: CheckItem[] = [];

  if (spec.weapon) {
    items.push({ key: 'weapon', target: spec.weapon, actual: profile.weapon, status: gearStatus(profile.weapon, spec.weapon) });
  }
  const numeric = ['weaponEnhance', 'classGrade', 'baseAtk', 'deathStrikePct', 'bossSpiritLevel'] as const;
  for (const key of numeric) {
    const target = spec[key];
    if (target !== undefined) {
      items.push({ key, target, actual: profile[key], status: numberStatus(profile[key], target) });
    }
  }
  if (spec.accessory) {
    items.push({
      key: 'accessory',
      target: spec.accessory,
      actual: profile.accessory,
      status: gearStatus(profile.accessory, spec.accessory),
    });
  }
  if (spec.critDamageMaxed) {
    items.push({
      key: 'critDamageMaxed',
      target: true,
      actual: profile.critDamageMaxed,
      status: profile.critDamageMaxed ? 'met' : 'missing',
    });
  }
  return { id, items, met: items.filter((item) => item.status === 'met').length };
}
