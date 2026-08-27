import { createClientFromRequest } from 'npm:@base44/sdk@0.8.39';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Fetch the user's insight by user_id (service role bypasses RLS)
    let insights = [];
    if (user.id) {
      insights = await base44.asServiceRole.entities.SalespersonInsight.filter(
        { user_id: user.id },
        '-generatedDate',
        5
      );
    }

    // Fallback: try by salesperson_name (case-insensitive via list + filter)
    let result = insights[0];
    if (!result && user.salesperson_name) {
      const all = await base44.asServiceRole.entities.SalespersonInsight.list('-generatedDate', 30);
      const lower = user.salesperson_name.toLowerCase().trim();
      const firstName = lower.split(' ')[0];
      result = all.find(i => {
        if (user.dealership_id && i.dealership_id !== user.dealership_id) return false;
        const sp = (i.salesperson || '').toLowerCase().trim();
        return sp === lower || sp === firstName;
      });
    }

    return Response.json({ insight: result || null });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});