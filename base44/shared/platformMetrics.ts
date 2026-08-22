/**
 * Shared platform-wide metrics aggregation. Used by both getPlatformMetrics
 * (dashboard load) and analyzePlatform (AI analysis) so the two stay in sync.
 * Runs against the service role to read across ALL dealerships/users/subscriptions.
 *
 * @param base44  service-role-capable SDK client
 */
export async function gatherPlatformMetrics(base44) {
  const [users, subs, dealerships, submissions] = await Promise.all([
    base44.asServiceRole.entities.User.list('-created_date', 500),
    base44.asServiceRole.entities.Subscription.list('-created_date', 500),
    base44.asServiceRole.entities.Dealership.list('-created_date', 500),
    base44.asServiceRole.entities.EndOfDaySubmission.list('-date', 500),
  ]);

  const now = Date.now();
  const day = 86400000;
  const cutoff7 = now - 7 * day;
  const cutoff30 = now - 30 * day;
  const cutoff14Str = new Date(now - 14 * day).toISOString().split('T')[0];

  const activeSubs = subs.filter((s) => s.status === 'active' || s.status === 'trialing');
  const dealerSubs = activeSubs.filter((s) => s.plan === 'dealer');
  const individualSubs = activeSubs.filter((s) => s.plan === 'individual');
  const mrr = dealerSubs.length * 199 + individualSubs.length * 29;

  const newSignups7 = users.filter((u) => new Date(u.created_date).getTime() >= cutoff7).length;
  const newSignups30 = users.filter((u) => new Date(u.created_date).getTime() >= cutoff30).length;

  const roleCounts = { owner: 0, admin: 0, user: 0 };
  for (const u of users) {
    const r = u.is_platform_owner ? 'owner' : (u.role || 'user');
    roleCounts[r] = (roleCounts[r] || 0) + 1;
  }

  const userById = {};
  for (const u of users) userById[u.id] = u;

  const dealershipMap = {};
  for (const d of dealerships) {
    dealershipMap[d.id] = {
      id: d.id,
      name: d.name,
      brand: d.brand || '',
      ownerEmail: userById[d.ownerUserId]?.email || '',
      members: 0,
      subsActive: 0,
      subStatus: 'none',
      lastActivity: null,
      submissions14d: 0,
    };
  }
  for (const s of submissions) {
    const did = s.dealership_id;
    if (!did || !dealershipMap[did]) continue;
    const d = dealershipMap[did];
    if (s.date && s.date > (d.lastActivity || '')) d.lastActivity = s.date;
    if (s.date && s.date >= cutoff14Str) d.submissions14d++;
  }
  for (const s of subs) {
    const did = s.dealership_id;
    if (!did || !dealershipMap[did]) continue;
    if (s.status === 'active' || s.status === 'trialing') dealershipMap[did].subsActive++;
    dealershipMap[did].subStatus = s.status;
  }

  const churnSignals = [];
  for (const d of Object.values(dealershipMap)) {
    if (d.subStatus === 'past_due') {
      churnSignals.push({ name: d.name, reason: 'Subscription past due' });
    } else if (d.subsActive > 0 && d.submissions14d < 2) {
      churnSignals.push({ name: d.name, reason: `Only ${d.submissions14d} checkouts in last 14 days` });
    }
  }

  const recentSubscriptions = subs.slice(0, 12).map((s) => ({
    plan: s.plan,
    status: s.status,
    periodEnd: s.current_period_end || '',
    user: userById[s.user_id]?.email || userById[s.user_id]?.salesperson_name || '',
  }));

  const totalSubmissions30d = submissions.filter((s) => {
    const t = new Date(s.date || s.created_date).getTime();
    return t >= cutoff30;
  }).length;

  return {
    totals: {
      users: users.length,
      dealerships: dealerships.length,
      activeSubscriptions: activeSubs.length,
      mrr,
      dealerSubs: dealerSubs.length,
      individualSubs: individualSubs.length,
      newSignups7,
      newSignups30,
      totalSubmissions30d,
      pastDue: subs.filter((s) => s.status === 'past_due').length,
    },
    roleCounts,
    dealerships: Object.values(dealershipMap).sort((a, b) =>
      (b.lastActivity || '').localeCompare(a.lastActivity || '')
    ),
    recentSubscriptions,
    churnSignals,
  };
}