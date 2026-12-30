"use client";

import { ParadaMarco } from "@/lib/brava/paradas/types";
import { cn } from "@/lib/brava/cn";
import { formatPlannedRange } from "./formatPlanned";

const DIAMOND_CLASSES: Record<ParadaMarco["status"], string> = {
  SEM_ARQUIVO: "border-brava-border bg-brava-white",
  EM_ANDAMENTO: "border-brava-warning-border bg-brava-warning-bg",
  CONCLUIDO: "border-brava-success-border bg-brava-success-bg",
  CANCELADO: "border-brava-border bg-brava-bg",
};

const TEXT_CLASSES: Record<ParadaMarco["status"], string> = {
  SEM_ARQUIVO: "text-brava-text-secondary",
  EM_ANDAMENTO: "text-brava-warning",
  CONCLUIDO: "text-brava-success",
  CANCELADO: "text-brava-text-secondary/50",
};

export default function ParadaMarcoDiamond({
  marco,
  canEdit,
  onClick,
}: {
  marco: ParadaMarco;
  canEdit: boolean;
  onClick: () => void;
}) {
  const cancelled = marco.status === "CANCELADO";
  const planned = formatPlannedRange(marco.plannedStart, marco.plannedEnd);
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${marco.marcoType === "PORTAO" ? "Portão" : "PVC"} ${marco.code} — ${marco.title}`}
      className={cn("group flex shrink-0 flex-col items-center gap-1.5", canEdit ? "cursor-pointer" : "cursor-default")}
    >
      <div className="relative h-11 w-11">
        <div
          className={cn(
            "absolute inset-0 rotate-45 rounded-[4px] border-2 shadow-sm transition-transform",
            DIAMOND_CLASSES[marco.status],
            canEdit && "group-hover:scale-105"
          )}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={cn("text-[9.5px] font-extrabold leading-none", TEXT_CLASSES[marco.status])}>{marco.code}</span>
        </div>
        {cancelled && <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-brava-text-secondary/60" />}
      </div>
      <span
        className={cn(
          "max-w-[90px] text-center text-[9.5px] font-semibold leading-tight text-brava-text-secondary",
          cancelled && "line-through"
        )}
      >
        {marco.title}
      </span>
      {planned && <span className="text-[9px] font-medium text-brava-text-secondary/80">{planned}</span>}
    </button>
  );
}
