import { describe, expect, it } from 'vitest';
import { RULES } from '../src/data';
import { buildPlan, type PlanStep } from '../src/engine/plan';
import type { Profile } from '../src/engine/profile';
import { recommend } from '../src/engine/recommend';
import { profile } from './helpers';

function planOf(p: Profile) {
  return buildPlan(p, recommend(p, RULES));
}

const label = (step: PlanStep) => (step.kind === 'rule' ? step.match.rule.id : `gap:${step.item.key}`);

describe('buildPlan', () => {
  it('puts blockers first, then the next promotion gaps, then the phase bottleneck', () => {
    const plan = planOf(
      profile({
        level: 1_050,
        stage: 352,
        promotion: 'Adamant',
        stuckStage: true,
        stuckPromotion: true,
        promotionLoss: 'timeout',
        weapon: { rarity: 'Mythic', grade: 1 },
        classGrade: 19,
        baseAtk: 3e18,
        critChanceLevel: 100,
        deathStrikePct: 1_200,
        bossSpiritLevel: 22,
        dice: 28_000,
      }),
    );
    const order = plan.steps.map(label);
    expect(order.slice(0, 5)).toEqual(['PRO-01', 'PRO-03', 'PRO-02', 'PRO-07', 'COM-03']);
    expect(order.slice(5, 9)).toEqual(['gap:weapon', 'gap:baseAtk', 'gap:deathStrikePct', 'gap:bossSpiritLevel']);
    expect(order[9]).toBe('BOT-01');
  });

  it('orders gaps with multipliers before increments and skips targets already met or unknown', () => {
    const plan = planOf(profile({ promotion: 'Orichalcum', weapon: { rarity: 'Mythic', grade: 2 }, classGrade: 16, baseAtk: 2e17 }));
    const gaps = plan.steps.filter((step) => step.kind === 'gap').map(label);
    expect(gaps).toEqual(['gap:weapon', 'gap:classGrade', 'gap:critDamageMaxed']);
  });

  it('keeps the checklist rule out of the steps but returns it as the checklist source', () => {
    const plan = planOf(profile({ promotion: 'Adamant' }));
    expect(plan.steps.map(label)).not.toContain('CHK-04');
    expect(plan.checklistRule?.rule.id).toBe('CHK-04');
    expect(plan.checklist?.id).toBe('Ether');
  });

  it('leaves routine, reference and general tips out of the steps', () => {
    const plan = planOf(profile({ level: 500, stage: 250, promotion: 'Gold' }));
    const stepIds = new Set(plan.steps.map(label));
    for (const match of [...plan.routine, ...plan.info, ...plan.general]) {
      expect(stepIds.has(match.rule.id), match.rule.id).toBe(false);
    }
    expect(plan.general.map((m) => m.rule.id)).toContain('DIA-01');
    expect(plan.routine.map((m) => m.rule.id)).toContain('ROT-01');
  });

  it('has no checklist when the next promotion has none', () => {
    expect(planOf(profile({ promotion: 'Ether', stage: 500 })).checklist).toBeNull();
  });
});
