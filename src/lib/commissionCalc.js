/**
 * Commission pay plan — configurable per dealership via PayPlanConfig entity.
 * Supports separate tier structures for New and Used vehicle sales.
 * Defaults match the original hardcoded plan so behavior is preserved
 * until a dealership saves a custom config.
 */

export const DEFAULT_TIERS = [
  { min: 1, max: 8, rate: 0 },
  { min: 9, max: 11, rate: 125 },
  { min: 12, max: 14, rate: 275 },
  { min: 15, max: 17, rate: 300 },
  { min: 18, max: 20, rate: 325 },
  { min: 21, max: null, rate: 375 },
];

export const DEFAULT_PAY_PLAN = {
  base_salary: 3000,
  tiers_new: DEFAULT_TIERS,
  tiers_used: DEFAULT_TIERS,
  service_drive_bonus: 200,
  buy_in_bonus: 500,
  retroactive: true,
};

/** Resolve the effective tiers for a sale type, falling back to legacy `tiers` then defaults. */
function getTiers(config, type) {
  if (!config) return DEFAULT_TIERS;
  return config[`tiers_${type}`] || config.tiers || DEFAULT_TIERS;
}

export function getRateForUnits(unitsSold, tiers) {
  const t = tiers || DEFAULT_TIERS;
  for (let i = t.length - 1; i >= 0; i--) {
    if (unitsSold >= t[i].min) return t[i].rate;
  }
  return 0;
}

export function calcUnitBonus(unitsSold, tiers, retroactive) {
  const t = tiers || DEFAULT_TIERS;
  const retro = retroactive !== false;

  if (retro) {
    // Retroactive: the rate for the tier reached applies to ALL units sold.
    // Bonus only kicks in once the rep reaches the first tier with a non-zero rate.
    const firstPaidTier = t.find((tier) => tier.rate > 0);
    if (!firstPaidTier || unitsSold < firstPaidTier.min) return 0;
    const rate = getRateForUnits(unitsSold, t);
    return unitsSold * rate;
  }

  // Progressive: each tier's rate applies only to units within that tier band.
  let bonus = 0;
  for (const tier of t) {
    if (unitsSold < tier.min) break;
    const tierMax = tier.max == null ? Infinity : tier.max;
    const unitsInTier = Math.min(unitsSold, tierMax) - tier.min + 1;
    if (unitsInTier > 0) bonus += unitsInTier * tier.rate;
  }
  return bonus;
}

export function calcTotalCommission({ newUnits = 0, usedUnits = 0, serviceDriveSales, buyIns, boardBonus = 0, config }) {
  const cfg = config || DEFAULT_PAY_PLAN;
  const salary = cfg.base_salary ?? DEFAULT_PAY_PLAN.base_salary;
  const retroactive = cfg.retroactive !== false;

  const tiersNew = getTiers(cfg, "new");
  const tiersUsed = getTiers(cfg, "used");

  const newUnitBonus = calcUnitBonus(newUnits, tiersNew, retroactive);
  const usedUnitBonus = calcUnitBonus(usedUnits, tiersUsed, retroactive);
  const unitBonus = newUnitBonus + usedUnitBonus;

  const serviceDriveBonus = (serviceDriveSales || 0) * (cfg.service_drive_bonus ?? DEFAULT_PAY_PLAN.service_drive_bonus);
  const buyInBonus = (buyIns || 0) * (cfg.buy_in_bonus ?? DEFAULT_PAY_PLAN.buy_in_bonus);

  return {
    salary,
    unitBonus,
    newUnitBonus,
    usedUnitBonus,
    newRate: getRateForUnits(newUnits, tiersNew),
    usedRate: getRateForUnits(usedUnits, tiersUsed),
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