import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/brava/cn";

/** A short connecting line + chevron between two flow nodes — "interligado" instead of free-floating boxes. */
export default function ParadaConnector({ active = false, vertical = false }: { active?: boolean; vertical?: boolean }) {
  if (vertical) {
    return (
      <div className="flex shrink-0 items-center justify-center py-0.5">
        <div className={cn("h-4 w-px", active ? "bg-brava-success-border" : "bg-brava-border")} />
      </div>
    );
  }
  return (
    <div className="flex shrink-0 items-center justify-center px-0.5">
      <div className={cn("h-px w-3 sm:w-6", active ? "bg-brava-success-border" : "bg-brava-border")} />
      <ChevronRight className={cn("h-3.5 w-3.5 shrink-0", active ? "text-brava-success-border" : "text-brava-border")} />
    </div>
  );
}
