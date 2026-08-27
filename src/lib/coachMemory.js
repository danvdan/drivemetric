// Utilities for the persistent DriveMetric AI coaching memory.

// Build a compact, LLM-friendly context string from recent CoachMemory records.
// Prioritizes the last 7-14 days. Kept short to avoid dumping unlimited history.
export function formatMemoryContext(memories = []) {
  if (!memories || memories.length === 0) return "";
  const now = new Date();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 14);
  const cutoffStr = cutoff.toISOString().split("T")[0];

  const recent = memories
    .filter(m => (m.coaching_date || m.created_date || "") >= cutoffStr)
    .sort((a, b) => (b.coaching_date || "").localeCompare(a.coaching_date || ""));

  if (recent.length === 0) return "";

  const active = recent.filter(m => m.active !== false && (m.result_status || "pending") === "pending");
  const resolved = recent.filter(m => m.result_status && m.result_status !== "pending");
  const wins = recent.filter(m => m.memory_type === "win" || m.result_status === "achieved");
  const weaknesses = recent.filter(m => m.memory_type === "recurring_weakness");

  const lines = [];
  if (active.length) {
    lines.push("ACTIVE COACHING COMMITMENTS (not yet measured):");
    active.slice(0, 5).forEach(m => {
      let line = `- ${m.commitment}`;
      if (m.target_value) line += ` (target ${m.target_value} ${m.target_metric || ""})`;
      if (m.due_date) line += ` due ${m.due_date}`;
      lines.push(line);
    });
  }
  if (resolved.length) {
    lines.push("RECENT COMMITMENT RESULTS:");
    resolved.slice(0, 6).forEach(m => {
      let line = `- ${m.commitment}: ${m.result_status}`;
      if (m.result_value != null) line += ` (${m.result_value} ${m.target_metric || ""})`;
      lines.push(line);
    });
  }
  if (weaknesses.length) {
    lines.push("RECURRING WEAKNESSES:");
    weaknesses.slice(0, 3).forEach(m => lines.push(`- ${m.commitment}`));
  }
  if (wins.length) {
    lines.push("RECENT WINS:");
    wins.slice(0, 3).forEach(m => lines.push(`- ${m.commitment}`));
  }
  return lines.join("\n");
}

// Best-effort metric inference from a commitment sentence (used when the LLM
// does not return an explicit target_metric).
export function inferMetric(text = "") {
  const t = (text || "").toLowerCase();
  if (/appointment|appt/.test(t)) return "appointments";
  if (/test drive|test-drive/.test(t)) return "test_drives";
  if (/hot customer|follow up|follow-up|followup/.test(t)) return "hot_followups";
  if (/sold|sale a car|sell a car|delivery/.test(t)) return "sold";
  if (/call|dial/.test(t)) return "calls";
  return "other";
}

// Infer a numeric target from a commitment sentence (e.g. "make 25 calls" -> 25).
export function inferTargetValue(text = "") {
  const m = (text || "").match(/(\d+)/);
  return m ? parseInt(m[1], 10) : null;
}

// Infer a due date (YYYY-MM-DD) from phrases like "tomorrow", "before lunch", "today".
export function inferDueDate(text = "", todayStr = "") {
  const t = (text || "").toLowerCase();
  if (!todayStr) todayStr = new Date().toISOString().split("T")[0];
  const base = new Date(todayStr);
  if (/tomorrow/.test(t)) {
    base.setDate(base.getDate() + 1);
    return base.toISOString().split("T")[0];
  }
  if (/today|before lunch|before noon|this (afternoon|morning|evening)/.test(t)) {
    return todayStr;
  }
  return todayStr; // default due = today if no explicit date
}