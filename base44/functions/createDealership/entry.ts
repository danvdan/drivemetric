import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { secrets } from 'base44:runtime';
import { provisionWorkspace } from '../../shared/provisionWorkspace.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const name = body.name ? String(body.name).trim() : '';
    if (!name) return Response.json({ error: 'Dealership name is required' }, { status: 400 });

    const isAdmin = user.role === 'admin';

    // Non-admins must supply the dealer signup code to self-create a workspace
    // and be promoted. Admins (the app owner) skip the code.
    if (!isAdmin) {
      const validCode = secrets.get('DEALER_SIGNUP_CODE');
      if (!validCode) {
        return Response.json({ error: 'Self-serve dealership signup is not enabled. Contact the app owner.' }, { status: 403 });
      }
      const signupCode = body.signupCode ? String(body.signupCode).trim() : '';
      if (!signupCode || signupCode !== String(validCode).trim()) {
        return Response.json({ error: 'Invalid signup code' }, { status: 403 });
      }
    }

    const { dealership, updates } = await provisionWorkspace(base44, {
      user,
      name,
      brand: body.brand ? String(body.brand).trim() : '',
      city: body.city ? String(body.city).trim() : '',
      province: body.province ? String(body.province).trim() : '',
      managerName: body.managerName ? String(body.managerName).trim() : '',
      plan: 'dealer',
    });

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