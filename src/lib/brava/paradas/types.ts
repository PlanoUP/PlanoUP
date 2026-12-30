// Generic "ciclo de vida de parada programada" model — one reusable engine
// (template → instance, same idiom as STAGE_TEMPLATE/buildActivitiesFromTemplate
// for tanks) that any future parada can use, whether it scopes a process unit
// (U-270, U-260, ...) or a tank. A ParadaProject is one running instance;
// everything else (phases/columns/nodes) belongs to it directly, already
// cloned from the template for its own `targets`.

/**
 * SEM_ARQUIVO (cinza/branco) — pasta sem nenhum arquivo ainda.
 * EM_ANDAMENTO (laranja) — já tem arquivo(s), mas não todos os esperados.
 * CONCLUIDO (verde) — todos os arquivos esperados já chegaram.
 * CANCELADO (riscado/apagado) — item fora do escopo desta parada.
 * Um marco (diamante) nunca usa EM_ANDAMENTO: é binário, pendente ou feito.
 */
export type ParadaNodeStatus = "SEM_ARQUIVO" | "EM_ANDAMENTO" | "CONCLUIDO" | "CANCELADO";

export type ParadaNodeKind = "ITEM" | "MARCO";

export type ParadaMarcoType = "PVC" | "PORTAO";

interface ParadaNodeBase {
  id: string;
  code: string;
  title: string;
  phaseId: string;
  columnId: string;
  order: number;
  status: ParadaNodeStatus;
  statusUpdatedAt?: string;
  statusUpdatedByName?: string;
  /**
   * Reference dates from the official macrocronograma (.mpp) — purely
   * informational ("previsto"), never edited from this panel's UI, so a
   * later cronograma revision can refresh them without touching anyone's
   * manual folder-status work. A node with no known schedule (a brand-new
   * parada built from the generic template) simply omits them.
   */
  plannedStart?: string | null;
  plannedEnd?: string | null;
}

/** One deliverable/"pasta" — the card the SharePoint folder check lands on. */
export interface ParadaItem extends ParadaNodeBase {
  kind: "ITEM";
  sharepointFolderUrl?: string | null;
  /**
   * Manual for now (editor sets it by hand); once a Microsoft Graph app
   * registration exists, a sync job can set these two the same way and
   * nothing else in the UI/engine needs to change.
   */
  fileCount?: number | null;
  expectedFileCount?: number | null;
}

/** A gate (P3-P6) or verification checkpoint (PVC) — rendered as a diamond. */
export interface ParadaMarco extends ParadaNodeBase {
  kind: "MARCO";
  marcoType: ParadaMarcoType;
  oQueVerifica: string;
  quemDecide: string;
  como: string;
  /** Renders right after this column in the flow, independent of its own columnId's item list. */
  afterColumnId: string;
}

export type ParadaNode = ParadaItem | ParadaMarco;

export interface ParadaColumn {
  id: string;
  phaseId: string;
  title: string;
  order: number;
  /** Only set for a column cloned per-target inside Execução (e.g. "U-270 (QAV)"). */
  targetLabel?: string;
}

export interface ParadaPhase {
  id: string;
  code: string;
  title: string;
  order: number;
  periodo?: string;
}

export type ParadaProjectStatus = "ATIVO" | "CONCLUIDO" | "CANCELADO";

export interface ParadaProject {
  id: string;
  title: string;
  subtitle?: string;
  docRef?: string;
  targets: string[];
  status: ParadaProjectStatus;
  phases: ParadaPhase[];
  columns: ParadaColumn[];
  nodes: ParadaNode[];
}

export function isParadaItem(node: ParadaNode): node is ParadaItem {
  return node.kind === "ITEM";
}

export function isParadaMarco(node: ParadaNode): node is ParadaMarco {
  return node.kind === "MARCO";
}
