import { describe, expect, it } from 'vitest';
import { RULES } from '../src/data';
import { recommend } from '../src/engine/recommend';
import type { Rule } from '../src/engine/rules';
import { profile } from './helpers';

const ids = (p: Parameters<typeof recommend>[0]) => recommend(p, RULES).map((r) => r.rule.id);

function testRule(id: string, priority: Rule['priority'], when: Rule['when']): Rule {
  const text = { when: id, do: id, why: id };
  return {
    id,
    area: 'stats',
    priority,
    confidence: 'wiki',
    when,
    text: { en: text, pt: text },
    sources: [{ label: 'x', url: 'https://example.org' }],
  };
}

describe('recommend', () => {
  it('orders by priority, then personal advice before general advice, then file order', () => {
    const rules = [
      testRule('AAA-01', 'info', { always: true }),
      testRule('AAA-02', 'next', { always: true }),
      testRule('AAA-03', 'next', { num: 'stage', gte: 1 }),
      testRule('AAA-04', 'now', { always: true }),
      testRule('AAA-05', 'next', { always: true }),
    ];
    const result = recommend(profile({ stage: 5 }), rules).map((r) => r.rule.id);
    expect(result).toEqual(['AAA-04', 'AAA-03', 'AAA-02', 'AAA-05', 'AAA-01']);
  });

  it('tells a player stuck on a promotion by dying to survive first', () => {
    const result = ids(profile({ level: 650, stage: 320, promotion: 'Orichalcum', stuckPromotion: true, promotionLoss: 'death' }));
    expect(result.slice(0, 2)).toEqual(['PRO-04', 'CHK-02']);
    expect(result).toContain('ESP-04');
    expect(result).toContain('COM-05');
    expect(result).not.toContain('PRO-03');
    expect(result).not.toContain('FAR-04');
  });

  it('flags an overdue promotion as the first thing to do', () => {
    const [first] = recommend(profile({ level: 320, stage: 90, promotion: 'Silver' }), RULES);
    expect(first?.rule.id).toBe('PRO-01');
    expect(first?.reasons[0]).toMatchObject({ kind: 'fact', params: { next: 'Gold', at: 300 } });
  });

  it('attaches the next promotion checklist to the checkpoint rules', () => {
    const match = recommend(profile({ promotion: 'Adamant', classGrade: 18, deathStrikePct: 2_000 }), RULES).find(
      (r) => r.rule.id === 'CHK-04',
    );
    expect(match?.checkpoint?.id).toBe('Ether');
    expect(match?.checkpoint?.items.map((item) => [item.key, item.status])).toEqual([
      ['weapon', 'unknown'],
      ['classGrade', 'met'],
      ['baseAtk', 'unknown'],
      ['deathStrikePct', 'missing'],
      ['bossSpiritLevel', 'unknown'],
    ]);
  });

  it('counts dice toward the Ether max-roll', () => {
    const match = recommend(profile({ promotion: 'Adamant', dice: 28_000 }), RULES).find((r) => r.rule.id === 'COM-03');
    expect(match?.detail).toEqual({ name: 'diceForEther', have: 28_000, need: 40_000 });
  });

  it('shows the next unlock and hides the hint once everything is unlocked', () => {
    const early = recommend(profile({ stage: 95 }), RULES).find((r) => r.rule.id === 'INF-01');
    expect(early?.detail).toEqual({ name: 'nextUnlock', stage: 100, key: 'cyclicForest' });
    expect(ids(profile({ stage: 400 }))).not.toContain('INF-01');
  });

  it('keeps general advice out of the "now" group for an empty profile', () => {
    const now = recommend(profile(), RULES).filter((r) => r.rule.priority === 'now');
    expect(now).toEqual([]);
  });
});
