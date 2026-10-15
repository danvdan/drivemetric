import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { Navigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Plus, Settings } from "lucide-react";
import TeamMemberRow from "@/components/team/TeamMemberRow";
import InviteUserModal from "@/components/team/InviteUserModal";
import TeamMemberModal from "@/components/team/TeamMemberModal";
import DealershipSettingsModal from "@/components/team/DealershipSettingsModal";
import DuplicateManager from "@/components/team/DuplicateManager";

export default function TeamManagement() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showInvite, setShowInvite] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [showAddMember, setShowAddMember] = useState(false);

  const dealershipId = user?.dealership_id;

  const { data: members = [], isLoading } = useQuery({
    queryKey: ["teamMembers", dealershipId],
    queryFn: async () => {
      if (!dealershipId) return [];
      return base44.entities.TeamMember.filter({ dealership_id: dealershipId });
    },
    enabled: !!dealershipId,
  });

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["teamMembers", dealershipId] });
  };

  if (user?.role !== "admin") return <Navigate to="/" replace />;

  const activeMembers = members.filter((m) => m.active !== false);
  const inactiveMembers = members.filter((m) => m.active === false);

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="bg-black text-white rounded-2xl p-6 shadow-lg flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <Users className="w-8 h-8" />
          <div>
            <h1 className="text-2xl font-black">Team Management</h1>
            <p className="text-slate-300 text-sm">{activeMembers.length} active team member{activeMembers.length !== 1 ? "s" : ""}</p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            className="border-white/30 text-white hover:bg-white/10 gap-2"
            onClick={() => setShowSettings(true)}
          >
            <Settings className="w-4 h-4" /> Dealership Standards
          </Button>
          <Button
            className="bg-white text-black hover:bg-slate-100 font-bold gap-2"
            onClick={() => setShowAddMember(true)}
          >
            <Plus className="w-4 h-4" /> Add Team Member
          </Button>
          <Button
            variant="outline"
            className="border-white/30 text-white hover:bg-white/10"
            onClick={() => setShowInvite(true)}
          >
            + Add & Invite Staff
          </Button>
        </div>
      </div>

      {/* AI Duplicate Guard */}
      <DuplicateManager dealershipId={dealershipId} />

      {/* Active members */}
      {isLoading ? (
        <div className="text-center py-12 text-slate-400">Loading team...</div>
      ) : activeMembers.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-slate-400">
            <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="font-semibold">No team members yet.</p>
            <p className="text-sm mt-1">Add your first rep to get started.</p>
            <Button className="mt-4" onClick={() => setShowAddMember(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add Team Member
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide px-1">Active Team</div>
          {activeMembers.map((member) => (
            <TeamMemberRow
              key={member.id}
              member={member}
              dealershipId={dealershipId}
              onUpdated={handleRefresh}
              onEdit={() => setEditingMember(member)}
            />
          ))}
        </div>
      )}

      {/* Inactive members */}
      {inactiveMembers.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide px-1">Inactive</div>
          {inactiveMembers.map((member) => (
            <TeamMemberRow
              key={member.id}
              member={member}
              dealershipId={dealershipId}
              onUpdated={handleRefresh}
              onEdit={() => setEditingMember(member)}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {showAddMember && (
        <TeamMemberModal
          dealershipId={dealershipId}
          onClose={() => setShowAddMember(false)}
          onSaved={() => { handleRefresh(); setShowAddMember(false); }}
        />
      )}

      {editingMember && (
        <TeamMemberModal
          dealershipId={dealershipId}
          member={editingMember}
          onClose={() => setEditingMember(null)}
          onSaved={() => { handleRefresh(); setEditingMember(null); }}
        />
      )}

      {showSettings && (
        <DealershipSettingsModal
          dealershipId={dealershipId}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showInvite && (
        <InviteUserModal onClose={() => setShowInvite(false)} onInvited={handleRefresh} />
      )}
    </div>
  );
}