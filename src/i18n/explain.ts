import type { CheckItem } from '../engine/checkpoints';
import type { Reason } from '../engine/conditions';
import { splitScale } from '../engine/numbers';
import { formatGear, type ChoiceField } from '../engine/profile';
import type { Detail } from '../engine/recommend';
import type { Lang } from '../engine/rules';
import { LOCALES, STRINGS, type Strings } from './strings';

export function formatNumber(value: number, lang: Lang): string {
  return new Intl.NumberFormat(LOCALES[lang], { maximumFractionDigits: 2 }).format(value);
}

/** 1.5e17 becomes "150 quadrillion" / "150 quatrilhões". */
export function formatBig(value: number, lang: Lang): string {
  const { amount, scale } = splitScale(value);
  const number = formatNumber(amount, lang);
  if (scale === 'one') return number;
  const words = amount < 2 ? STRINGS[lang].scalesSingular : STRINGS[lang].scales;
  return `${number} ${words[scale]}`;
}

function formatField(field: string, value: number, lang: Lang): string {
  if (field === 'baseAtk') return formatBig(value, lang);
  if (field === 'deathStrikePct') return `${formatNumber(value, lang)}%`;
  if (field === 'bossSpiritLevel') return `+${formatNumber(value, lang)}`;
  return formatNumber(value, lang);
}

function choiceLabel(s: Strings, field: ChoiceField, value: string): { label: string; value: string } {
  switch (field) {
    case 'promotionLoss':
      return { label: s.promotionLoss, value: s.lossOptions[value as keyof Strings['lossOptions']] };
    case 'soulWeapons':
      return { label: s.soulWeapons, value: s.soulOptions[value as keyof Strings['soulOptions']] };
  }
}

function num(params: Record<string, string | number>, key: string): number {
  return Number(params[key]);
}

function fmt(params: Record<string, string | number>, key: string, lang: Lang): string {
  return formatNumber(num(params, key), lang);
}

export function explainReason(reason: Reason, lang: Lang): string {
  const s = STRINGS[lang];
  switch (reason.kind) {
    case 'num':
      return s.reasonNum(
        s.fields[reason.field],
        formatField(reason.field, reason.actual, lang),
        reason.op,
        formatField(reason.field, reason.expected, lang),
      );
    case 'flag':
      return s.reasonFlag(s.flags[reason.field]);
    case 'is': {
      const { label, value } = choiceLabel(s, reason.field, reason.value);
      return s.reasonChoice(label, value);
    }
    case 'promo':
      return s.reasonPromo(reason.which, reason.value);
    case 'gear':
      return s.reasonGear(
        reason.which === 'weapon' ? s.weapon : s.accessory,
        formatGear(reason.actual),
        reason.op,
        formatGear(reason.expected),
      );
    case 'fact': {
      const p = reason.params;
      switch (reason.fact) {
        case 'promotionOverdue':
          return p.by === 'level'
            ? s.facts.promotionOverdueLevel(String(p.next), fmt(p, 'at', lang), fmt(p, 'level', lang))
            : s.facts.promotionOverdueStage(String(p.next), fmt(p, 'at', lang), fmt(p, 'stage', lang));
        case 'classBelowCheckpoint':
          return s.facts.classBelowCheckpoint(String(p.next), num(p, 'need'), num(p, 'have'));
        case 'nearStageSpike':
          return s.facts.nearStageSpike(fmt(p, 'spike', lang), p.big === 'yes');
        case 'hasOrr':
          return s.facts.hasOrr;
        case 'hasClass':
          return s.facts.hasClass(num(p, 'grade'));
        case 'noClass':
          return s.facts.noClass;
        case 'weaponBelowMythicG1':
          return s.facts.weaponBelowMythicG1;
      }
    }
  }
}

export function formatCheckValue(item: CheckItem, which: 'target' | 'actual', lang: Lang): string {
  const s = STRINGS[lang];
  const value = item[which];
  if (value === null) return '—';
  if (typeof value === 'boolean') return value ? s.yes : s.no;
  if (typeof value === 'number') return formatField(item.key, value, lang);
  // Past Mythic the only weapon is the Orr, so a target of "Immortal G4" means it.
  if (item.key === 'weapon' && which === 'target' && value.rarity === 'Immortal') return 'Orr (Immortal)';
  return formatGear(value);
}

export function explainDetail(detail: Detail, lang: Lang): string {
  const s = STRINGS[lang];
  switch (detail.name) {
    case 'nextUnlock':
      return s.nextUnlock(detail.stage, s.unlocks[detail.key]);
    case 'diceForEther': {
      const missing = detail.need - (detail.have ?? 0);
      return s.dice(
        detail.have === null ? null : formatNumber(detail.have, lang),
        formatNumber(detail.need, lang),
        missing > 0 ? formatNumber(missing, lang) : null,
      );
    }
  }
}
