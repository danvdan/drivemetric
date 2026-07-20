import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';

/**
 * Admin-only: updates a user's salesperson_name (and optionally dealership_id).
 * Fixes cases where a user was linked to the wrong team member during onboarding.
 *
 * Body: { userId: string, salespersonName: string }
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json();
    const userId = body.userId ? String(body.userId).trim() : null;
    const salespersonName = body.salespersonName ? String(body.salespersonName).trim() : null;

    if (!userId || !salespersonName) {
      return Response.json({ error: 'userId and salespersonName are required' }, { status: 400 });
    }

    const updated = await base44.asServiceRole.entities.User.update(userId, {
      salesperson_name: salespersonName,
    });

    return Response.json({
      success: true,
      user: {
        id: updated.id,
        email: updated.email,
        full_name: updated.full_name,
        salesperson_name: updated.salesperson_name,
      },
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});