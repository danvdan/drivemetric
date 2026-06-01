import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export default function ChecklistItem({ id, label, checked, onCheckedChange }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="h-5 w-5"
      />
      <Label htmlFor={id} className="cursor-pointer text-sm font-medium flex-1">
        {label}
      </Label>
    </div>
  );
}