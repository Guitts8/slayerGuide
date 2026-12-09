import { describe, expect, it } from 'vitest';
import { EMPTY_PROFILE, formatGear, parseGear, parseProfile } from '../src/engine/profile';
import { splitScale, scaleValue } from '../src/engine/numbers';

describe('parseProfile', () => {
  it('returns the empty profile for anything that is not an object', () => {
    expect(parseProfile(null)).toEqual(EMPTY_PROFILE);
    expect(parseProfile('level=5')).toEqual(EMPTY_PROFILE);
  });

  it('keeps valid fields and drops each bad one on its own', () => {
    const parsed = parseProfile({
      level: 900,
      stage: -3,
      classGrade: '17',
      baseAtk: Number.POSITIVE_INFINITY,
      usesTodd: true,
      fusionClose: 'yes',
      promotion: 'Arcanite',
      weapon: { rarity: 'Mythic', grade: 1 },
      accessory: { rarity: 'Godly', grade: 1 },
      stuckPromotion: true,
      promotionLoss: 'bored',
      soulWeapons: 'innocence',
    });
    expect(parsed).toEqual({
      ...EMPTY_PROFILE,
      level: 900,
      usesTodd: true,
      promotion: 'Arcanite',
      weapon: { rarity: 'Mythic', grade: 1 },
      stuckPromotion: true,
      soulWeapons: 'innocence',
    });
  });

  it('carries over the single "stuck" choice of version 1', () => {
    expect(parseProfile({ stuck: 'stage' })).toMatchObject({ stuckStage: true, stuckPromotion: false });
    expect(parseProfile({ stuck: 'promotion', promotionLoss: 'death' })).toMatchObject({
      stuckStage: false,
      stuckPromotion: true,
      promotionLoss: 'death',
    });
  });

  it('drops how a promotion fight ended when not stuck on a promotion', () => {
    expect(parseProfile({ stuckStage: true, promotionLoss: 'death' }).promotionLoss).toBeNull();
  });

  it('round-trips through JSON', () => {
    const original = { ...EMPTY_PROFILE, stage: 455, accessory: { rarity: 'Legendary', grade: 1 } } as const;
    expect(parseProfile(JSON.parse(JSON.stringify(original)))).toEqual(original);
  });
});

describe('gear text', () => {
  it('parses and formats "Mythic G1"', () => {
    expect(parseGear('Mythic G1')).toEqual({ rarity: 'Mythic', grade: 1 });
    expect(formatGear({ rarity: 'Immortal', grade: 4 })).toBe('Immortal G4');
    expect(parseGear('Mythic G5')).toBeNull();
    expect(parseGear('Godly G1')).toBeNull();
  });
});

describe('scales', () => {
  it('splits big numbers into an amount and a scale word', () => {
    expect(splitScale(150e15)).toEqual({ amount: 150, scale: 'quadrillion' });
    expect(splitScale(1.2e18)).toEqual({ amount: 1.2, scale: 'quintillion' });
    expect(splitScale(950)).toEqual({ amount: 950, scale: 'one' });
    expect(splitScale(0)).toEqual({ amount: 0, scale: 'one' });
  });

  it('turns a scale word back into a factor', () => {
    expect(150 * scaleValue('quadrillion')).toBe(150e15);
  });
});
