import { describe, expect, it } from 'vitest';
import { evaluate } from '../src/engine/conditions';
import { profile } from './helpers';

describe('evaluate', () => {
  it('always holds and gives no reasons', () => {
    expect(evaluate({ always: true }, profile())).toEqual({ holds: true, reasons: [] });
  });

  it('compares numbers with gte and lt and reports the actual value', () => {
    const p = profile({ stage: 455 });
    expect(evaluate({ num: 'stage', gte: 300 }, p)).toEqual({
      holds: true,
      reasons: [{ kind: 'num', field: 'stage', op: 'gte', expected: 300, actual: 455 }],
    });
    expect(evaluate({ num: 'stage', gte: 500 }, p).holds).toBe(false);
    expect(evaluate({ num: 'stage', lt: 456 }, p).holds).toBe(true);
    expect(evaluate({ num: 'stage', lt: 455 }, p).holds).toBe(false);
  });

  it('needs both bounds of a range', () => {
    const range = { num: 'atkLevel', gte: 90_000, lt: 100_000 } as const;
    expect(evaluate(range, profile({ atkLevel: 95_000 })).reasons).toHaveLength(2);
    expect(evaluate(range, profile({ atkLevel: 100_000 })).holds).toBe(false);
    expect(evaluate(range, profile({ atkLevel: 89_999 })).holds).toBe(false);
  });

  it('never matches a blank number', () => {
    expect(evaluate({ num: 'stage', lt: 100 }, profile({ stage: null })).holds).toBe(false);
  });

  it('reads flags and choices', () => {
    expect(evaluate({ flag: 'usesTodd' }, profile({ usesTodd: true })).holds).toBe(true);
    expect(evaluate({ flag: 'usesTodd' }, profile()).holds).toBe(false);
    expect(evaluate({ flag: 'stuckPromotion' }, profile({ stuckStage: true, stuckPromotion: true })).holds).toBe(true);
    expect(evaluate({ is: 'soulWeapons', in: ['innocence', 'more'] }, profile({ soulWeapons: 'more' })).reasons).toEqual([
      { kind: 'is', field: 'soulWeapons', value: 'more' },
    ]);
    expect(evaluate({ is: 'promotionLoss', in: ['death'] }, profile({ promotionLoss: null })).holds).toBe(false);
  });

  it('compares the current and the next promotion', () => {
    const p = profile({ promotion: 'Adamant' });
    expect(evaluate({ promo: 'current', gte: 'Arcanite' }, p).holds).toBe(true);
    expect(evaluate({ promo: 'current', gte: 'Ether' }, p).holds).toBe(false);
    expect(evaluate({ promo: 'next', in: ['Ether'] }, p).reasons).toEqual([
      { kind: 'promo', which: 'next', value: 'Ether' },
    ]);
  });

  it('has no next promotion after the last one', () => {
    expect(evaluate({ promo: 'next', gte: 'Stone' }, profile({ promotion: 'Eldenwood' })).holds).toBe(false);
  });

  it('orders gear across rarities and grades', () => {
    const legendaryG1 = profile({ accessory: { rarity: 'Legendary', grade: 1 } });
    expect(evaluate({ gear: 'accessory', gte: 'Legendary G1' }, legendaryG1).holds).toBe(true);
    expect(evaluate({ gear: 'accessory', gte: 'Mythic G4' }, legendaryG1).holds).toBe(false);
    expect(evaluate({ gear: 'accessory', lt: 'Mythic G4' }, legendaryG1).holds).toBe(true);
    expect(evaluate({ gear: 'weapon', gte: 'Common G4' }, profile({ weapon: null })).holds).toBe(false);
  });

  it('combines with all, any and not', () => {
    const p = profile({ stage: 150, level: 300 });
    const all = { all: [{ num: 'stage', gte: 120 }, { num: 'level', gte: 250 }] } as const;
    expect(evaluate(all, p).reasons).toHaveLength(2);
    expect(evaluate({ all: [{ num: 'stage', gte: 120 }, { num: 'level', gte: 400 }] }, p).holds).toBe(false);

    const any = { any: [{ num: 'stage', gte: 1000 }, { num: 'level', gte: 250 }] } as const;
    expect(evaluate(any, p).reasons).toEqual([{ kind: 'num', field: 'level', op: 'gte', expected: 250, actual: 300 }]);

    expect(evaluate({ not: { num: 'stage', gte: 1000 } }, p)).toEqual({ holds: true, reasons: [] });
    expect(evaluate({ not: { num: 'stage', gte: 100 } }, p).holds).toBe(false);
  });

  it('passes the numbers of a derived fact through as the reason', () => {
    const result = evaluate({ fact: 'promotionOverdue' }, profile({ promotion: 'Bronze', level: 120 }));
    expect(result.reasons).toEqual([
      { kind: 'fact', fact: 'promotionOverdue', params: { next: 'Iron', at: 90, level: 120, by: 'level' } },
    ]);
  });
});
