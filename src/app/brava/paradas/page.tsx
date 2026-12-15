"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Milestone } from "lucide-react";
import PageHeader from "@/components/brava/PageHeader";
import { ParadaProject } from "@/lib/brava/paradas/types";
import { projectProgress } from "@/lib/brava/paradas/engine";
import { AGGREGATE_BAR_CLASSES } from "@/components/brava/paradas/statusStyles";
import { cn } from "@/lib/brava/cn";

export default function ParadasListPage() {
  const [paradas, setParadas] = useState<ParadaProject[] | null>(null);

  useEffect(() => {
    fetch("/api/paradas", { cache: "no-store" })
      .then((res) => res.json())
      .then((body) => setParadas(body.paradas ?? []))
      .catch(() => setParadas([]));
  }, []);

  return (
    <>
      <PageHeader
        crumbs={[{ label: "Paradas" }]}
        title="Paradas Programadas"
        subtitle="Ciclo de vida documental de cada projeto de parada — Iniciação, Planejamento, Execução e Encerramento"
      />
      <div className="space-y-4 px-5 py-8 sm:px-8 sm:py-10">
        {paradas === null && <p className="text-[13px] text-brava-text-secondary">Carregando...</p>}
        {paradas?.length === 0 && <p className="text-[13px] text-brava-text-secondary">Nenhuma parada cadastrada ainda.</p>}
        {paradas?.map((p) => {
          const progress = projectProgress(p);
          const statusClass =
            p.status === "CANCELADO"
              ? "border-brava-border bg-brava-bg text-brava-text-secondary/60"
              : progress === 100
                ? AGGREGATE_BAR_CLASSES.CONCLUIDO
                : progress > 0
                  ? AGGREGATE_BAR_CLASSES.EM_ANDAMENTO
                  : AGGREGATE_BAR_CLASSES.SEM_ARQUIVO;
          return (
            <Link
              key={p.id}
              href={`/brava/paradas/${p.id}`}
              className="flex items-center justify-between gap-4 rounded-brava-md border border-brava-border bg-brava-white p-5 transition-colors hover:border-brava-blue/40"
            >
              <div className="flex items-center gap-4">
                <div className={cn("flex h-12 w-12 items-center justify-center rounded-brava-sm border", statusClass)}>
                  <Milestone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[15px] font-extrabold text-brava-blue-dark">{p.title}</h3>
                  {p.subtitle && <p className="text-[12px] text-brava-text-secondary">{p.subtitle}</p>}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={cn("rounded-brava-sm border px-3 py-1.5 text-[13px] font-extrabold", statusClass)}>
                  {progress}%
                </span>
                <ArrowRight className="h-4 w-4 text-brava-text-secondary" />
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
