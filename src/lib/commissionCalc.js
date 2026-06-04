/**
 * Calculate monthly commission for a salesperson.
 * Base: $3,000 guarantee (salary always paid)
 * Sliding scale bonus ON TOP of salary for units sold above 8:
 *   1–8   = $0 bonus (guarantee covers)
 *   9–11  = $125/unit
 *   12–14 = $275/unit
 *   15–17 = $300/unit
 *   18–20 = $325/unit
 *   21+   = $375/unit
 * Per-deal bonuses: service drive +$200, buy-in +$500
 * Board bonus: manual monthly amount
 */

const SALARY = 3000;
const GUARANTEE_THRESHOLD = 8;

const TIERS = [
  { min: 9,  max: 11,  rate: 125 },
  { min: 12, max: 14,  rate: 275 },
  { min: 15, max: 17,  rate: 300 },
  { min: 18, max: 20,  rate: 325 },
  { min: 21, max: Infinity, rate: 375 },
];

export function calcUnitBonus(unitsSold) {
  if (unitsSold <= GUARANTEE_THRESHOLD) return 0;
  let bonus = 0;
  for (const tier of TIERS) {
    if (unitsSold < tier.min) break;
    const tierMax = tier.max === Infinity ? unitsSold : tier.max;
    const unitsInTier = Math.min(unitsSold, tierMax) - tier.min + 1;
    if (unitsInTier > 0) bonus += unitsInTier * tier.rate;
  }
  return bonus;
}

export function calcTotalCommission({ unitsSold, serviceDriveSales, buyIns, boardBonus = 0 }) {
  const unitBonus = calcUnitBonus(unitsSold);
  const serviceDriveBonus = (serviceDriveSales || 0) * 200;
  const buyInBonus = (buyIns || 0) * 500;
  return {
    salary: SALARY,
    unitBonus,
    serviceDriveBonus,
    buyInBonus,
    boardBonus: boardBonus || 0,
    total: SALARY + unitBonus + serviceDriveBonus + buyInBonus + (boardBonus || 0),
  };
}

export function calcPaceProjection(unitsSold, daysElapsed, totalDaysInMonth) {
  if (daysElapsed === 0) return 0;
  return Math.round((unitsSold / daysElapsed) * totalDaysInMonth);
}