"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, BookOpenText } from "lucide-react";
import { GLOSSARIO_SIGLAS } from "@/lib/brava/paradas/template";

export default function ParadaGlossary() {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-brava-md border border-brava-border bg-brava-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-[13px] font-extrabold text-brava-blue-dark">
          <BookOpenText className="h-4 w-4" />
          Tabela de Siglas
        </span>
        {open ? <ChevronUp className="h-4 w-4 text-brava-text-secondary" /> : <ChevronDown className="h-4 w-4 text-brava-text-secondary" />}
      </button>
      {open && (
        <div className="grid grid-cols-1 gap-x-6 gap-y-1.5 border-t border-brava-border px-4 py-3 sm:grid-cols-2 lg:grid-cols-3">
          {GLOSSARIO_SIGLAS.map((g) => (
            <p key={g.sigla} className="text-[11.5px] text-brava-text-secondary">
              <span className="font-bold text-brava-text">{g.sigla}</span> — {g.significado}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
