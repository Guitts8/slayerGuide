import { describe, expect, it } from 'vitest';
import { checkCheckpoint } from '../src/engine/checkpoints';
import { gearRank } from '../src/engine/profile';
import { profile } from './helpers';

describe('gearRank', () => {
  it('ranks G1 above G4 and every Mythic below any Immortal', () => {
    expect(gearRank({ rarity: 'Mythic', grade: 1 })).toBeGreaterThan(gearRank({ rarity: 'Mythic', grade: 4 }));
    expect(gearRank({ rarity: 'Immortal', grade: 4 })).toBeGreaterThan(gearRank({ rarity: 'Mythic', grade: 1 }));
    expect(gearRank({ rarity: 'Common', grade: 4 })).toBe(0);
  });
});

describe('checkCheckpoint', () => {
  it('reports each Arcanite target as met, missing or unknown', () => {
    const report = checkCheckpoint(
      'Arcanite',
      profile({
        weapon: { rarity: 'Mythic', grade: 1 },
        weaponEnhance: 80,
        classGrade: 17,
        baseAtk: 2e17,
        deathStrikePct: null,
        critDamageMaxed: false,
      }),
    );
    expect(report.items.map((item) => [item.key, item.status])).toEqual([
      ['weapon', 'met'],
      ['weaponEnhance', 'missing'],
      ['classGrade', 'met'],
      ['baseAtk', 'met'],
      ['deathStrikePct', 'unknown'],
      ['critDamageMaxed', 'missing'],
    ]);
    expect(report.met).toBe(3);
  });

  it('accepts any Immortal grade for the Orr', () => {
    const report = checkCheckpoint('Adamant', profile({ weapon: { rarity: 'Immortal', grade: 3 } }));
    expect(report.items[0]).toMatchObject({ key: 'weapon', status: 'met' });
  });

  it('checks the accessory for the stage 200 reference', () => {
    const report = checkCheckpoint('stage200', profile({ accessory: { rarity: 'Legendary', grade: 1 } }));
    expect(report.items.find((item) => item.key === 'accessory')?.status).toBe('missing');
  });
});
