"use client";

import { ParadaColumn, ParadaNode, ParadaProject, isParadaItem } from "@/lib/brava/paradas/types";
import { aggregateStatus, itemsForColumn, marcosAfterColumn } from "@/lib/brava/paradas/engine";
import ParadaColumnBox from "./ParadaColumnBox";
import ParadaMarcoDiamond from "./ParadaMarcoDiamond";
import ParadaGroupLabel from "./ParadaGroupLabel";

/** A column with its own trailing marcos (if any) stacked directly underneath it, instead of beside it — keeps columns close together since nothing needs flow-arrow room between them. */
function ColumnWithMarcos({
  project,
  column,
  canEdit,
  onSelectNode,
}: {
  project: ParadaProject;
  column: ParadaColumn;
  canEdit: boolean;
  onSelectNode: (n: ParadaNode) => void;
}) {
  const marcos = marcosAfterColumn(project, column.id);
  return (
    <div className="flex w-[240px] shrink-0 flex-col items-center gap-2 sm:w-[260px]">
      <ParadaColumnBox column={column} items={itemsForColumn(project, column.id)} canEdit={canEdit} onSelectItem={onSelectNode} />
      {marcos.length > 0 && (
        <div className="flex flex-wrap items-start justify-center gap-x-2 gap-y-3">
          {marcos.map((m) => (
            <ParadaMarcoDiamond key={m.id} marco={m} canEdit={canEdit} onClick={() => onSelectNode(m)} />
          ))}
        </div>
      )}
    </div>
  );
}

/** The whole lifecycle laid out side by side, columns packed close together — no flow arrows; each milestone sits right below its own column instead of beside it. Execução is the only phase that fans out into one row per target. */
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
  const encerramento = project.columns.find((c) => c.id === "encerramento")!;
  // Detalhado is per-target (one unit's Detalhado list is unrelated to the
  // other's — different items, dates and progress), same idiom as Execução.
  const detalhadoCols = project.columns.filter((c) => c.id.startsWith("planejamento-detalhado__"));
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
      <div className="flex items-center gap-6">
        {/* Iniciação */}
        <div id="fase-iniciacao" className="flex scroll-mt-28 flex-col gap-2">
          <ParadaGroupLabel code="1.1" title="Iniciação" status={groupStatus("iniciacao")} done={iniciacaoCount.done} total={iniciacaoCount.total} />
          <ColumnWithMarcos project={project} column={iniciacao} canEdit={canEdit} onSelectNode={onSelectNode} />
        </div>

        {/* Planejamento */}
        <div id="fase-planejamento" className="flex scroll-mt-28 flex-col gap-2">
          <ParadaGroupLabel code="1.2" title="Planejamento" status={groupStatus("planejamento")} done={planejamentoCount.done} total={planejamentoCount.total} />
          <div className="flex items-start gap-3">
            <ColumnWithMarcos project={project} column={basico} canEdit={canEdit} onSelectNode={onSelectNode} />
            {detalhadoCols
              .sort((a, b) => a.order - b.order)
              .map((col) => (
                <ColumnWithMarcos key={col.id} project={project} column={col} canEdit={canEdit} onSelectNode={onSelectNode} />
              ))}
          </div>
        </div>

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
                <div key={target} className="flex items-start gap-3 rounded-brava-sm border border-brava-border/60 bg-brava-bg/30 p-2">
                  <ColumnWithMarcos project={project} column={pre} canEdit={canEdit} onSelectNode={onSelectNode} />
                  <ColumnWithMarcos project={project} column={parada} canEdit={canEdit} onSelectNode={onSelectNode} />
                  <ColumnWithMarcos project={project} column={pos} canEdit={canEdit} onSelectNode={onSelectNode} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Encerramento — vertically centered against the whole flow (items-center on the outer row), the only group that needs it since Execução is much taller */}
        <div id="fase-encerramento" className="flex scroll-mt-28 flex-col gap-2">
          <ParadaGroupLabel code="1.4" title="Encerramento" status={groupStatus("encerramento")} done={encerramentoCount.done} total={encerramentoCount.total} />
          <ColumnWithMarcos project={project} column={encerramento} canEdit={canEdit} onSelectNode={onSelectNode} />
        </div>
      </div>
    </div>
  );
}
