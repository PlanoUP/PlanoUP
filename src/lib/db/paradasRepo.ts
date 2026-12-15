import { getSql } from "./client";
import { ensureSchema } from "./schema";
import { ParadaNodeStatus, ParadaProject } from "../brava/paradas/types";
import { PARADAS_SEED } from "../brava/paradas/data/seed";

async function ensureSeeded(): Promise<void> {
  const sql = getSql();
  const rows = await sql.query("SELECT COUNT(*)::int AS count FROM paradas");
  if (rows[0].count >= PARADAS_SEED.length) return;

  for (const parada of PARADAS_SEED) {
    await sql.query("INSERT INTO paradas (id, data) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING", [
      parada.id,
      JSON.stringify(parada),
    ]);
  }
}

export async function listParadas(): Promise<ParadaProject[]> {
  await ensureSchema();
  await ensureSeeded();
  const sql = getSql();
  const rows = await sql.query("SELECT data FROM paradas ORDER BY id");
  return rows.map((r: Record<string, unknown>) => r.data as ParadaProject);
}

export async function getParada(id: string): Promise<ParadaProject | null> {
  await ensureSchema();
  await ensureSeeded();
  const sql = getSql();
  const rows = await sql.query("SELECT data FROM paradas WHERE id = $1", [id]);
  return rows[0]?.data ?? null;
}

async function saveParada(parada: ParadaProject): Promise<void> {
  const sql = getSql();
  await sql.query("UPDATE paradas SET data = $2, updated_at = now() WHERE id = $1", [
    parada.id,
    JSON.stringify(parada),
  ]);
}

export interface ParadaNodeEdit {
  status?: ParadaNodeStatus;
  fileCount?: number;
  expectedFileCount?: number;
  /** Items only — empty string clears the link. */
  sharepointFolderUrl?: string;
}

/**
 * Manual status/file-count edit for one node (card or diamond), made by an
 * editor today. Once a Microsoft Graph sync exists, the same fields get set
 * by that job instead — the UI and this write path don't need to change.
 */
export async function updateParadaNode(
  paradaId: string,
  nodeId: string,
  edit: ParadaNodeEdit,
  editorName: string
): Promise<ParadaProject | null> {
  await ensureSchema();
  const parada = await getParada(paradaId);
  if (!parada) return null;

  const now = new Date().toISOString();
  const nodes = parada.nodes.map((n) => {
    if (n.id !== nodeId) return n;
    if (n.kind === "ITEM") {
      return {
        ...n,
        status: edit.status ?? n.status,
        fileCount: edit.fileCount ?? n.fileCount,
        expectedFileCount: edit.expectedFileCount ?? n.expectedFileCount,
        sharepointFolderUrl: edit.sharepointFolderUrl !== undefined ? edit.sharepointFolderUrl || null : n.sharepointFolderUrl,
        statusUpdatedAt: now,
        statusUpdatedByName: editorName,
      };
    }
    return {
      ...n,
      status: edit.status ?? n.status,
      statusUpdatedAt: now,
      statusUpdatedByName: editorName,
    };
  });

  const updated: ParadaProject = { ...parada, nodes };
  await saveParada(updated);
  return updated;
}
