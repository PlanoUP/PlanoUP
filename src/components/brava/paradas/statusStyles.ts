import { ParadaNodeStatus } from "@/lib/brava/paradas/types";

export const STATUS_LABEL: Record<ParadaNodeStatus, string> = {
  SEM_ARQUIVO: "Sem arquivo",
  EM_ANDAMENTO: "Em andamento",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
};

/** Card background/border/text classes per status — shared by items and marcos so the legend always matches what's on screen. */
export const STATUS_CARD_CLASSES: Record<ParadaNodeStatus, string> = {
  SEM_ARQUIVO: "border-brava-border bg-brava-white text-brava-text-secondary",
  EM_ANDAMENTO: "border-brava-warning-border bg-brava-warning-bg text-brava-text",
  CONCLUIDO: "border-brava-success-border bg-brava-success-bg text-brava-text",
  CANCELADO: "border-brava-border bg-brava-bg text-brava-text-secondary/60",
};

export const STATUS_DOT_CLASSES: Record<ParadaNodeStatus, string> = {
  SEM_ARQUIVO: "bg-brava-border",
  EM_ANDAMENTO: "bg-brava-warning",
  CONCLUIDO: "bg-brava-success",
  CANCELADO: "bg-brava-text-secondary/50",
};

/** The 3-way roll-up used for phases/columns (no CANCELADO at that level). */
export const AGGREGATE_BAR_CLASSES: Record<"SEM_ARQUIVO" | "EM_ANDAMENTO" | "CONCLUIDO", string> = {
  SEM_ARQUIVO: "border-brava-border bg-brava-bg text-brava-text-secondary",
  EM_ANDAMENTO: "border-brava-warning-border bg-brava-warning-bg text-brava-warning",
  CONCLUIDO: "border-brava-success-border bg-brava-success-bg text-brava-success",
};
