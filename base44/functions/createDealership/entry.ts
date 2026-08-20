import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { secrets } from 'base44:runtime';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const name = body.name ? String(body.name).trim() : '';
    const brand = body.brand ? String(body.brand).trim() : null;
    const city = body.city ? String(body.city).trim() : null;
    const province = body.province ? String(body.province).trim() : null;
    const managerName = body.managerName ? String(body.managerName).trim() : '';
    const signupCode = body.signupCode ? String(body.signupCode).trim() : '';

    if (!name) return Response.json({ error: 'Dealership name is required' }, { status: 400 });

    const isAdmin = user.role === 'admin';

    // Non-admins must supply the dealer signup code to self-create a workspace
    // and be promoted. Admins (the app owner) skip the code.
    if (!isAdmin) {
      const validCode = secrets.get('DEALER_SIGNUP_CODE');
      if (!validCode) {
        return Response.json({ error: 'Self-serve dealership signup is not enabled. Contact the app owner.' }, { status: 403 });
      }
      if (!signupCode || signupCode !== String(validCode).trim()) {
        return Response.json({ error: 'Invalid signup code' }, { status: 403 });
      }
    }

    // 1. Create the dealership
    const dealership = await base44.asServiceRole.entities.Dealership.create({
      name,
      brand,
      city,
      province,
      ownerUserId: user.id,
    });

    // 2. Seed default dealership settings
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

    // 3. Seed a default pay plan config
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

    // 4. Create a TeamMember roster row for the manager (if not already present by email)
    const managerEmail = user.email || '';
    const existingMembers = await base44.asServiceRole.entities.TeamMember.filter({ dealership_id: dealership.id });
    const alreadyMember = existingMembers.find(
      (m) => (m.email || '').toLowerCase() === managerEmail.toLowerCase()
    );
    const displayManagerName = managerName || user.full_name || (managerEmail ? managerEmail.split('@')[0] : 'Manager');
    if (!alreadyMember) {
      await base44.asServiceRole.entities.TeamMember.create({
        dealership_id: dealership.id,
        full_name: displayManagerName,
        email: managerEmail || null,
        role: 'Admin',
        active: true,
      });
    }

    // 5. Promote non-admin to admin and set dealership + salesperson name
    const updates = { dealership_id: dealership.id };
    if (!isAdmin) {
      updates.role = 'admin';
      updates.salesperson_name = displayManagerName;
    } else if (!user.salesperson_name) {
      updates.salesperson_name = displayManagerName;
    }
    await base44.asServiceRole.entities.User.update(user.id, updates);

    return Response.json({
      success: true,
      dealership,
      user: {
        dealership_id: dealership.id,
        role: updates.role || user.role,
        salesperson_name: updates.salesperson_name || user.salesperson_name,
      },
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}