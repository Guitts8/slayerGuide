import { describe, expect, it } from 'vitest';
import { validateRules } from '../src/engine/rules';

const text = { when: 'w', do: 'd', why: 'y' };

function rule(overrides: Record<string, unknown> = {}) {
  return {
    id: 'TST-01',
    area: 'stats',
    priority: 'next',
    confidence: 'wiki',
    when: { always: true },
    text: { en: text, pt: text },
    sources: [{ label: 'Wiki', url: 'https://slayerlegend.wiki/' }],
    ...overrides,
  };
}

function errorsOf(raw: unknown): string {
  try {
    validateRules(raw);
  } catch (error) {
    return (error as Error).message;
  }
  return '';
}

describe('validateRules', () => {
  it('accepts a well-formed rule', () => {
    expect(validateRules([rule()])).toHaveLength(1);
  });

  it('collects every problem instead of stopping at the first', () => {
    const message = errorsOf([
      rule({ id: 'bad', priority: 'soon' }),
      rule({ id: 'TST-02', when: { num: 'height', gte: 'tall' } }),
      rule({ id: 'TST-02', text: { en: text } }),
    ]);
    expect(message).toContain('bad: id must look like ABC-01');
    expect(message).toContain('bad.priority: unknown priority soon');
    expect(message).toContain('TST-02.when.num: unknown number field height');
    expect(message).toContain('TST-02.when.gte: must be a number');
    expect(message).toContain('TST-02: duplicate id');
    expect(message).toContain('TST-02.text.pt: missing');
  });

  it('checks nested conditions and their values', () => {
    const message = errorsOf([
      rule({
        when: {
          all: [
            { is: 'promotionLoss', in: ['forever'] },
            { promo: 'next', in: ['Platinum'] },
            { gear: 'weapon', gte: 'Mythic' },
            { not: { fact: 'isLucky' } },
            { any: [] },
            { flag: 'usesTodd', gte: 3 },
          ],
        },
      }),
    ]);
    expect(message).toContain('"forever" is not an option of promotionLoss');
    expect(message).toContain('unknown promotion Platinum');
    expect(message).toContain('expected gear like "Mythic G1"');
    expect(message).toContain('unknown fact isLucky');
    expect(message).toContain('.any: must be a non-empty list');
    expect(message).toContain('"gte" does not belong in a "flag" condition');
  });

  it('requires https sources and known checkpoints', () => {
    const message = errorsOf([
      rule({ sources: [{ label: 'Wiki', url: 'http://slayerlegend.wiki/' }], checkpoint: 'Platinum' }),
    ]);
    expect(message).toContain('url must start with https://');
    expect(message).toContain('unknown checkpoint');
  });
});
