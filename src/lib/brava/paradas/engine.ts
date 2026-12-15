import {
  ParadaColumn,
  ParadaItem,
  ParadaMarco,
  ParadaNode,
  ParadaPhase,
  ParadaProject,
  isParadaItem,
  isParadaMarco,
} from "./types";
import { TEMPLATE_COLUMNS, TEMPLATE_ITEMS, TEMPLATE_MARCOS, TEMPLATE_PHASES } from "./template";

function slug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function fillTemplate(text: string, vars: { target?: string; gate?: number }): string {
  return text
    .replace(/\{target\}/g, vars.target ?? "")
    .replace(/\{gate\}/g, vars.gate !== undefined ? String(vars.gate) : "");
}

/**
 * Clones TEMPLATE_* against this parada's own targets — a single shared
 * target (e.g. one tank) produces an un-suffixed Execução column per
 * sub-phase; two or more targets (e.g. U-270/U-260) each get their own
 * Pré-Parada/Parada/Pós-Parada column and their own per-target gates,
 * numbered in target order (P4/P5/..., PVC 3/PVC 4/...).
 */
export function buildParadaFromTemplate(
  paradaId: string,
  title: string,
  targets: string[],
  opts?: { subtitle?: string; docRef?: string }
): ParadaProject {
  const phases: ParadaPhase[] = TEMPLATE_PHASES.map((p) => ({ ...p }));

  const columns: ParadaColumn[] = [];
  const columnIdByTemplateAndTarget = new Map<string, string>();

  for (const tc of TEMPLATE_COLUMNS) {
    if (!tc.perTarget) {
      columns.push({ id: tc.id, phaseId: tc.phaseId, title: tc.title, order: tc.order });
      columnIdByTemplateAndTarget.set(tc.id, tc.id);
      continue;
    }
    targets.forEach((target, targetIndex) => {
      const id = `${tc.id}__${slug(target)}`;
      columns.push({
        id,
        phaseId: tc.phaseId,
        title: targets.length > 1 ? `${tc.title} — ${target}` : tc.title,
        order: tc.order + targetIndex * 10,
        targetLabel: target,
      });
      columnIdByTemplateAndTarget.set(`${tc.id}__${targetIndex}`, id);
    });
  }

  const nodes: ParadaNode[] = [];

  for (const ti of TEMPLATE_ITEMS) {
    const templateColumn = TEMPLATE_COLUMNS.find((c) => c.id === ti.columnId);
    if (!templateColumn) continue;
    if (!templateColumn.perTarget) {
      nodes.push({
        kind: "ITEM",
        id: `${paradaId}__${ti.code}`,
        code: ti.code,
        title: ti.title,
        phaseId: templateColumn.phaseId,
        columnId: ti.columnId,
        order: ti.order,
        status: "SEM_ARQUIVO",
        fileCount: 0,
        expectedFileCount: 1,
      });
      continue;
    }
    targets.forEach((target, targetIndex) => {
      const columnId = columnIdByTemplateAndTarget.get(`${ti.columnId}__${targetIndex}`)!;
      const codeSuffix = targets.length > 1 ? `.${targetIndex + 1}` : "";
      nodes.push({
        kind: "ITEM",
        id: `${paradaId}__${ti.code}__${slug(target)}`,
        code: `${ti.code}${codeSuffix}`,
        title: targets.length > 1 ? `${ti.title} (${target})` : ti.title,
        phaseId: templateColumn.phaseId,
        columnId,
        order: ti.order,
        status: "SEM_ARQUIVO",
        fileCount: 0,
        expectedFileCount: 1,
      });
    });
  }

  for (const tm of TEMPLATE_MARCOS) {
    const templateColumn = TEMPLATE_COLUMNS.find((c) => c.id === tm.afterColumnId);
    if (!templateColumn) continue;
    if (!tm.perTarget) {
      nodes.push({
        kind: "MARCO",
        id: `${paradaId}__marco__${slug(tm.code)}`,
        code: tm.code,
        title: tm.title,
        phaseId: templateColumn.phaseId,
        columnId: tm.afterColumnId,
        afterColumnId: tm.afterColumnId,
        order: 999,
        status: "SEM_ARQUIVO",
        marcoType: tm.marcoType,
        oQueVerifica: tm.oQueVerifica,
        quemDecide: tm.quemDecide,
        como: tm.como,
      });
      continue;
    }
    targets.forEach((target, targetIndex) => {
      const columnId = templateColumn.perTarget
        ? columnIdByTemplateAndTarget.get(`${tm.afterColumnId}__${targetIndex}`)!
        : tm.afterColumnId;
      const gate = tm.code.startsWith("P{gate}") ? 4 + targetIndex : 3 + targetIndex;
      const code = fillTemplate(tm.code, { gate });
      nodes.push({
        kind: "MARCO",
        id: `${paradaId}__marco__${slug(tm.code)}__${slug(target)}`,
        code,
        title: fillTemplate(tm.title, { target }),
        phaseId: templateColumn.phaseId,
        columnId,
        afterColumnId: columnId,
        order: 999,
        status: "SEM_ARQUIVO",
        marcoType: tm.marcoType,
        oQueVerifica: fillTemplate(tm.oQueVerifica, { target }),
        quemDecide: fillTemplate(tm.quemDecide, { target }),
        como: fillTemplate(tm.como, { target }),
      });
    });
  }

  return {
    id: paradaId,
    title,
    subtitle: opts?.subtitle,
    docRef: opts?.docRef,
    targets,
    status: "ATIVO",
    phases,
    columns,
    nodes,
  };
}

