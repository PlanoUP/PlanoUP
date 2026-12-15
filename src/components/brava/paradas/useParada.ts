"use client";

import { useCallback, useEffect, useState } from "react";
import { ParadaNodeStatus, ParadaProject } from "@/lib/brava/paradas/types";

interface NodeEdit {
  status?: ParadaNodeStatus;
  fileCount?: number;
  expectedFileCount?: number;
  sharepointFolderUrl?: string;
}

export function useParada(id: string) {
  const [parada, setParada] = useState<ParadaProject | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/paradas/${id}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Falha ao carregar a parada.");
      const body = await res.json();
      setParada(body.parada);
      setStatus("ready");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Falha ao carregar a parada.");
      setStatus("error");
    }
  }, [id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const updateNode = useCallback(
    async (nodeId: string, edit: NodeEdit) => {
      const res = await fetch(`/api/paradas/${id}/node`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodeId, edit }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || "Falha ao atualizar o status.");
      }
      const body = await res.json();
      setParada(body.parada);
      return body.parada as ParadaProject;
    },
    [id]
  );

  return { parada, status, errorMessage, updateNode, refresh };
}
