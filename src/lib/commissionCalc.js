/**
 * Commission pay plan — configurable per dealership via PayPlanConfig entity.
 * Defaults match the original hardcoded plan so behavior is preserved
 * until a dealership saves a custom config.
 */

export const DEFAULT_PAY_PLAN = {
  base_salary: 3000,
  tiers: [
    { min: 1, max: 8, rate: 0 },
    { min: 9, max: 11, rate: 125 },
    { min: 12, max: 14, rate: 275 },
    { min: 15, max: 17, rate: 300 },
    { min: 18, max: 20, rate: 325 },
    { min: 21, max: null, rate: 375 },
  ],
  service_drive_bonus: 200,
  buy_in_bonus: 500,
  retroactive: true,
};

export function getRateForUnits(unitsSold, config) {
  const tiers = config?.tiers || DEFAULT_PAY_PLAN.tiers;
  for (let i = tiers.length - 1; i >= 0; i--) {
    if (unitsSold >= tiers[i].min) return tiers[i].rate;
  }
  return 0;
}

export function calcUnitBonus(unitsSold, config) {
  const tiers = config?.tiers || DEFAULT_PAY_PLAN.tiers;
  const retroactive = config?.retroactive !== false;

  if (retroactive) {
    // Retroactive: the rate for the tier reached applies to ALL units sold.
    // Bonus only kicks in once the rep reaches the first tier with a non-zero rate.
    const firstPaidTier = tiers.find((t) => t.rate > 0);
    if (!firstPaidTier || unitsSold < firstPaidTier.min) return 0;
    const rate = getRateForUnits(unitsSold, config);
    return unitsSold * rate;
  }

  // Progressive: each tier's rate applies only to units within that tier band.
  let bonus = 0;
  for (const tier of tiers) {
    if (unitsSold < tier.min) break;
    const tierMax = tier.max == null ? Infinity : tier.max;
    const unitsInTier = Math.min(unitsSold, tierMax) - tier.min + 1;
    if (unitsInTier > 0) bonus += unitsInTier * tier.rate;
  }
  return bonus;
}

export function calcTotalCommission({ unitsSold, serviceDriveSales, buyIns, boardBonus = 0, config }) {
  const cfg = config || DEFAULT_PAY_PLAN;
  const salary = cfg.base_salary ?? DEFAULT_PAY_PLAN.base_salary;
  const unitBonus = calcUnitBonus(unitsSold, cfg);
  const serviceDriveBonus = (serviceDriveSales || 0) * (cfg.service_drive_bonus ?? DEFAULT_PAY_PLAN.service_drive_bonus);
  const buyInBonus = (buyIns || 0) * (cfg.buy_in_bonus ?? DEFAULT_PAY_PLAN.buy_in_bonus);
  return {
    salary,
    unitBonus,
    serviceDriveBonus,
    buyInBonus,
    boardBonus: boardBonus || 0,
    total: salary + unitBonus + serviceDriveBonus + buyInBonus + (boardBonus || 0),
  };
}

export function calcPaceProjection(unitsSold, daysElapsed, totalDaysInMonth) {
  if (daysElapsed === 0) return 0;
  return Math.round((unitsSold / daysElapsed) * totalDaysInMonth);
}