"use client";

import { useState } from "react";
import { Gauge } from "lucide-react";
import { ParadaNode, ParadaPhase, isParadaMarco } from "@/lib/brava/paradas/types";
import { projectProgress } from "@/lib/brava/paradas/engine";
import { useEditAuth } from "@/lib/brava/editAuthContext";
import { useParada } from "./useParada";
import ParadaOverviewRail from "./ParadaOverviewRail";
import ParadaPhaseSection from "./ParadaPhaseSection";
import ParadaStatusLegend from "./ParadaStatusLegend";
import ParadaGateTable from "./ParadaGateTable";
import ParadaGlossary from "./ParadaGlossary";
import ParadaNodeEditModal from "./ParadaNodeEditModal";

export default function ParadaFlowDiagram({ paradaId }: { paradaId: string }) {
  const { parada, status, errorMessage, updateNode } = useParada(paradaId);
  const { isEditor, requireEditor } = useEditAuth();
  const [selectedNode, setSelectedNode] = useState<ParadaNode | null>(null);

  if (status === "loading") {
    return <p className="px-5 py-10 text-center text-[13px] text-brava-text-secondary">Carregando parada...</p>;
  }
  if (status === "error" || !parada) {
    return <p className="px-5 py-10 text-center text-[13px] text-brava-danger">{errorMessage ?? "Parada não encontrada."}</p>;
  }

  const phases = [...parada.phases].sort((a, b) => a.order - b.order);
  const progress = projectProgress(parada);
  const marcos = parada.nodes.filter(isParadaMarco);

  function handleSelectNode(node: ParadaNode) {
    setSelectedNode(node);
  }

  function scrollToPhase(phase: ParadaPhase) {
    document.getElementById(`fase-${phase.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-brava-md border border-brava-border bg-brava-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-brava-text-secondary">{parada.docRef}</p>
          <h2 className="text-[16px] font-extrabold text-brava-blue-dark">{parada.title}</h2>
          {parada.subtitle && <p className="text-[12px] text-brava-text-secondary">{parada.subtitle}</p>}
        </div>
        <div className="flex items-center gap-3 rounded-brava-sm border border-brava-blue/20 bg-brava-blue/5 px-4 py-2.5">
          <Gauge className="h-7 w-7 text-brava-blue" strokeWidth={1.75} />
          <div>
            <p className="text-[20px] font-extrabold leading-none text-brava-blue-dark">{progress}%</p>
            <p className="text-[10.5px] font-semibold text-brava-text-secondary">avanço documental</p>
          </div>
        </div>
      </div>

      <ParadaStatusLegend />
      <ParadaOverviewRail project={parada} onSelectPhase={scrollToPhase} />

      <div className="space-y-5">
        {phases.map((phase) => (
          <ParadaPhaseSection key={phase.id} project={parada} phase={phase} canEdit={isEditor} onSelectNode={handleSelectNode} />
        ))}
      </div>

      <ParadaGateTable marcos={marcos} onSelect={handleSelectNode} />
      <ParadaGlossary />

      {selectedNode && (
        <ParadaNodeEditModal
          node={selectedNode}
          canEdit={isEditor}
          onRequestEdit={requireEditor}
          onClose={() => setSelectedNode(null)}
          onSave={async (edit) => {
            await updateNode(selectedNode.id, edit);
          }}
        />
      )}
    </div>
  );
}