/** Aggregate status for a group of items — ignores CANCELADO (out of scope, never blocks). */
export function aggregateStatus(items: ParadaItem[]): "SEM_ARQUIVO" | "EM_ANDAMENTO" | "CONCLUIDO" {
  const relevant = items.filter((i) => i.status !== "CANCELADO");
  if (relevant.length === 0) return "CONCLUIDO";
  if (relevant.every((i) => i.status === "CONCLUIDO")) return "CONCLUIDO";
  if (relevant.some((i) => i.status === "CONCLUIDO" || i.status === "EM_ANDAMENTO")) return "EM_ANDAMENTO";
  return "SEM_ARQUIVO";
}

export function itemsForColumn(project: ParadaProject, columnId: string): ParadaItem[] {
  return project.nodes.filter(isParadaItem).filter((n) => n.columnId === columnId);
}

export function marcosAfterColumn(project: ParadaProject, columnId: string): ParadaMarco[] {
  return project.nodes.filter(isParadaMarco).filter((n) => n.afterColumnId === columnId);
}

export function columnStatus(project: ParadaProject, columnId: string): "SEM_ARQUIVO" | "EM_ANDAMENTO" | "CONCLUIDO" {
  return aggregateStatus(itemsForColumn(project, columnId));
}

export function phaseStatus(project: ParadaProject, phaseId: string): "SEM_ARQUIVO" | "EM_ANDAMENTO" | "CONCLUIDO" {
  return aggregateStatus(project.nodes.filter(isParadaItem).filter((n) => n.phaseId === phaseId));
}

export function columnsForPhase(project: ParadaProject, phaseId: string): ParadaColumn[] {
  return project.columns.filter((c) => c.phaseId === phaseId).sort((a, b) => a.order - b.order);
}

/** Overall % complete for a KPI header — counts every non-cancelled item equally. */
export function projectProgress(project: ParadaProject): number {
  const items = project.nodes.filter(isParadaItem).filter((n) => n.status !== "CANCELADO");
  if (items.length === 0) return 0;
  const done = items.filter((i) => i.status === "CONCLUIDO").length;
  return Math.round((done / items.length) * 100);
}
