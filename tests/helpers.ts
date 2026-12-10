import { EMPTY_PROFILE, type Profile } from '../src/engine/profile';

export function profile(overrides: Partial<Profile> = {}): Profile {
  return { ...EMPTY_PROFILE, ...overrides };
}

// A handful of players at different points of the game. Every rule must fire
// for at least one of them, otherwise its condition can never be met.
export const PLAYERS: Profile[] = [
  profile({ level: 120, stage: 60, promotion: 'Bronze' }),
  profile({ level: 300, stage: 150, promotion: 'Silver', classGrade: 0, stuckStage: true }),
  profile({
    level: 700,
    stage: 327,
    promotion: 'Orichalcum',
    classGrade: 16,
    weapon: { rarity: 'Mythic', grade: 2 },
    accessory: { rarity: 'Legendary', grade: 1 },
    atkLevel: 95_000,
    hpLevel: 30_000,
    hpRecLevel: 26_000,
    critChanceLevel: 80,
    stuckPromotion: true,
    promotionLoss: 'death',
    soulWeapons: 'none',
    fusionClose: true,
    skillBarStalls: true,
    usesTodd: true,
  }),
  profile({ level: 950, stage: 340, promotion: 'Adamant', classGrade: 18, stuckPromotion: true, promotionLoss: 'timeout' }),
  profile({ level: 400, stage: 200, promotion: 'Gold', stuckPromotion: true, promotionLoss: 'close' }),
  profile({ level: 500, stage: 250, promotion: 'Gold', stuckPromotion: true, promotionLoss: 'far' }),
  profile({ level: 3_200, stage: 1_380, promotion: 'Gigarock' }),
  profile({ level: 800, stage: 330, promotion: 'Arcanite', accessory: { rarity: 'Legendary', grade: 1 } }),
  profile({
    level: 2_000,
    stage: 1_100,
    promotion: 'Dragonos',
    classGrade: 19,
    weapon: { rarity: 'Immortal', grade: 2 },
    soulWeapons: 'more',
    critDamageMaxed: true,
    spareMythicG1: true,
    blackOrbsUnlocked: true,
  }),
];
