import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { Navigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users } from "lucide-react";
import TeamMemberRow from "@/components/team/TeamMemberRow";
import InviteUserModal from "@/components/team/InviteUserModal";

export default function TeamManagement() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showInvite, setShowInvite] = useState(false);

  const dealershipId = user?.dealership_id;

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["teamUsers"],
    queryFn: () => base44.entities.User.list(),
  });

  // Filter to only users in this dealership (or no dealership yet — pending)
  const teamMembers = users.filter(
    (u) => u.dealership_id === dealershipId || (!u.dealership_id && u.role !== "admin")
  );

  const handleRefresh = () => queryClient.invalidateQueries({ queryKey: ["teamUsers"] });

  if (user?.role !== "admin") return <Navigate to="/" replace />;

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="bg-black text-white rounded-2xl p-6 shadow-lg flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <Users className="w-8 h-8" />
          <div>
            <h1 className="text-2xl font-black">Team Management</h1>
            <p className="text-slate-300 text-sm">{teamMembers.length} member{teamMembers.length !== 1 ? "s" : ""}</p>
          </div>
        </div>
        <Button
          className="bg-white text-black hover:bg-slate-100 font-bold"
          onClick={() => setShowInvite(true)}
        >
          + Invite Staff
        </Button>
      </div>

      {/* Member list */}
      {isLoading ? (
        <div className="text-center py-12 text-slate-400">Loading team...</div>
      ) : teamMembers.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-slate-400">
            <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="font-semibold">No staff yet.</p>
            <p className="text-sm mt-1">Invite your first team member above.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {teamMembers.map((member) => (
            <TeamMemberRow
              key={member.id}
              member={member}
              dealershipId={dealershipId}
              onUpdated={handleRefresh}
            />
          ))}
        </div>
      )}

      {showInvite && (
        <InviteUserModal onClose={() => setShowInvite(false)} onInvited={handleRefresh} />
      )}
    </div>
  );
}