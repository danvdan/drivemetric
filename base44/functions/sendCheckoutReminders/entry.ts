import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

const SALESPEOPLE = ["CJ", "Ryan", "Kamal", "Mike", "Ghanim", "Emily", "Arkadii", "Keara", "Braiden"];

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Get today's date in Mountain Time (UTC-6 standard / UTC-7 daylight)
    const now = new Date();
    const todayMT = new Date(now.toLocaleString("en-US", { timeZone: "America/Edmonton" }));
    const today = todayMT.toISOString().split("T")[0];

    // Fetch today's submissions and days off
    const [submissions, daysOff] = await Promise.all([
      base44.asServiceRole.entities.EndOfDaySubmission.filter({ date: today }),
      base44.asServiceRole.entities.DayOff.filter({ date: today }),
    ]);

    const submittedNames = new Set(submissions.map((s) => s.salesperson));
    const offNames = new Set(daysOff.map((d) => d.salesperson));

    // Find salespeople who haven't submitted and aren't off
    const missing = SALESPEOPLE.filter((name) => !submittedNames.has(name) && !offNames.has(name));

    if (missing.length === 0) {
      return Response.json({ message: "Everyone has submitted. No reminders needed.", sent: 0 });
    }

    // Fetch all users to get emails for missing salespeople
    const allUsers = await base44.asServiceRole.entities.User.list();
    const userMap = {};
    for (const u of allUsers) {
      if (u.salesperson_name) {
        userMap[u.salesperson_name] = u;
      }
    }

    const { time_label } = await req.json().catch(() => ({ time_label: "end of day" }));

    let sent = 0;
    const noEmail = [];

    for (const name of missing) {
      const user = userMap[name];
      if (!user?.email) {
        noEmail.push(name);
        continue;
      }

      await base44.asServiceRole.integrations.Core.SendEmail({
        to: user.email,
        from_name: "DailyCheckout",
        subject: `⏰ Reminder: Complete your Daily Checkout (${time_label})`,
        body: `Hi ${name},\n\nThis is a friendly reminder that you haven't completed your Daily Checkout for today (${today}).\n\nPlease log in and submit your end-of-day checkout as soon as possible.\n\nThanks,\nYour Manager`,
      });
      sent++;
    }

    return Response.json({
      message: `Reminders sent to ${sent} salesperson(s).`,
      sent,
      missing,
      noEmail,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});