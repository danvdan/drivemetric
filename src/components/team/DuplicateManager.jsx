import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { ScanSearch, Loader2, AlertTriangle, Merge, CheckCircle2, ShieldCheck, ChevronDown, ChevronUp } from "lucide-react";

const confidenceStyles = {
  high:   { badge: "bg-red-100 text-red-700",     label: "High confidence" },
  medium: { badge: "bg-amber-100 text-amber-700",  label: "Medium confidence" },
  low:    { badge: "bg-slate-100 text-slate-600",  label: "Low confidence" },
};

export default function DuplicateManager({ dealershipId }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [scanning, setScanning] = useState(false);
  const [groups, setGroups] = useState(null); // null = not scanned yet, [] = scanned clean
  const [merging, setMerging] = useState(null); // index being merged
  const [confirmIdx, setConfirmIdx] = useState(null);
  const [expanded, setExpanded] = useState(true);

  const runScan = async () => {
    setScanning(true);
    setGroups(null);
    try {
      const res = await base44.functions.invoke("auditTeamDuplicates", {});
      const data = res.data || res;
      setGroups(data.duplicate_groups || []);
      if (data.clean || (data.duplicate_groups || []).length === 0) {
        toast({ title: "✓ No duplicates found", description: "Your team roster looks clean." });
      } else {
        toast({ title: `${(data.duplicate_groups || []).length} duplicate group(s) found`, description: "Review and merge below." });
      }
    } catch (e) {
      toast({ title: "Scan failed", description: e.message, variant: "destructive" });
    }
    setScanning(false);
  };

  const handleMerge = async (idx) => {
    const group = groups[idx];
    if (!group) return;
    setMerging(idx);
    try {
      // Collect all unique names from the group except the canonical
      const allNames = (group.records || []).map((r) => r.name).filter(Boolean);
      const duplicateNames = [...new Set(allNames)].filter(
        (n) => n.toLowerCase() !== group.canonical_name.toLowerCase()
      );

      await base44.functions.invoke("mergeTeamMember", {
        canonicalName: group.canonical_name,
        duplicateNames,
      });

      toast({
        title: "Merged successfully",
        description: `All records consolidated under "${group.canonical_name}".`,
      });

      // Remove the merged group from the list
      setGroups((prev) => prev.filter((_, i) => i !== idx));
      setConfirmIdx(null);
      queryClient.invalidateQueries({ queryKey: ["teamMembers", dealershipId] });
    } catch (e) {
      toast({ title: "Merge failed", description: e.message, variant: "destructive" });
    }
    setMerging(null);
  };

  const hasResults = groups && groups.length > 0;

  return (
    <Card className="border-violet-200">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-violet-100 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-violet-600" />
            </div>
            <div>
              <CardTitle className="text-base">AI Duplicate Guard</CardTitle>
              <p className="text-xs text-slate-500">Detects duplicate accounts, name variations & mislinked users</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 border-violet-300 text-violet-700 hover:bg-violet-50"
            onClick={runScan}
            disabled={scanning}
          >
            {scanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanSearch className="w-3.5 h-3.5" />}
            {scanning ? "Scanning..." : "Scan Now"}
          </Button>
        </div>
      </CardHeader>

      {hasResults && (
        <CardContent className="space-y-3">
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1 text-xs font-bold text-slate-500 uppercase tracking-wide"
          >
            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {groups.length} duplicate group{groups.length !== 1 ? "s" : ""} found
          </button>

          {expanded && groups.map((group, idx) => {
            const style = confidenceStyles[group.confidence] || confidenceStyles.medium;
            const allNames = (group.records || []).map((r) => r.name).filter(Boolean);
            const duplicateNames = [...new Set(allNames)].filter(
              (n) => n.toLowerCase() !== group.canonical_name.toLowerCase()
            );
            const totalRecords = (group.records || []).length;

            return (
              <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-slate-800">{group.canonical_name}</span>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${style.badge}`}>{style.label}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{group.reasoning}</p>
                  </div>
                </div>

                {/* Records involved */}
                <div className="space-y-1.5">
                  {(group.records || []).map((rec, ri) => (
                    <div key={ri} className="flex items-center gap-2 text-xs bg-white rounded-lg px-3 py-2 border border-slate-100">
                      <span className={`w-1.5 h-1.5 rounded-full ${rec.source === 'team_member' ? 'bg-blue-400' : 'bg-green-400'}`} />
                      <span className="font-semibold text-slate-700">{rec.name}</span>
                      {rec.email && <span className="text-slate-400">· {rec.email}</span>}
                      <span className="ml-auto text-slate-400 uppercase tracking-wide">{rec.source === 'team_member' ? 'Team Member' : 'User Account'}</span>
                    </div>
                  ))}
                </div>

                {/* Merge action */}
                {confirmIdx === idx ? (
                  <div className="flex items-center gap-2 pt-1">
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                    <span className="text-xs text-slate-600 flex-1">
                      {duplicateNames.length > 0
                        ? `Merge ${duplicateNames.length} duplicate name${duplicateNames.length !== 1 ? "s" : ""} into "${group.canonical_name}"? All their sales, submissions & insights will be consolidated.`
                        : `Consolidate ${totalRecords} duplicate record${totalRecords !== 1 ? "s" : ""} under "${group.canonical_name}"? Duplicate team member entries will be deactivated.`}
                    </span>
                    <Button
                      size="sm"
                      className="bg-red-600 hover:bg-red-700 gap-1"
                      onClick={() => handleMerge(idx)}
                      disabled={merging === idx}
                    >
                      {merging === idx ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                      {merging === idx ? "Merging..." : "Confirm Merge"}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setConfirmIdx(null)} disabled={merging === idx}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5"
                    onClick={() => setConfirmIdx(idx)}
                  >
                    <Merge className="w-3.5 h-3.5" />
                    Merge into "{group.canonical_name}"
                  </Button>
                )}
              </div>
            );
          })}
        </CardContent>
      )}

      {/* Clean state */}
      {groups && groups.length === 0 && !scanning && (
        <CardContent>
          <div className="flex items-center gap-3 py-2">
            <CheckCircle2 className="w-8 h-8 text-green-500" />
            <div>
              <div className="font-bold text-slate-700 text-sm">No duplicates found</div>
              <div className="text-xs text-slate-400">Your team roster is clean. Re-run anytime to check again.</div>
            </div>
          </div>
        </CardContent>
      )}

      {/* Not yet scanned */}
      {!groups && !scanning && (
        <CardContent>
          <p className="text-sm text-slate-500">
            Run an AI scan to check for duplicate accounts, name variations (e.g. "Mike" vs "Michael"), or users linked to the wrong team member. The AI reviews your entire roster and suggests merges.
          </p>
        </CardContent>
      )}
    </Card>
  );
}