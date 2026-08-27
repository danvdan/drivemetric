import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { localDateString } from '../../shared/localDate.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Authenticate: allow admin users (manual trigger) or scheduled automations
    // passing a valid secret via function_args.
    const user = await base44.auth.me().catch(() => null);
    const body = await req.json().catch(() => ({}));
    const args = body.args || {};
    const isAdmin = user && user.role === 'admin';
    const validSecret = args.secret && Deno.env.get("REMINDER_API_KEY") &&
      args.secret === Deno.env.get("REMINDER_API_KEY");

    if (!isAdmin && !validSecret) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Today's date in the dealership/user timezone (America/Edmonton).
    const today = localDateString();

    const { time_label } = body;

    // Scope to a single dealership to prevent cross-tenant roster enumeration.
    // Admins are restricted to their own dealership; only the scheduled
    // automation (valid secret) may supply a target dealership_id.
    let dealership_id;
    if (validSecret) {
      dealership_id = body.dealership_id || null;
    } else {
      dealership_id = user.dealership_id || null;
      if (!dealership_id) {
        return Response.json({ error: 'No dealership associated with this account' }, { status: 403 });
      }
    }

    // Fetch active team members (optionally filtered by dealership)
    const allMembers = await base44.asServiceRole.entities.TeamMember.list();
    const members = allMembers.filter((m) =>
      m.active !== false &&
      m.role !== "Manager" &&
      m.role !== "Admin" &&
      (!dealership_id || m.dealership_id === dealership_id)
    );

    if (members.length === 0) {
      return Response.json({ message: "No active sales reps found.", sent: 0 });
    }

    // Fetch today's submissions and days off
    const [submissions, daysOff] = await Promise.all([
      base44.asServiceRole.entities.EndOfDaySubmission.filter({ date: today }),
      base44.asServiceRole.entities.DayOff.filter({ date: today }),
    ]);

    const submittedNames = new Set(submissions.map((s) => s.salesperson));
    const offNames = new Set(daysOff.map((d) => d.salesperson));

    // Also check day_off_default for today's day of week
    const dayName = new Intl.DateTimeFormat("en-US", { timeZone: "America/Edmonton", weekday: "long" }).format(new Date());

    const missing = members.filter((m) => {
      const isOff = offNames.has(m.full_name) || (m.day_off_default || []).includes(dayName);
      return !submittedNames.has(m.full_name) && !isOff;
    });

    if (missing.length === 0) {
      return Response.json({ message: "Everyone has submitted. No reminders needed.", sent: 0 });
    }

    // Fetch all users to get emails for missing salespeople
    const allUsers = await base44.asServiceRole.entities.User.list();
    // Key by dealership|name so same-named reps at different dealerships don't collide.
    const userEmailMap = {};
    for (const u of allUsers) {
      if (u.salesperson_name && u.dealership_id) userEmailMap[`${u.dealership_id}|${u.salesperson_name}`] = u.email;
    }

    const label = time_label || "end of day";
    let sent = 0;
    const noEmail = [];

    for (const member of missing) {
      const email = member.email || userEmailMap[`${member.dealership_id}|${member.full_name}`];
      if (!email) {
        noEmail.push(member.full_name);
        continue;
      }

      try {
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: email,
          from_name: "DailyCheckout",
          subject: `⏰ Reminder: Complete your Daily Checkout (${label})`,
          body: `Hi ${member.full_name},\n\nThis is a friendly reminder that you haven't completed your Daily Checkout for today (${today}).\n\nPlease log in and submit your end-of-day checkout as soon as possible.\n\nThanks,\nYour Manager`,
        });

        // Log the reminder
        await base44.asServiceRole.entities.ReminderLog.create({
          dealership_id: member.dealership_id,
          team_member_name: member.full_name,
          date: today,
          reminder_type: label.includes("escalat") ? "escalation" : "first_reminder",
          status: "sent",
          sent_to: email,
        });

        sent++;
      } catch (emailErr) {
        // Email failed (e.g. recipient not registered in app) — log and continue
        noEmail.push(member.full_name);
        await base44.asServiceRole.entities.ReminderLog.create({
          dealership_id: member.dealership_id,
          team_member_name: member.full_name,
          date: today,
          reminder_type: label.includes("escalat") ? "escalation" : "first_reminder",
          status: "failed",
          sent_to: email,
        }).catch(() => {});
      }
    }

    return Response.json({
      message: `Reminders sent to ${sent} rep(s).`,
      sent,
      missing: missing.map((m) => m.full_name),
      noEmail,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});