"use client";

import { ParadaPhase, ParadaProject } from "@/lib/brava/paradas/types";
import { phaseStatus } from "@/lib/brava/paradas/engine";
import { cn } from "@/lib/brava/cn";
import { AGGREGATE_BAR_CLASSES } from "./statusStyles";
import ParadaConnector from "./ParadaConnector";

export default function ParadaOverviewRail({
  project,
  onSelectPhase,
}: {
  project: ParadaProject;
  onSelectPhase: (phase: ParadaPhase) => void;
}) {
  const phases = [...project.phases].sort((a, b) => a.order - b.order);
  return (
    <div className="flex items-stretch overflow-x-auto rounded-brava-md border border-brava-border bg-brava-white p-3">
      {phases.map((phase, i) => {
        const status = phaseStatus(project, phase.id);
        return (
          <div key={phase.id} className="flex items-center">
            <button
              type="button"
              onClick={() => onSelectPhase(phase)}
              className={cn(
                "flex min-w-[140px] flex-col items-center gap-0.5 rounded-brava-sm border px-4 py-2.5 text-center transition-transform hover:scale-[1.02]",
                AGGREGATE_BAR_CLASSES[status]
              )}
            >
              <span className="text-[10px] font-bold opacity-75">{phase.code}</span>
              <span className="text-[13px] font-extrabold leading-tight">{phase.title}</span>
            </button>
            {i < phases.length - 1 && <ParadaConnector />}
          </div>
        );
      })}
    </div>
  );
}
