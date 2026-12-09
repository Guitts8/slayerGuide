/**
 * Base ATK runs into quintillions, so the form asks for a number and a scale
 * word ("150" + "quadrillion") instead of 18 digits nobody can type right.
 */
export const SCALES = [
  { key: 'one', exponent: 0 },
  { key: 'thousand', exponent: 3 },
  { key: 'million', exponent: 6 },
  { key: 'billion', exponent: 9 },
  { key: 'trillion', exponent: 12 },
  { key: 'quadrillion', exponent: 15 },
  { key: 'quintillion', exponent: 18 },
  { key: 'sextillion', exponent: 21 },
] as const;

export type ScaleKey = (typeof SCALES)[number]['key'];

export function scaleValue(key: ScaleKey): number {
  const scale = SCALES.find((s) => s.key === key);
  return 10 ** (scale?.exponent ?? 0);
}

/** Splits 1.5e17 into { amount: 150, scale: 'quadrillion' }. */
export function splitScale(value: number): { amount: number; scale: ScaleKey } {
  let chosen: (typeof SCALES)[number] = SCALES[0];
  for (const scale of SCALES) {
    if (value >= 10 ** scale.exponent) chosen = scale;
  }
  // Rounding to 3 significant digits keeps 1.2e18 from showing as 1.2000000000000002.
  const amount = Number((value / 10 ** chosen.exponent).toPrecision(3));
  return { amount, scale: chosen.key };
}
