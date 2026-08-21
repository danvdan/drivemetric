/**
 * Shared workspace provisioning used by both the code-gated createDealership
 * function and the Stripe webhook. Creates the Dealership, seeds default
 * settings + pay plan, adds the owner as a TeamMember, and updates the user.
 *
 * @param base44  service-role-capable SDK client
 * @param opts    { user, name, brand, city, province, managerName, plan }
 */
export async function provisionWorkspace(base44, opts) {
  const { user, brand, city, province, managerName } = opts;
  const plan = opts.plan === 'individual' ? 'individual' : 'dealer';
  const name = String(opts.name || '').trim();

  const dealership = await base44.asServiceRole.entities.Dealership.create({
    name,
    brand: brand || null,
    city: city || null,
    province: province || null,
    ownerUserId: user.id,
  });

  await base44.asServiceRole.entities.DealershipSettings.create({
    dealership_id: dealership.id,
    default_daily_call_goal: 20,
    default_daily_appointment_goal: 3,
    default_daily_test_drive_goal: 2,
    default_minimum_daily_score: 60,
    default_monthly_sales_goal: 12,
    checkout_due_time: '18:00',
    reminder_time: '17:00',
    escalation_time: '18:30',
  });

  await base44.asServiceRole.entities.PayPlanConfig.create({
    dealership_id: dealership.id,
    base_salary: 3000,
    tiers_new: [
      { min: 1, max: 7, rate: 300 },
      { min: 8, max: 11, rate: 400 },
      { min: 12, max: null, rate: 500 },
    ],
    tiers_used: [
      { min: 1, max: 7, rate: 200 },
      { min: 8, max: 11, rate: 300 },
      { min: 12, max: null, rate: 400 },
    ],
    service_drive_bonus: 200,
    buy_in_bonus: 500,
    retroactive: true,
  });

  const managerEmail = user.email || '';
  const existingMembers = await base44.asServiceRole.entities.TeamMember.filter({ dealership_id: dealership.id });
  const alreadyMember = existingMembers.find(
    (m) => (m.email || '').toLowerCase() === managerEmail.toLowerCase()
  );
  const displayManagerName =
    (managerName && managerName.trim()) ||
    user.full_name ||
    (managerEmail ? managerEmail.split('@')[0] : (plan === 'individual' ? 'Me' : 'Manager'));

  if (!alreadyMember) {
    await base44.asServiceRole.entities.TeamMember.create({
      dealership_id: dealership.id,
      full_name: displayManagerName,
      email: managerEmail || null,
      role: 'Admin',
      active: true,
    });
  }

  const updates = { dealership_id: dealership.id };
  if (plan === 'dealer') {
    updates.role = 'admin';
  }
  if (!user.salesperson_name) {
    updates.salesperson_name = displayManagerName;
  }
  await base44.asServiceRole.entities.User.update(user.id, updates);

  return { dealership, displayManagerName, updates };
}