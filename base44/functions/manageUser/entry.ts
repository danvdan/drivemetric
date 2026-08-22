import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

/**
 * Platform owner only. Manage all platform users (cross-tenant) via the service role.
 * Actions: list (default), update (role), suspend (revoke dealership access), invite.
 */
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!user.is_platform_owner) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const action = body.action || 'list';

    if (action === 'list') {
      const [users, subs, dealerships] = await Promise.all([
        base44.asServiceRole.entities.User.list('-created_date', 500),
        base44.asServiceRole.entities.Subscription.list('-created_date', 500),
        base44.asServiceRole.entities.Dealership.list('-created_date', 500),
      ]);
      const dealershipName = {};
      for (const d of dealerships) dealershipName[d.id] = d.name;
      const subByUser = {};
      for (const s of subs) if (!subByUser[s.user_id]) subByUser[s.user_id] = s;

      const rows = users.map((u) => ({
        id: u.id,
        email: u.email,
        full_name: u.full_name,
        role: u.role || 'user',
        is_platform_owner: !!u.is_platform_owner,
        salesperson_name: u.salesperson_name || '',
        dealership_id: u.dealership_id || '',
        dealership_name: dealershipName[u.dealership_id] || '',
        created_date: u.created_date,
        plan: subByUser[u.id]?.plan || '',
        subscription_status: subByUser[u.id]?.status || '',
      }));
      return Response.json({ users: rows });
    }

    if (action === 'update') {
      const userId = String(body.userId || '').trim();
      const role = body.role;
      if (!userId) return Response.json({ error: 'userId required' }, { status: 400 });
      if (!['admin', 'user'].includes(role)) return Response.json({ error: 'Invalid role' }, { status: 400 });
      // Never strip the platform-owner flag or touch it here.
      await base44.asServiceRole.entities.User.update(userId, { role });
      return Response.json({ success: true });
    }

    if (action === 'suspend') {
      const userId = String(body.userId || '').trim();
      if (!userId) return Response.json({ error: 'userId required' }, { status: 400 });
      if (userId === user.id) return Response.json({ error: 'You cannot suspend your own account' }, { status: 400 });
      // Revoke dealership access — they keep the login but can no longer see any dealership data.
      await base44.asServiceRole.entities.User.update(userId, {
        dealership_id: null,
        salesperson_name: null,
        role: 'user',
      });
      return Response.json({ success: true });
    }

    if (action === 'invite') {
      const email = String(body.email || '').trim();
      const role = body.role === 'admin' ? 'admin' : 'user';
      if (!email) return Response.json({ error: 'Email required' }, { status: 400 });
      try {
        await base44.users.inviteUser(email, role);
      } catch (e) {
        return Response.json({ error: e?.message || 'Invite failed' }, { status: 400 });
      }
      return Response.json({ success: true });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error('manageUser error', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}