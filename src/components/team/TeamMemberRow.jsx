import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Check, X, Pencil, UserCheck, UserX } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export default function TeamMemberRow({ member, dealershipId, onUpdated }) {
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(member.salesperson_name || "");
  const [saving, setSaving] = useState(false);

  const isLinked = member.dealership_id === dealershipId;
  const isPending = !member.dealership_id;

  const handleSave = async () => {
    setSaving(true);
    try {
      await base44.entities.User.update(member.id, {
        salesperson_name: name,
        dealership_id: dealershipId,
      });
      toast({ title: "Updated!", description: `${member.full_name} has been updated.` });
      setEditing(false);
      onUpdated();
    } finally {
      setSaving(false);
    }
  };

  const handleLink = async () => {
    setSaving(true);
    try {
      await base44.entities.User.update(member.id, { dealership_id: dealershipId });
      toast({ title: "Linked!", description: `${member.full_name} added to your dealership.` });
      onUpdated();
    } finally {
      setSaving(false);
    }
  };

  const handleUnlink = async () => {
    setSaving(true);
    try {
      await base44.entities.User.update(member.id, { dealership_id: null });
      toast({ title: "Removed", description: `${member.full_name} removed from your dealership.` });
      onUpdated();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardContent className="py-3 px-4 flex items-center gap-3 flex-wrap">
        {/* Avatar */}
        <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold text-sm flex-shrink-0">
          {(member.full_name || "?")[0].toUpperCase()}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm text-slate-900 truncate">{member.full_name || "No name"}</span>
            <span className="text-xs text-slate-400 truncate">{member.email}</span>
            {isPending && <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50 text-xs">Pending</Badge>}
            {isLinked && !isPending && <Badge variant="outline" className="text-green-600 border-green-300 bg-green-50 text-xs">Active</Badge>}
          </div>
          {editing ? (
            <div className="flex items-center gap-2 mt-1">
              <Input
                className="h-7 text-xs w-40"
                placeholder="Salesperson name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button onClick={handleSave} disabled={saving} className="text-green-600 hover:text-green-800">
                <Check className="w-4 h-4" />
              </button>
              <button onClick={() => setEditing(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="text-xs text-slate-500 mt-0.5">
              Sales name: <span className="font-semibold text-slate-700">{member.salesperson_name || "—"}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {!editing && (
            <button
              onClick={() => { setName(member.salesperson_name || ""); setEditing(true); }}
              className="text-slate-400 hover:text-slate-700"
              title="Edit name"
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}
          {isPending && (
            <Button size="sm" className="h-7 text-xs bg-black text-white" onClick={handleLink} disabled={saving}>
              <UserCheck className="w-3 h-3 mr-1" /> Link
            </Button>
          )}
          {isLinked && (
            <button
              onClick={handleUnlink}
              disabled={saving}
              className="text-slate-300 hover:text-red-500 transition-colors"
              title="Remove from dealership"
            >
              <UserX className="w-4 h-4" />
            </button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}