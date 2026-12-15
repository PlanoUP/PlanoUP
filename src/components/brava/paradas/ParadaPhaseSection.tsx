"use client";

import { ParadaColumn, ParadaNode, ParadaPhase, ParadaProject, isParadaItem } from "@/lib/brava/paradas/types";
import { columnsForPhase, itemsForColumn, marcosAfterColumn, phaseStatus } from "@/lib/brava/paradas/engine";
import { cn } from "@/lib/brava/cn";
import { AGGREGATE_BAR_CLASSES } from "./statusStyles";
import ParadaColumnBox from "./ParadaColumnBox";
import ParadaMarcoDiamond from "./ParadaMarcoDiamond";
import ParadaConnector from "./ParadaConnector";

function ColumnFlowRow({
  project,
  columns,
  canEdit,
  onSelectNode,
}: {
  project: ParadaProject;
  columns: ParadaColumn[];
  canEdit: boolean;
  onSelectNode: (node: ParadaNode) => void;
}) {
  return (
    <div className="flex items-start gap-0 overflow-x-auto pb-2">
      {columns.map((column, i) => {
        const marcos = marcosAfterColumn(project, column.id);
        return (
          <div key={column.id} className="flex items-start">
            <ParadaColumnBox
              column={column}
              items={itemsForColumn(project, column.id)}
              canEdit={canEdit}
              onSelectItem={onSelectNode}
              defaultOpen={columns.length <= 3}
            />
            {marcos.length > 0 && (
              <>
                <ParadaConnector active={marcos.every((m) => m.status === "CONCLUIDO")} />
                <div className="flex shrink-0 items-start gap-3 pt-6">
                  {marcos.map((m) => (
                    <ParadaMarcoDiamond key={m.id} marco={m} canEdit={canEdit} onClick={() => onSelectNode(m)} />
                  ))}
                </div>
              </>
            )}
            {i < columns.length - 1 && <ParadaConnector />}
          </div>
        );
      })}
    </div>
  );
}

export default function ParadaPhaseSection({
  project,
  phase,
  canEdit,
  onSelectNode,
}: {
  project: ParadaProject;
  phase: ParadaPhase;
  canEdit: boolean;
  onSelectNode: (node: ParadaNode) => void;
}) {
  const columns = columnsForPhase(project, phase.id);
  const status = phaseStatus(project, phase.id);
  const items = project.nodes.filter(isParadaItem).filter((n) => n.phaseId === phase.id);
  const done = items.filter((i) => i.status === "CONCLUIDO").length;
  const total = items.filter((i) => i.status !== "CANCELADO").length;

  const isExecucao = phase.id === "execucao";
  const targets = isExecucao ? Array.from(new Set(columns.map((c) => c.targetLabel).filter(Boolean))) as string[] : [];

  return (
    <section id={`fase-${phase.id}`} className="scroll-mt-28 rounded-brava-md border border-brava-border bg-brava-white">
      <div className={cn("flex items-center justify-between gap-3 rounded-t-brava-md border-b px-4 py-3", AGGREGATE_BAR_CLASSES[status])}>
        <div>
          <p className="text-[10.5px] font-bold uppercase tracking-wide opacity-75">{phase.code}</p>
          <h2 className="text-[16px] font-extrabold leading-tight">{phase.title}</h2>
        </div>
        <p className="text-[12px] font-bold">
          {done}/{total} concluídos
        </p>
      </div>

      <div className="space-y-5 p-4">
        {isExecucao ? (
          targets.map((target) => (
            <div key={target} className="rounded-brava-sm border border-brava-border/70 bg-brava-bg/40 p-3">
              <p className="mb-2 text-[12px] font-extrabold uppercase tracking-wide text-brava-blue-dark">{target}</p>
              <ColumnFlowRow
                project={project}
                columns={columns.filter((c) => c.targetLabel === target).sort((a, b) => a.order - b.order)}
                canEdit={canEdit}
                onSelectNode={onSelectNode}
              />
            </div>
          ))
        ) : (
          <ColumnFlowRow project={project} columns={columns} canEdit={canEdit} onSelectNode={onSelectNode} />
        )}
      </div>
    </section>
  );
}
