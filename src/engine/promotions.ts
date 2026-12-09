export const PROMOTION_NAMES = [
  'Stone',
  'Bronze',
  'Iron',
  'Silver',
  'Gold',
  'Mithril',
  'Orichalcum',
  'Arcanite',
  'Adamant',
  'Ether',
  'Black Mithril',
  'Demon Metal',
  'Dragonos',
  'Ragnablood',
  'Warfrost',
  'Dark Nox',
  'Blue Abyss',
  'Infinaut',
  'Cyclos',
  'Ancient Canine',
  'Gigarock',
  'Eisenhart',
  'Diadust',
  'Eldenwood',
] as const;

export type PromotionName = (typeof PROMOTION_NAMES)[number];

/**
 * Where a promotion usually happens. The wiki gives a character level for the
 * early promotions and only a stage band for the later ones; for the last three
 * it gives nothing, so `typical` is null and no "overdue" advice is produced.
 */
export type TypicalAt = { level: number } | { stages: readonly [number, number] } | null;

export interface Promotion {
  name: PromotionName;
  /** ATK and HP multiplier, as listed on the wiki's Promotions page. */
  multiplier: number;
  typical: TypicalAt;
}

const MITHRIL_TO_ETHER_BAND = [460, 610] as const;
const RAGNABLOOD_BAND = [610, 960] as const;
const INFINAUT_BAND = [960, 1360] as const;

export const PROMOTIONS: readonly Promotion[] = [
  { name: 'Stone', multiplier: 1, typical: null },
  { name: 'Bronze', multiplier: 2, typical: { level: 50 } },
  { name: 'Iron', multiplier: 5, typical: { level: 90 } },
  { name: 'Silver', multiplier: 18, typical: { level: 180 } },
  { name: 'Gold', multiplier: 25, typical: { level: 300 } },
  { name: 'Mithril', multiplier: 100, typical: { level: 450 } },
  { name: 'Orichalcum', multiplier: 300, typical: { level: 600 } },
  { name: 'Arcanite', multiplier: 550, typical: { level: 700 } },
  { name: 'Adamant', multiplier: 1_000, typical: { level: 850 } },
  { name: 'Ether', multiplier: 2_000, typical: { level: 1_000 } },
  { name: 'Black Mithril', multiplier: 5_000, typical: { stages: MITHRIL_TO_ETHER_BAND } },
  { name: 'Demon Metal', multiplier: 10_000, typical: { stages: MITHRIL_TO_ETHER_BAND } },
  { name: 'Dragonos', multiplier: 20_000, typical: { stages: MITHRIL_TO_ETHER_BAND } },
  { name: 'Ragnablood', multiplier: 40_000, typical: { stages: RAGNABLOOD_BAND } },
  { name: 'Warfrost', multiplier: 80_000, typical: { stages: RAGNABLOOD_BAND } },
  { name: 'Dark Nox', multiplier: 160_000, typical: { stages: RAGNABLOOD_BAND } },
  { name: 'Blue Abyss', multiplier: 320_000, typical: { stages: RAGNABLOOD_BAND } },
  { name: 'Infinaut', multiplier: 640_000, typical: { stages: INFINAUT_BAND } },
  { name: 'Cyclos', multiplier: 1_300_000, typical: { stages: INFINAUT_BAND } },
  { name: 'Ancient Canine', multiplier: 2_600_000, typical: { stages: INFINAUT_BAND } },
  { name: 'Gigarock', multiplier: 5_200_000, typical: { stages: INFINAUT_BAND } },
  { name: 'Eisenhart', multiplier: 10_400_000, typical: null },
  { name: 'Diadust', multiplier: 21_000_000, typical: null },
  { name: 'Eldenwood', multiplier: 42_000_000, typical: null },
];

export function promotionIndex(name: PromotionName): number {
  return PROMOTION_NAMES.indexOf(name);
}

export function isPromotionName(value: unknown): value is PromotionName {
  return typeof value === 'string' && (PROMOTION_NAMES as readonly string[]).includes(value);
}

export function nextPromotion(name: PromotionName): Promotion | null {
  return PROMOTIONS[promotionIndex(name) + 1] ?? null;
}
