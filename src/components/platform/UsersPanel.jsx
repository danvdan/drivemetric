import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, UserPlus, Pencil } from "lucide-react";
import UserEditModal from "@/components/platform/UserEditModal";

const ROLE_STYLE = {
  owner: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
  admin: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  user: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

export default function UsersPanel() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState(null);
  const [inviting, setInviting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await base44.functions.invoke("manageUser", { action: "list" });
      setUsers((res?.data || res)?.users || []);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = users.filter(
    (u) =>
      (u.email || "").toLowerCase().includes(q.toLowerCase()) ||
      (u.full_name || "").toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold dark:text-white">
          Users <span className="text-slate-400 font-normal">({users.length})</span>
        </h2>
        <Button size="sm" onClick={() => setInviting(true)}>
          <UserPlus className="w-4 h-4" /> Invite
        </Button>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <Input className="pl-9" placeholder="Search by name or email…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="divide-y dark:divide-slate-800">
          {filtered.map((u) => (
            <div key={u.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-sm dark:text-white truncate">{u.full_name || u.email}</div>
                <div className="text-xs text-slate-400 truncate">
                  {u.email}
                  {u.dealership_name ? ` · ${u.dealership_name}` : ""}
                </div>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${ROLE_STYLE[u.is_platform_owner ? "owner" : u.role]}`}>
                {u.is_platform_owner ? "owner" : u.role}
              </span>
              {u.subscription_status && (
                <span className="text-[10px] text-slate-400 hidden sm:inline">{u.plan} · {u.subscription_status}</span>
              )}
              <Button variant="ghost" size="icon" onClick={() => setEditing(u)}>
                <Pencil className="w-4 h-4" />
              </Button>
            </div>
          ))}
          {!loading && !filtered.length && <div className="p-6 text-sm text-slate-400 text-center">No users found.</div>}
          {loading && (
            <div className="p-6 text-center">
              <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin mx-auto" />
            </div>
          )}
        </div>
      </Card>

      {editing && <UserEditModal user={editing} onClose={() => setEditing(null)} onSaved={load} />}
      {inviting && <UserEditModal invite onClose={() => setInviting(false)} onSaved={load} />}
    </div>
  );
}