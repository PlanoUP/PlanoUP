"use client";

import { CalendarDays, ExternalLink, Paperclip } from "lucide-react";
import { ParadaItem } from "@/lib/brava/paradas/types";
import { cn } from "@/lib/brava/cn";
import { STATUS_CARD_CLASSES, STATUS_DOT_CLASSES } from "./statusStyles";
import { formatPlannedRange } from "./formatPlanned";

export default function ParadaItemCard({
  item,
  canEdit,
  onClick,
}: {
  item: ParadaItem;
  canEdit: boolean;
  onClick: () => void;
}) {
  const cancelled = item.status === "CANCELADO";
  const fileCount = item.fileCount ?? 0;
  const expected = item.expectedFileCount ?? 1;
  const planned = formatPlannedRange(item.plannedStart, item.plannedEnd);

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full flex-col gap-1 rounded-brava-sm border px-2.5 py-2 text-left text-[11.5px] transition-colors",
        STATUS_CARD_CLASSES[item.status],
        canEdit ? "cursor-pointer hover:brightness-95" : "cursor-default",
        cancelled && "italic"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className={cn("font-mono text-[10px] font-bold text-brava-text-secondary", cancelled && "line-through")}>
          {item.code}
        </span>
        <span className={cn("mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOT_CLASSES[item.status])} />
      </div>
      <p className={cn("font-semibold leading-snug", cancelled && "line-through")}>{item.title}</p>
      {planned && (
        <span className="flex items-center gap-1 text-[10px] font-medium text-brava-text-secondary">
          <CalendarDays className="h-3 w-3" />
          Previsto {planned}
        </span>
      )}
      <div className="mt-0.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1 text-[10px] font-semibold text-brava-text-secondary">
          <Paperclip className="h-3 w-3" />
          {fileCount}/{expected} arquivos
        </span>
        {item.sharepointFolderUrl && (
          <a
            href={item.sharepointFolderUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-brava-blue hover:text-brava-blue-dark"
            title="Abrir pasta no SharePoint"
          >
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </button>
  );
}
