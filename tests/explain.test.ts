import { describe, expect, it } from 'vitest';
import { RULES } from '../src/data';
import { recommend } from '../src/engine/recommend';
import { LANGS } from '../src/engine/rules';
import { explainDetail, explainReason, formatBig, formatCheckValue } from '../src/i18n/explain';
import { PLAYERS, profile } from './helpers';

const BROKEN = /undefined|NaN|\[object/;

describe('explanations', () => {
  it('render every reason, detail and checklist value in both languages', () => {
    for (const lang of LANGS) {
      for (const player of PLAYERS) {
        for (const match of recommend(player, RULES)) {
          const lines = [
            ...match.reasons.map((reason) => explainReason(reason, lang)),
            ...(match.detail ? [explainDetail(match.detail, lang)] : []),
            ...(match.checkpoint?.items.flatMap((item) => [
              formatCheckValue(item, 'actual', lang),
              formatCheckValue(item, 'target', lang),
            ]) ?? []),
          ];
          for (const line of lines) {
            expect(line, `${match.rule.id} (${lang})`).not.toMatch(BROKEN);
            expect(line.trim(), `${match.rule.id} (${lang})`).not.toBe('');
          }
        }
      }
    }
  });

  it('writes big numbers with the scale word of each language', () => {
    expect(formatBig(150e15, 'en')).toBe('150 quadrillion');
    expect(formatBig(1.2e18, 'pt')).toBe('1,2 quintilhão');
    expect(formatBig(60e18, 'pt')).toBe('60 quintilhões');
    expect(formatBig(950, 'en')).toBe('950');
  });

  it('explains why an overdue promotion fired', () => {
    const [first] = recommend(profile({ promotion: 'Silver', level: 320 }), RULES);
    expect(first && explainReason(first.reasons[0]!, 'pt')).toBe('Gold costuma vir por volta do nível 300; você está no 320.');
  });

  it('writes the numbers of a fact the way each language does', () => {
    const [first] = recommend(profile({ promotion: 'Adamant', level: 1_050 }), RULES);
    expect(first && explainReason(first.reasons[0]!, 'en')).toBe('Ether usually comes around level 1,000; you are level 1,050.');
    expect(first && explainReason(first.reasons[0]!, 'pt')).toBe('Ether costuma vir por volta do nível 1.000; você está no 1.050.');
  });

  it('names the Orr when the checklist asks for an Immortal weapon', () => {
    const match = recommend(profile({ promotion: 'Adamant' }), RULES).find((r) => r.rule.id === 'CHK-04');
    const weapon = match?.checkpoint?.items[0];
    expect(weapon && formatCheckValue(weapon, 'target', 'pt')).toBe('Orr (Immortal)');
  });

  it('counts the dice still missing for the Ether max-roll', () => {
    const match = recommend(profile({ promotion: 'Adamant', dice: 28_000 }), RULES).find((r) => r.rule.id === 'COM-03');
    expect(match?.detail && explainDetail(match.detail, 'en')).toBe('You have 28,000 of 40,000 dice: 12,000 to go.');
  });
});
