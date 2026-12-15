"use client";

import { ParadaColumn, ParadaNode, ParadaProject, isParadaItem } from "@/lib/brava/paradas/types";
import { aggregateStatus, itemsForColumn, marcosAfterColumn } from "@/lib/brava/paradas/engine";
import ParadaColumnBox from "./ParadaColumnBox";
import ParadaMarcoDiamond from "./ParadaMarcoDiamond";
import ParadaConnector from "./ParadaConnector";
import ParadaGroupLabel from "./ParadaGroupLabel";

function Gates({ project, columnId, canEdit, onSelectNode }: { project: ParadaProject; columnId: string; canEdit: boolean; onSelectNode: (n: ParadaNode) => void }) {
  const marcos = marcosAfterColumn(project, columnId);
  if (marcos.length === 0) return null;
  return (
    <>
      <ParadaConnector active={marcos.every((m) => m.status === "CONCLUIDO")} />
      <div className="flex shrink-0 items-start gap-3">
        {marcos.map((m) => (
          <ParadaMarcoDiamond key={m.id} marco={m} canEdit={canEdit} onClick={() => onSelectNode(m)} />
        ))}
      </div>
    </>
  );
}

function Column({ project, column, canEdit, onSelectNode }: { project: ParadaProject; column: ParadaColumn; canEdit: boolean; onSelectNode: (n: ParadaNode) => void }) {
  return <ParadaColumnBox column={column} items={itemsForColumn(project, column.id)} canEdit={canEdit} onSelectItem={onSelectNode} />;
}

/** The whole lifecycle as one continuous, side-by-side flow — Execução is the only phase that fans out into one row per target, so it nests its own flex-col of rows inside the single outer flex row, which keeps Encerramento (and everything before Execução) vertically centered against it for free. */
export default function ParadaFullFlow({
  project,
  canEdit,
  onSelectNode,
}: {
  project: ParadaProject;
  canEdit: boolean;
  onSelectNode: (node: ParadaNode) => void;
}) {
  const items = project.nodes.filter(isParadaItem);
  const groupStatus = (phaseId: string) => aggregateStatus(items.filter((i) => i.phaseId === phaseId));
  const groupCounts = (phaseId: string) => {
    const relevant = items.filter((i) => i.phaseId === phaseId && i.status !== "CANCELADO");
    return { done: relevant.filter((i) => i.status === "CONCLUIDO").length, total: relevant.length };
  };

  const iniciacao = project.columns.find((c) => c.id === "iniciacao")!;
  const basico = project.columns.find((c) => c.id === "planejamento-basico")!;
  const detalhado = project.columns.find((c) => c.id === "planejamento-detalhado")!;
  const encerramento = project.columns.find((c) => c.id === "encerramento")!;
  const execucaoCols = {
    pre: project.columns.filter((c) => c.id.startsWith("execucao-pre__")),
    parada: project.columns.filter((c) => c.id.startsWith("execucao-parada__")),
    pos: project.columns.filter((c) => c.id.startsWith("execucao-pos__")),
  };

  const iniciacaoCount = groupCounts("iniciacao");
  const planejamentoCount = groupCounts("planejamento");
  const execucaoCount = groupCounts("execucao");
  const encerramentoCount = groupCounts("encerramento");

  return (
    <div className="overflow-x-auto rounded-brava-md border border-brava-border bg-brava-white p-5">
      <div className="flex items-center gap-0">
        {/* Iniciação */}
        <div id="fase-iniciacao" className="flex scroll-mt-28 flex-col gap-2">
          <ParadaGroupLabel code="1.1" title="Iniciação" status={groupStatus("iniciacao")} done={iniciacaoCount.done} total={iniciacaoCount.total} />
          <Column project={project} column={iniciacao} canEdit={canEdit} onSelectNode={onSelectNode} />
        </div>
        <Gates project={project} columnId="iniciacao" canEdit={canEdit} onSelectNode={onSelectNode} />
        <ParadaConnector />

        {/* Planejamento */}
        <div id="fase-planejamento" className="flex scroll-mt-28 flex-col gap-2">
          <ParadaGroupLabel code="1.2" title="Planejamento" status={groupStatus("planejamento")} done={planejamentoCount.done} total={planejamentoCount.total} />
          <div className="flex items-center gap-0">
            <Column project={project} column={basico} canEdit={canEdit} onSelectNode={onSelectNode} />
            <Gates project={project} columnId="planejamento-basico" canEdit={canEdit} onSelectNode={onSelectNode} />
            <ParadaConnector />
            <Column project={project} column={detalhado} canEdit={canEdit} onSelectNode={onSelectNode} />
          </div>
        </div>
        <Gates project={project} columnId="planejamento-detalhado" canEdit={canEdit} onSelectNode={onSelectNode} />
        <ParadaConnector />

        {/* Execução — one row per target, fanned out and re-converged */}
        <div id="fase-execucao" className="flex scroll-mt-28 flex-col gap-2">
          <ParadaGroupLabel code="1.3" title="Execução" status={groupStatus("execucao")} done={execucaoCount.done} total={execucaoCount.total} />
          <div className="flex flex-col gap-4">
            {project.targets.map((target) => {
              const pre = execucaoCols.pre.find((c) => c.targetLabel === target);
              const parada = execucaoCols.parada.find((c) => c.targetLabel === target);
              const pos = execucaoCols.pos.find((c) => c.targetLabel === target);
              if (!pre || !parada || !pos) return null;
              return (
                <div key={target} className="flex items-center gap-0 rounded-brava-sm border border-brava-border/60 bg-brava-bg/30 p-2">
                  <Column project={project} column={pre} canEdit={canEdit} onSelectNode={onSelectNode} />
                  <Gates project={project} columnId={pre.id} canEdit={canEdit} onSelectNode={onSelectNode} />
                  <ParadaConnector />
                  <Column project={project} column={parada} canEdit={canEdit} onSelectNode={onSelectNode} />
                  <ParadaConnector />
                  <Column project={project} column={pos} canEdit={canEdit} onSelectNode={onSelectNode} />
                </div>
              );
            })}
          </div>
        </div>
        <ParadaConnector />

        {/* Encerramento — vertically centered against the whole flow (items-center on the outer row), the only group that needs it since Execução is much taller */}
        <div id="fase-encerramento" className="flex scroll-mt-28 flex-col gap-2">
          <ParadaGroupLabel code="1.4" title="Encerramento" status={groupStatus("encerramento")} done={encerramentoCount.done} total={encerramentoCount.total} />
          <Column project={project} column={encerramento} canEdit={canEdit} onSelectNode={onSelectNode} />
        </div>
        <Gates project={project} columnId="encerramento" canEdit={canEdit} onSelectNode={onSelectNode} />
      </div>
    </div>
  );
}
