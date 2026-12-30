"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { ParadaColumn, ParadaItem } from "@/lib/brava/paradas/types";
import { cn } from "@/lib/brava/cn";
import { AGGREGATE_BAR_CLASSES } from "./statusStyles";
import { aggregateStatus } from "@/lib/brava/paradas/engine";
import ParadaItemCard from "./ParadaItemCard";

export default function ParadaColumnBox({
  column,
  items,
  canEdit,
  onSelectItem,
  defaultOpen = false,
}: {
  column: ParadaColumn;
  items: ParadaItem[];
  canEdit: boolean;
  onSelectItem: (item: ParadaItem) => void;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const status = aggregateStatus(items);
  const done = items.filter((i) => i.status === "CONCLUIDO").length;
  const total = items.filter((i) => i.status !== "CANCELADO").length;

  return (
    <div className="flex w-[240px] shrink-0 flex-col overflow-hidden rounded-brava-md border border-brava-border bg-brava-white sm:w-[260px]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn("flex items-center justify-between gap-2 border-b px-3 py-2 text-left", AGGREGATE_BAR_CLASSES[status])}
      >
        <div>
          {column.targetLabel && (
            <p className="text-[9.5px] font-bold uppercase tracking-wide opacity-70">{column.targetLabel}</p>
          )}
          <p className="text-[12.5px] font-extrabold leading-tight">{column.title}</p>
          <p className="text-[10px] font-semibold opacity-80">
            {done}/{total} concluídos
          </p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
      </button>
      {open && (
        <div className="grid max-h-[420px] grid-cols-1 gap-1.5 overflow-y-auto p-2">
          {items
            .sort((a, b) => a.order - b.order)
            .map((item) => (
              <ParadaItemCard key={item.id} item={item} canEdit={canEdit} onClick={() => onSelectItem(item)} />
            ))}
        </div>
      )}
    </div>
  );
}
