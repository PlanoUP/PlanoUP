"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Milestone } from "lucide-react";
import { ParadaMarco } from "@/lib/brava/paradas/types";
import { cn } from "@/lib/brava/cn";
import { STATUS_DOT_CLASSES, STATUS_LABEL } from "./statusStyles";

export default function ParadaGateTable({ marcos, onSelect }: { marcos: ParadaMarco[]; onSelect: (marco: ParadaMarco) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-brava-md border border-brava-border bg-brava-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-[13px] font-extrabold text-brava-blue-dark">
          <Milestone className="h-4 w-4" />
          Portões de Verificação e Decisão
        </span>
        {open ? <ChevronUp className="h-4 w-4 text-brava-text-secondary" /> : <ChevronDown className="h-4 w-4 text-brava-text-secondary" />}
      </button>
      {open && (
        <div className="overflow-x-auto border-t border-brava-border">
          <table className="w-full min-w-[640px] text-left text-[11.5px]">
            <thead>
              <tr className="border-b border-brava-border text-brava-text-secondary">
                <th className="px-4 py-2 font-bold">Portão</th>
                <th className="px-4 py-2 font-bold">O que verifica</th>
                <th className="px-4 py-2 font-bold">Quem decide</th>
                <th className="px-4 py-2 font-bold">Como</th>
                <th className="px-4 py-2 font-bold">Status</th>
              </tr>
            </thead>
            <tbody>
              {marcos.map((m) => (
                <tr
                  key={m.id}
                  onClick={() => onSelect(m)}
                  className="cursor-pointer border-b border-brava-border/60 text-brava-text last:border-0 hover:bg-brava-bg"
                >
                  <td className="whitespace-nowrap px-4 py-2 font-bold">
                    {m.code} — {m.title}
                  </td>
                  <td className="px-4 py-2">{m.oQueVerifica}</td>
                  <td className="px-4 py-2">{m.quemDecide}</td>
                  <td className="px-4 py-2">{m.como}</td>
                  <td className="whitespace-nowrap px-4 py-2">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <span className={cn("h-2 w-2 rounded-full", STATUS_DOT_CLASSES[m.status])} />
                      {STATUS_LABEL[m.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
