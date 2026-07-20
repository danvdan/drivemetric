import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';

/**
 * AI-powered duplicate detector for dealership teams.
 * Scans all TeamMember records + User accounts, sends them to an LLM
 * that identifies likely duplicate identities (name variations, multiple emails,
 * mislinked accounts) and returns groups with a suggested canonical name.
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const svc = base44.asServiceRole;
    const dealershipId = user.dealership_id;

    // Gather all identities: team members + user accounts
    const teamMembers = await svc.entities.TeamMember.filter({ dealership_id: dealershipId });
    const allUsers = await svc.entities.User.list();

    const identities = [];

    for (const tm of teamMembers) {
      identities.push({
        record_id: tm.id,
        source: 'team_member',
        name: tm.full_name || '',
        email: tm.email || '',
        role: tm.role || '',
        active: tm.active !== false,
      });
    }

    for (const u of allUsers) {
      if (u.role === 'admin' && !u.salesperson_name) continue;
      identities.push({
        record_id: u.id,
        source: 'user_account',
        name: u.full_name || u.salesperson_name || '',
        email: u.email || '',
        salesperson_name: u.salesperson_name || '',
        role: u.role || '',
      });
    }

    if (identities.length === 0) {
      return Response.json({ clean: true, duplicate_groups: [], message: 'No team records found.' });
    }

    const prompt = `You are an AI team manager for a car dealership. Analyze the following list of team member records and user accounts. Your job is to find DUPLICATES — records that likely refer to the same real person.

Common duplicate patterns to watch for:
- Same name, different capitalization ("Dan Voicey" vs "dan voicey" vs "DAN VOICEY")
- Same person, different emails (danvoicey@hotmail.com vs dan.voicey@gmail.com)
- Nickname vs full name ("Mike" vs "Michael Francis")
- Same email prefix, different domain
- A user account whose salesperson_name doesn't match their real name (mislinked — e.g., user "dan voicey" has salesperson_name "John")
- Same person appearing as both a TeamMember and a User with slightly different names

Return ONLY groups where you are confident the records refer to the same person. If no duplicates, return clean: true.

For each group, pick the BEST canonical name (properly capitalized, most complete version).

Records to analyze:
${JSON.stringify(identities, null, 2)}`;

    const result = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: 'object',
        properties: {
          clean: { type: 'boolean' },
          duplicate_groups: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                canonical_name: { type: 'string', description: 'The recommended primary name, properly capitalized' },
                confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
                reasoning: { type: 'string', description: 'Why these records likely refer to the same person' },
                records: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      record_id: { type: 'string' },
                      source: { type: 'string' },
                      name: { type: 'string' },
                      email: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});