import { describe, expect, it } from 'vitest';
import { FACTS } from '../src/engine/facts';
import { profile } from './helpers';

describe('promotionOverdue', () => {
  it('uses the level for early promotions', () => {
    expect(FACTS.promotionOverdue(profile({ promotion: 'Gold', level: 449 })).holds).toBe(false);
    expect(FACTS.promotionOverdue(profile({ promotion: 'Gold', level: 450 }))).toEqual({
      holds: true,
      params: { next: 'Mithril', at: 450, level: 450, by: 'level' },
    });
  });

  it('uses the end of the stage band for later promotions', () => {
    expect(FACTS.promotionOverdue(profile({ promotion: 'Ether', stage: 610 })).holds).toBe(false);
    expect(FACTS.promotionOverdue(profile({ promotion: 'Ether', stage: 611 }))).toEqual({
      holds: true,
      params: { next: 'Black Mithril', at: 610, stage: 611, by: 'stage' },
    });
  });

  it('says nothing when the wiki gives no typical point or the data is blank', () => {
    expect(FACTS.promotionOverdue(profile({ promotion: 'Gigarock', stage: 5_000 })).holds).toBe(false);
    expect(FACTS.promotionOverdue(profile({ promotion: 'Eldenwood', stage: 5_000 })).holds).toBe(false);
    expect(FACTS.promotionOverdue(profile({ promotion: 'Gold', level: null })).holds).toBe(false);
  });
});

describe('classBelowCheckpoint', () => {
  it('compares the class grade with the next checkpoint', () => {
    expect(FACTS.classBelowCheckpoint(profile({ promotion: 'Orichalcum', classGrade: 16 }))).toEqual({
      holds: true,
      params: { next: 'Arcanite', need: 17, have: 16 },
    });
    expect(FACTS.classBelowCheckpoint(profile({ promotion: 'Orichalcum', classGrade: 17 })).holds).toBe(false);
  });

  it('only applies when the next promotion has a checkpoint', () => {
    expect(FACTS.classBelowCheckpoint(profile({ promotion: 'Iron', classGrade: 1 })).holds).toBe(false);
    expect(FACTS.classBelowCheckpoint(profile({ promotion: 'Ether', classGrade: 1 })).holds).toBe(false);
  });
});

describe('nearStageSpike', () => {
  it('warns within three stages of a stage ending in 0', () => {
    expect(FACTS.nearStageSpike(profile({ stage: 456 })).holds).toBe(false);
    expect(FACTS.nearStageSpike(profile({ stage: 457 }))).toEqual({ holds: true, params: { spike: 460, big: 'yes' } });
    expect(FACTS.nearStageSpike(profile({ stage: 469 }))).toEqual({ holds: true, params: { spike: 470, big: 'no' } });
  });

  it('looks at the next spike when standing on one', () => {
    expect(FACTS.nearStageSpike(profile({ stage: 460 })).holds).toBe(false);
  });
});

describe('class and weapon facts', () => {
  it('tells a blank class grade from no class', () => {
    expect(FACTS.noClass(profile({ classGrade: 0 })).holds).toBe(true);
    expect(FACTS.noClass(profile({ classGrade: null })).holds).toBe(false);
    expect(FACTS.hasClass(profile({ classGrade: 12 })).holds).toBe(true);
    expect(FACTS.hasClass(profile({ classGrade: 0 })).holds).toBe(false);
  });

  it('treats any Immortal weapon as the Orr', () => {
    expect(FACTS.hasOrr(profile({ weapon: { rarity: 'Immortal', grade: 4 } })).holds).toBe(true);
    expect(FACTS.hasOrr(profile({ weapon: { rarity: 'Mythic', grade: 1 } })).holds).toBe(false);
  });

  it('knows when a weapon is below Mythic G1', () => {
    expect(FACTS.weaponBelowMythicG1(profile({ weapon: { rarity: 'Mythic', grade: 2 } })).holds).toBe(true);
    expect(FACTS.weaponBelowMythicG1(profile({ weapon: { rarity: 'Mythic', grade: 1 } })).holds).toBe(false);
    expect(FACTS.weaponBelowMythicG1(profile({ weapon: null })).holds).toBe(false);
  });
});
