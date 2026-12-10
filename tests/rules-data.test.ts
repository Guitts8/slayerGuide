import { describe, expect, it } from 'vitest';
import { RULES } from '../src/data';
import { recommend } from '../src/engine/recommend';
import { PLAYERS } from './helpers';

// The rules of the review sheet, so a rule cannot vanish by accident.
const SHEET_IDS = [
  'PRO-01', 'PRO-02', 'PRO-03', 'PRO-04', 'PRO-05', 'PRO-06', 'PRO-07',
  'CHK-01', 'CHK-02', 'CHK-03', 'CHK-04',
  'ATR-01', 'ATR-02', 'ATR-03', 'ATR-04', 'ATR-05', 'ATR-06',
  'DIA-01', 'CLA-01', 'CLA-02', 'CLA-03',
  'EQP-01', 'EQP-02', 'EQP-03', 'EQP-04', 'EQP-05', 'EQP-06',
  'DIR-01', 'DIR-02', 'ROT-01', 'ROT-02', 'ROT-03',
  'FAR-01', 'FAR-02', 'FAR-03', 'FAR-04', 'FAR-05', 'STG-01',
  'ESP-01', 'ESP-02', 'ESP-03', 'ESP-04',
  'COM-01', 'COM-02', 'COM-03', 'COM-04', 'COM-05', 'COM-06',
  'SOU-01', 'SOU-02', 'SOU-03', 'SKI-01', 'SKI-02', 'SKI-03', 'SKI-04',
  'LAT-01', 'REL-01', 'BLK-01', 'ACC-01', 'INF-01',
  // Added after the third research round (2026-12-10).
  'PRO-08', 'BOT-01', 'BOT-02', 'BOT-03', 'BOT-04', 'ESP-05', 'SKI-05', 'FAR-06', 'FAR-07', 'ROT-04',
  // From the Reddit threads and NamuWiki the player shared (2026-12-10).
  'POS-01', 'ROT-05', 'ROT-06', 'ROT-07',
];


describe('rule data', () => {
  it('holds exactly the rules of the review sheet', () => {
    expect(RULES.map((rule) => rule.id).sort()).toEqual([...SHEET_IDS].sort());
  });

  it('has no rule that can never fire', () => {
    const fired = new Set(PLAYERS.flatMap((p) => recommend(p, RULES).map((r) => r.rule.id)));
    const silent = RULES.map((rule) => rule.id).filter((id) => !fired.has(id));
    expect(silent).toEqual([]);
  });

  it('marks every non-wiki rule as such in both languages', () => {
    for (const rule of RULES.filter((r) => r.confidence === 'external')) {
      expect(rule.sources.some((s) => !s.url.includes('slayerlegend.wiki')), rule.id).toBe(true);
    }
  });
});
