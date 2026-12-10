import { describe, expect, it } from 'vitest';
import { GOLD_LAYERS, PATHS, RULES } from '../src/data';
import { CHECKPOINTS, checkCheckpoint, type CheckpointId } from '../src/engine/checkpoints';
import { goldPlan, stepsFor, validateGold, validatePaths } from '../src/engine/guidance';
import { profile } from './helpers';

const ruleIds = new Set(RULES.map((rule) => rule.id));

function errorsOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    return (error as Error).message;
  }
  return '';
}

describe('paths to close a checklist gap', () => {
  it('give at least one step for every item of every checklist', () => {
    const empty = profile();
    for (const id of Object.keys(CHECKPOINTS) as CheckpointId[]) {
      for (const item of checkCheckpoint(id, empty).items) {
        expect(stepsFor(item, empty, PATHS).length, `${id}.${item.key}`).toBeGreaterThan(0);
      }
    }
  });

  it('hide steps that do not apply yet', () => {
    const item = checkCheckpoint('Ether', profile()).items.find((i) => i.key === 'baseAtk');
    if (!item) throw new Error('Ether checks base ATK');
    const low = stepsFor(item, profile({ level: 300 }), PATHS).map((s) => s.id);
    const high = stepsFor(item, profile({ level: 1_200, stage: 400 }), PATHS).map((s) => s.id);
    expect(low).not.toContain('ATK-5');
    expect(high).toContain('ATK-5');
    expect(high).toContain('ATK-7');
  });

  it('send an Immortal target to the Orr steps', () => {
    const [weapon] = checkCheckpoint('Adamant', profile()).items;
    if (!weapon) throw new Error('Adamant checks the weapon');
    expect(stepsFor(weapon, profile(), PATHS).map((s) => s.id)).toEqual(['ORR-1', 'ORR-2', 'ORR-3', 'ORR-4', 'ORR-5', 'ORR-6']);
    const [mythic] = checkCheckpoint('Arcanite', profile()).items;
    if (!mythic) throw new Error('Arcanite checks the weapon');
    expect(stepsFor(mythic, profile(), PATHS).map((s) => s.id)).toContain('WPN-1');
  });

  it('stop suggesting Crit Chance 100 once it is reached', () => {
    const item = checkCheckpoint('Arcanite', profile()).items.find((i) => i.key === 'deathStrikePct');
    if (!item) throw new Error('Arcanite checks Death Strike');
    expect(stepsFor(item, profile({ critChanceLevel: 80 }), PATHS).map((s) => s.id)).toContain('DTS-1');
    expect(stepsFor(item, profile({ critChanceLevel: 100 }), PATHS).map((s) => s.id)).not.toContain('DTS-1');
  });
});

describe('gold plan', () => {
  it('marks layers as unlocked or not for the player', () => {
    const early = goldPlan(profile({ stage: 150, promotion: 'Gold' }), GOLD_LAYERS);
    const late = goldPlan(profile({ stage: 400, promotion: 'Ether' }), GOLD_LAYERS);
    const locked = (plan: typeof early) => plan.filter((p) => !p.unlocked).map((p) => p.layer.id);
    expect(locked(early)).toEqual(['GLD-11', 'GLD-05', 'GLD-07', 'GLD-08', 'GLD-09']);
    expect(locked(late)).toEqual([]);
  });
});

describe('guidance validation', () => {
  it('reports unknown items, rules and bad steps together', () => {
    const message = errorsOf(() =>
      validatePaths({ ...PATHS, luck: [], baseAtk: [{ id: 'x', text: { en: 'a' }, refs: ['NOPE-01'], sources: [] }] }, ruleIds),
    );
    expect(message).toContain('paths.luck: not a checklist item');
    expect(message).toContain('paths.baseAtk[0].id: must look like ATK-1');
    expect(message).toContain('paths.baseAtk[0].text.pt: must be non-empty text');
    expect(message).toContain('unknown rule NOPE-01');
    expect(message).toContain('needs at least one source');
  });

  it('requires an unlock hint on any gold layer that can be locked', () => {
    const [first] = GOLD_LAYERS;
    const message = errorsOf(() => validateGold([{ ...first, unlock: { num: 'stage', gte: 300 }, unlockHint: undefined }], ruleIds));
    expect(message).toContain('gold[0].unlockHint: missing');
  });
});
