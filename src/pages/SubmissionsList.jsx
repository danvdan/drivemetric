import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import StatusBadge from "../components/StatusBadge";
import ScoreDisplay from "../components/ScoreDisplay";
import SubmissionsCalendar from "../components/SubmissionsCalendar";
import { Plus, Pencil, Trash2, Loader2, ClipboardCheck } from "lucide-react";
import { toast } from "sonner";

export default function SubmissionsList() {
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(null);

  const { data: submissions = [], isLoading } = useQuery({
    queryKey: ["submissions"],
    queryFn: () => base44.entities.EndOfDaySubmission.list("-date", 200),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.EndOfDaySubmission.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["submissions"] });
      toast.success("Submission deleted");
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold">Submission History</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {selectedDate ? `${submissions.filter(s => s.date === selectedDate).length} on ${selectedDate}` : `${submissions.length} total checkouts`}
          </p>
        </div>
        <Link to="/checkout">
          <Button className="gap-2">
            <Plus className="h-4 w-4" /> New Checkout
          </Button>
        </Link>
      </div>

      <SubmissionsCalendar
        submissions={submissions}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
      />

      {(() => {
        const filtered = selectedDate ? submissions.filter(s => s.date === selectedDate) : submissions;
        return filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-16 text-center">
            <ClipboardCheck className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <p className="font-medium text-lg">No submissions yet</p>
            <p className="text-muted-foreground text-sm mt-1">Your first checkout is waiting — time to crush it!</p>
            <Link to="/checkout">
              <Button className="mt-4 gap-2">
                <Plus className="h-4 w-4" /> Check Out Now
              </Button>
            </Link>
          </CardContent>
        </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map(sub => (
            <Card key={sub.id} className="hover:shadow-md transition-shadow">
              <CardContent className="flex items-center gap-4 py-4 px-5">
                <ScoreDisplay score={sub.score} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">{sub.salesperson}</span>
                    <StatusBadge status={sub.status} />
                    {sub.soldCarToday && (
                      <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">🚗 Sold</span>
                    )}
                    {sub.managerHelpNeeded && (
                      <span className="text-xs bg-destructive/10 text-destructive px-2 py-0.5 rounded-full font-medium">⚠ Help needed</span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {sub.date} · {sub.callsMade || 0} calls · {sub.testDrives || 0} drives · {sub.appointmentsBooked || 0} appts
                  </p>
                  {sub.objections && (
                    <p className="text-xs text-muted-foreground mt-1 truncate">💬 {sub.objections}</p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Link to={`/checkout/${sub.id}`}>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete submission?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete {sub.salesperson}'s checkout from {sub.date}.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => deleteMutation.mutate(sub.id)}>
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))}
          </div>
        );
      })()}
    </div>
  );
}