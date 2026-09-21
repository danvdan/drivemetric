export function normalizeRepName(name) {
  return (name || "").toLowerCase().trim();
}

export function repIdentityKey(recordOrName) {
  if (typeof recordOrName === "object" && recordOrName?.user_id) {
    return `u:${recordOrName.user_id}`;
  }
  const name = typeof recordOrName === "string"
    ? recordOrName
    : (recordOrName?.salesperson || recordOrName?.full_name || "");
  return `n:${normalizeRepName(name)}`;
}

export function recordsForMember(records = [], member) {
  if (member?.user_id) return records.filter((record) => record.user_id === member.user_id);
  const fullName = normalizeRepName(member?.full_name);
  if (!fullName) return [];
  return records.filter((record) => normalizeRepName(record.salesperson) === fullName);
}

export function recordBelongsToUser(record, userId) {
  return !!userId && record?.user_id === userId;
}
