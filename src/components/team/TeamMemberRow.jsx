import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Pencil, UserX, UserCheck } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { ToastAction } from "@/components/ui/toast";

export default function TeamMemberRow({ member, dealershipId, onUpdated, onEdit }) {
  const { toast } = useToast();

  const handleToggleActive = async () => {
    const wasActive = member.active !== false;
    await base44.entities.TeamMember.update(member.id, { active: !wasActive });
    toast({
      title: wasActive ? "Deactivated" : "Reactivated",
      description: member.full_name,
      action: (
        <ToastAction
          altText="Undo"
          onClick={async () => {
            await base44.entities.TeamMember.update(member.id, { active: wasActive });
            onUpdated();
          }}
        >
          Undo
        </ToastAction>
      ),
    });
    onUpdated();
  };

  const initials = member.avatar_initials ||
    member.full_name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  const goalParts = [];
  if (member.daily_call_goal) goalParts.push(`${member.daily_call_goal} calls`);
  if (member.daily_appointment_goal) goalParts.push(`${member.daily_appointment_goal} appts`);
  if (member.monthly_sales_goal) goalParts.push(`${member.monthly_sales_goal} units/mo`);

  return (
    <Card>
      <CardContent className="py-3 px-4 flex items-center gap-3 flex-wrap">
        {/* Avatar */}
        <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${member.active !== false ? "bg-slate-800 text-white" : "bg-slate-200 text-slate-400"}`}>
          {initials}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm text-slate-900">{member.full_name}</span>
            <Badge variant="outline" className={`text-xs ${member.active !== false ? "text-green-600 border-green-300 bg-green-50" : "text-slate-400 border-slate-200 bg-slate-50"}`}>
              {member.role || "Sales Rep"}
            </Badge>
            {member.active !== false && (
              <Badge variant="outline" className={`text-xs ${member.user_id ? "text-blue-600 border-blue-200 bg-blue-50" : "text-amber-700 border-amber-300 bg-amber-50"}`}>
                {member.user_id ? "Account Linked" : "Needs Account Link"}
              </Badge>
            )}
          </div>
          {goalParts.length > 0 && (
            <div className="text-xs text-slate-400 mt-0.5">{goalParts.join(" · ")}</div>
          )}
          {member.email && (
            <div className="text-xs text-slate-400 truncate">{member.email}</div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button variant="outline" size="sm" onClick={onEdit} className="gap-1 h-8">
            <Pencil className="w-3.5 h-3.5" /> Edit
          </Button>
          <button
            onClick={handleToggleActive}
            className={`transition-colors ${member.active !== false ? "text-slate-300 hover:text-red-500" : "text-slate-300 hover:text-green-600"}`}
            title={member.active !== false ? "Deactivate" : "Reactivate"}
          >
            {member.active !== false ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
          </button>
        </div>
      </CardContent>
    </Card>
  );
}