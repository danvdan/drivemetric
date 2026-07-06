import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const svc = base44.asServiceRole;

    // 1. Merge the two Mike accounts -> "Michael Francis" (matches the TeamMember record)
    const allUsers = await svc.entities.User.list();
    const mikeAccounts = allUsers.filter(u =>
      u.role !== 'admin' && (u.salesperson_name === 'MIKE' || u.salesperson_name === 'mike')
    );
    const mikeMerged = [];
    for (const u of mikeAccounts) {
      await svc.entities.User.update(u.id, { salesperson_name: 'Michael Francis' });
      mikeMerged.push({ email: u.email, old_name: u.salesperson_name, new_name: 'Michael Francis' });
    }

    // 2. Normalize all Mike case variants -> "Michael Francis" in CarSale + EndOfDaySubmission
    const mikeVariants = ['Mike', 'mike', 'MIKE'];
    const carSaleMikeFix = { updated: 0 };
    const subMikeFix = { updated: 0 };
    for (const variant of mikeVariants) {
      const cs = await svc.entities.CarSale.updateMany(
        { salesperson: variant },
        { $set: { salesperson: 'Michael Francis' } }
      );
      carSaleMikeFix.updated += cs.updated || 0;
      const sb = await svc.entities.EndOfDaySubmission.updateMany(
        { salesperson: variant },
        { $set: { salesperson: 'Michael Francis' } }
      );
      subMikeFix.updated += sb.updated || 0;
    }

    // 3. Find non-admin staff missing dealership_id or salesperson_name
    const refreshedUsers = await svc.entities.User.list();
    const staff = refreshedUsers.filter(u => u.role !== 'admin');
    const accessIssues = staff
      .filter(u => !u.dealership_id || !u.salesperson_name)
      .map(u => ({ email: u.email, salesperson_name: u.salesperson_name, dealership_id: u.dealership_id }));

    // 4. Detect unmatched salesperson names (records with no matching user account)
    const staffNames = staff.map(u => u.salesperson_name);
    const allSales = await svc.entities.CarSale.list('-date', 500);
    const allSubs = await svc.entities.EndOfDaySubmission.list('-date', 500);
    const unmatchedSales = [...new Set(allSales.map(s => s.salesperson))].filter(n => n && !staffNames.includes(n));
    const unmatchedSubs = [...new Set(allSubs.map(s => s.salesperson))].filter(n => n && !staffNames.includes(n));

    // 5. Per-staff access report (how many sales + subs each can see)
    const perStaff = staff.map(u => ({
      email: u.email,
      salesperson_name: u.salesperson_name,
      dealership_id: u.dealership_id,
      car_sales_visible: allSales.filter(s => s.salesperson === u.salesperson_name).length,
      submissions_visible: allSubs.filter(s => s.salesperson === u.salesperson_name).length
    }));

    return Response.json({
      mike_accounts_merged: mikeMerged,
      car_sale_mike_normalized: carSaleMikeFix,
      sub_mike_normalized: subMikeFix,
      staff_missing_access: accessIssues,
      unmatched_car_sale_names: unmatchedSales,
      unmatched_submission_names: unmatchedSubs,
      per_staff_report: perStaff
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});