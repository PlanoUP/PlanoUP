"use client";

import { useState } from "react";
import { CalendarDays, Lock, X } from "lucide-react";
import { ParadaNode, ParadaNodeStatus, isParadaItem } from "@/lib/brava/paradas/types";
import { cn } from "@/lib/brava/cn";
import { STATUS_LABEL } from "./statusStyles";
import { formatPlannedRange } from "./formatPlanned";

const ITEM_STATUSES: ParadaNodeStatus[] = ["SEM_ARQUIVO", "EM_ANDAMENTO", "CONCLUIDO", "CANCELADO"];
const MARCO_STATUSES: ParadaNodeStatus[] = ["SEM_ARQUIVO", "CONCLUIDO", "CANCELADO"];

export default function ParadaNodeEditModal({
  node,
  canEdit,
  onRequestEdit,
  onClose,
  onSave,
}: {
  node: ParadaNode;
  canEdit: boolean;
  onRequestEdit: () => void;
  onClose: () => void;
  onSave: (edit: {
    status?: ParadaNodeStatus;
    fileCount?: number;
    expectedFileCount?: number;
    sharepointFolderUrl?: string;
  }) => Promise<void>;
}) {
  const item = isParadaItem(node) ? node : null;
  const [status, setStatus] = useState<ParadaNodeStatus>(node.status);
  const [fileCount, setFileCount] = useState(item?.fileCount ?? 0);
  const [expectedFileCount, setExpectedFileCount] = useState(item?.expectedFileCount ?? 1);
  const [sharepointFolderUrl, setSharepointFolderUrl] = useState(item?.sharepointFolderUrl ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const planned = formatPlannedRange(node.plannedStart, node.plannedEnd);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await onSave({
        status,
        ...(item ? { fileCount, expectedFileCount, sharepointFolderUrl } : {}),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="flex max-h-[90vh] w-full max-w-md flex-col overflow-y-auto rounded-t-brava-lg border border-brava-border bg-brava-white p-5 shadow-brava-lg sm:rounded-brava-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-bold text-brava-text-secondary">{node.code}</p>
            <h3 className="text-[15px] font-extrabold leading-snug text-brava-blue-dark">{node.title}</h3>
            {planned && (
              <p className="mt-0.5 flex items-center gap-1 text-[11.5px] font-medium text-brava-text-secondary">
                <CalendarDays className="h-3.5 w-3.5" />
                Previsto no macrocronograma: {planned}
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} className="text-brava-text-secondary hover:text-brava-text">
            <X className="h-5 w-5" />
          </button>
        </div>

        {!item && "oQueVerifica" in node && (
          <div className="mb-4 space-y-2 rounded-brava-sm border border-brava-border bg-brava-bg p-3 text-[12px] text-brava-text">
            <p>
              <span className="font-bold">O que verifica: </span>
              {node.oQueVerifica}
            </p>
            <p>
              <span className="font-bold">Quem decide: </span>
              {node.quemDecide}
            </p>
            <p>
              <span className="font-bold">Como: </span>
              {node.como}
            </p>
          </div>
        )}

        <p className="mb-1.5 text-[11.5px] font-bold uppercase tracking-wide text-brava-text-secondary">Status</p>
        <div className="mb-4 grid grid-cols-2 gap-1.5">
          {(item ? ITEM_STATUSES : MARCO_STATUSES).map((s) => (
            <button
              key={s}
              type="button"
              disabled={!canEdit}
              onClick={() => setStatus(s)}
              className={cn(
                "rounded-brava-sm border px-2 py-2 text-[12px] font-semibold transition-colors",
                status === s
                  ? "border-brava-blue bg-brava-blue text-brava-white"
                  : "border-brava-border bg-brava-white text-brava-text-secondary hover:border-brava-blue/40",
                !canEdit && "cursor-not-allowed opacity-60"
              )}
            >
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>

        {item && (
          <>
            <div className="mb-3 grid grid-cols-2 gap-3">
              <label className="text-[11.5px] font-semibold text-brava-text-secondary">
                Arquivos recebidos
                <input
                  type="number"
                  min={0}
                  disabled={!canEdit}
                  value={fileCount}
                  onChange={(e) => setFileCount(Math.max(0, Number(e.target.value)))}
                  className="mt-1 w-full rounded-brava-sm border border-brava-border px-2.5 py-1.5 text-[13px] text-brava-text disabled:opacity-60"
                />
              </label>
              <label className="text-[11.5px] font-semibold text-brava-text-secondary">
                Arquivos esperados
                <input
                  type="number"
                  min={1}
                  disabled={!canEdit}
                  value={expectedFileCount}
                  onChange={(e) => setExpectedFileCount(Math.max(1, Number(e.target.value)))}
                  className="mt-1 w-full rounded-brava-sm border border-brava-border px-2.5 py-1.5 text-[13px] text-brava-text disabled:opacity-60"
                />
              </label>
            </div>
            <label className="mb-4 block text-[11.5px] font-semibold text-brava-text-secondary">
              Link da pasta no SharePoint
              <input
                type="url"
                placeholder="https://..."
                disabled={!canEdit}
                value={sharepointFolderUrl}
                onChange={(e) => setSharepointFolderUrl(e.target.value)}
                className="mt-1 w-full rounded-brava-sm border border-brava-border px-2.5 py-1.5 text-[13px] text-brava-text disabled:opacity-60"
              />
            </label>
          </>
        )}

        {error && <p className="mb-3 text-[12px] font-semibold text-brava-danger">{error}</p>}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-brava-sm border border-brava-border py-2.5 text-[13px] font-bold text-brava-text-secondary"
          >
            {canEdit ? "Cancelar" : "Fechar"}
          </button>
          {canEdit ? (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex-1 rounded-brava-sm bg-brava-blue py-2.5 text-[13px] font-bold text-brava-white disabled:opacity-60"
            >
              {saving ? "Salvando..." : "Salvar"}
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequestEdit}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-brava-sm bg-brava-blue py-2.5 text-[13px] font-bold text-brava-white"
            >
              <Lock className="h-3.5 w-3.5" />
              Desbloquear para editar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
