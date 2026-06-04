/**
 * Commission pay plan:
 * - $3,000 base salary (always paid regardless of units)
 * - Unit pay is RETROACTIVE: the rate for the tier reached applies to ALL units sold
 *   1–8   = $0/unit (salary only)
 *   9–11  = $125/unit × ALL units sold
 *   12–14 = $275/unit × ALL units sold
 *   15–17 = $300/unit × ALL units sold
 *   18–20 = $325/unit × ALL units sold
 *   21+   = $375/unit × ALL units sold
 * Per-deal bonuses: service drive +$200, buy-in +$500
 * Board bonus: manual monthly amount set by management
 */

const SALARY = 3000;

const TIERS = [
  { min: 1,  max: 8,  rate: 0 },
  { min: 9,  max: 11, rate: 125 },
  { min: 12, max: 14, rate: 275 },
  { min: 15, max: 17, rate: 300 },
  { min: 18, max: 20, rate: 325 },
  { min: 21, max: Infinity, rate: 375 },
];

export function getRateForUnits(unitsSold) {
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (unitsSold >= TIERS[i].min) return TIERS[i].rate;
  }
  return 0;
}

export function calcUnitBonus(unitsSold) {
  if (unitsSold <= 8) return 0;
  // Retroactive: rate for the tier reached × ALL units sold (only kicks in above 8)
  const rate = getRateForUnits(unitsSold);
  return unitsSold * rate;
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