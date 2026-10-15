import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

const ALLOWED_ROLES = ['Sales Rep', 'Manager', 'Admin', 'Staff'];

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const actor = await base44.auth.me();
    if (!actor) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (actor.role !== 'admin' || !actor.dealership_id) {
      return Response.json({ error: 'Admin dealership access required' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const fullName = String(body.full_name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const teamRole = ALLOWED_ROLES.includes(body.team_role) ? body.team_role : 'Staff';

    if (!fullName || !email) {
      return Response.json({ error: 'Name and email are required' }, { status: 400 });
    }

    const [members, users] = await Promise.all([
      base44.asServiceRole.entities.TeamMember.list('-created_date', 500),
      base44.asServiceRole.entities.User.list('-created_date', 500),
    ]);

    let member = members.find((m) =>
      m.dealership_id === actor.dealership_id &&
      String(m.email || '').trim().toLowerCase() === email
    ) || null;

    const existingUser = users.find((u) => String(u.email || '').trim().toLowerCase() === email) || null;

    if (existingUser?.dealership_id && existingUser.dealership_id !== actor.dealership_id) {
      return Response.json({
        error: 'This email is already linked to another DriveMetric dealership.',
      }, { status: 409 });
    }

    const memberPayload = {
      dealership_id: actor.dealership_id,
      full_name: fullName,
      email,
      role: teamRole,
      active: true,
      avatar_initials: fullName.split(/\s+/).map((p) => p[0]).join('').toUpperCase().slice(0, 2),
      ...(existingUser?.id ? { user_id: existingUser.id } : {}),
    };

    if (member) {
      member = await base44.asServiceRole.entities.TeamMember.update(member.id, memberPayload);
    } else {
      member = await base44.asServiceRole.entities.TeamMember.create(memberPayload);
    }

    if (existingUser) {
      await base44.asServiceRole.entities.User.update(existingUser.id, {
        dealership_id: actor.dealership_id,
        salesperson_name: fullName,
      });
      return Response.json({
        success: true,
        linked_existing_user: true,
        invited: false,
        member: { id: member.id, full_name: member.full_name, email: member.email, role: member.role, user_id: existingUser.id },
      });
    }

    try {
      await base44.users.inviteUser(email, 'user');
    } catch (e) {
      // The team access record is intentionally kept even if the mail provider
      // fails. The employee can still sign up with this exact email and auto-link.
      return Response.json({
        success: true,
        linked_existing_user: false,
        invited: false,
        invite_warning: e?.message || 'Invite email could not be sent',
        member: { id: member.id, full_name: member.full_name, email: member.email, role: member.role },
      });
    }

    return Response.json({
      success: true,
      linked_existing_user: false,
      invited: true,
      member: { id: member.id, full_name: member.full_name, email: member.email, role: member.role },
    });
  } catch (error) {
    console.error('inviteStaff error:', error?.message);
    return Response.json({ error: error?.message || 'Unable to add staff member' }, { status: 500 });
  }
}
