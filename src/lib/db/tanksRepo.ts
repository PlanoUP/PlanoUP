import { getSql } from "./client";
import { ensureSchema } from "./schema";
import { Activity, Tank } from "../brava/types";
import { TANKS_SEED } from "../brava/data/tanks";
import { recalculateSchedule, deriveActivityStatus, deriveTankStatus } from "../brava/schedule-engine";
import { todayISO } from "../brava/date-utils";

/**
 * Inserts any TANKS_SEED tank whose id isn't in the table yet, and never
 * touches a row that already exists — so a first-ever run seeds the whole
 * fleet, a later code change that adds new tanks to TANKS_SEED picks those
 * up automatically, and no live edit a user already made is ever overwritten.
 * Skips the per-row upserts entirely once counts already match, since that's
 * the steady-state case hit on every poll.
 */
async function ensureSeeded(): Promise<void> {
  const sql = getSql();
  const rows = await sql.query("SELECT COUNT(*)::int AS count FROM tanks");
  if (rows[0].count >= TANKS_SEED.length) return;

  for (const tank of TANKS_SEED) {
    await sql.query("INSERT INTO tanks (id, data) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING", [
      tank.id,
      JSON.stringify(tank),
    ]);
  }
}

const PLACEHOLDER = "A definir";

/**
 * Fills in real area/product/tankType for tanks that were seeded before that
 * data was known (buildNoProject defaults to "A definir"), and promotes a
 * tank out of "Sem Projeto" once TANKS_SEED gives it a real maintenance
 * project (launched via a code update, same as every other seed change).
 *
 * Both only touch a row still at its original placeholder baseline — a real
 * value set later (seed update or live edit) is never overwritten — and are
 * self-terminating: once promoted/filled in, the row no longer matches and
 * this never fires for it again. A promoted tank has no activities or
 * progress of its own yet to lose, so adopting the seed's record wholesale
 * (keeping only its own notes, in case someone already added any) is safe.
 */
async function reconcilePlaceholderMetadata(): Promise<void> {
  const sql = getSql();
  const rows = await sql.query("SELECT data FROM tanks");
  const seedById = new Map(TANKS_SEED.map((t) => [t.id, t]));
  for (const row of rows as Record<string, unknown>[]) {
    const tank = row.data as Tank;
    const seed = seedById.get(tank.id);
    if (!seed) continue;

    if (tank.status === "SEM_PROJETO" && seed.status !== "SEM_PROJETO") {
      await saveTank({ ...seed, notes: tank.notes ?? seed.notes });
      continue;
    }

    const patch: Partial<Pick<Tank, "area" | "product" | "tankType">> = {};
    if (tank.area === PLACEHOLDER && seed.area !== PLACEHOLDER) patch.area = seed.area;
    if (tank.product === PLACEHOLDER && seed.product !== PLACEHOLDER) patch.product = seed.product;
    if (tank.tankType === PLACEHOLDER && seed.tankType !== PLACEHOLDER) patch.tankType = seed.tankType;
    if (Object.keys(patch).length > 0) {
      await saveTank({ ...tank, ...patch });
    }
  }
}

/**
 * One-time sync of the 2026 program's 9 tanks to the real figures from the
 * "Relatório de Acompanhamento de Tanques" (Centro de Intervenções ATI/TAG
 * Guamaré, rev. 13, corte 21/10/2026) — these rows already existed with
 * generic placeholder dates/progress from before that report was available
 * (e.g. 2023 completion dates, or a just-launched 0%/day-one state), which
 * ensureSeeded/reconcilePlaceholderMetadata don't touch since the rows
 * aren't SEM_PROJETO and their area/product fields aren't the placeholder
 * value. Each check targets the exact stale value being replaced, so this
 * is self-terminating per tank: once overwritten with the corrected
 * TANKS_SEED record, the condition no longer matches and it never fires
 * again for that tank (same idiom as reconcilePlaceholderMetadata above).
 */
const OCT_2026_REPORT_SYNC: { tankId: string; stillStale: (tank: Tank) => boolean }[] = [
  { tankId: "tq-41002", stillStale: (t) => t.activities[0]?.actualStart === "2023-01-04" },
  { tankId: "tq-6313002", stillStale: (t) => t.activities[0]?.actualStart === "2024-05-27" },
  { tankId: "tq-6313006", stillStale: (t) => t.activities[0]?.actualStart === "2024-12-01" },
  { tankId: "tq-41005", stillStale: (t) => t.activities[0]?.actualStart === "2023-02-01" },
  { tankId: "tq-1222-25", stillStale: (t) => t.activities[0]?.baselineStart === "2026-10-14" },
  { tankId: "tq-1222-33", stillStale: (t) => t.activities[0]?.baselineStart === "2026-10-14" },
  { tankId: "tq-6313004", stillStale: (t) => t.activities[0]?.baselineStart === "2026-10-14" },
  { tankId: "tq-1222-36", stillStale: (t) => t.activities[0]?.baselineStart === "2026-08-03" },
];

async function reconcileOctober2026ReportSync(): Promise<void> {
  const seedById = new Map(TANKS_SEED.map((t) => [t.id, t]));
  for (const { tankId, stillStale } of OCT_2026_REPORT_SYNC) {
    const seed = seedById.get(tankId);
    if (!seed) continue;
    const tank = await getTank(tankId);
    if (!tank || !stillStale(tank)) continue;
    await saveTank({ ...seed, notes: tank.notes ?? seed.notes });
  }
}

/**
 * TQ-6313005 was wrongly marked CONCLUIDO forever (its 2022–2023 cycle
 * really finished, but it has an unregistered new 2027 maintenance cycle
 * per the CAPEX 2026-2031 budget) — reclassify it as PROGRAMADO like the
 * corrected TANKS_SEED entry. Unlike reconcileOctober2026ReportSync above,
 * this adopts the seed's notes wholesale instead of preserving whatever
 * was already on the row: the whole point of the fix is that the new notes
 * fold in the 2022-2023 history that the old CONCLUIDO row's structured
 * activities used to carry, so keeping the old (plain scope-text) notes
 * here would silently lose that history in production.
 *
 * Checks the NOTES, not the status: an earlier version of this fix (now
 * corrected) checked `status === "CONCLUIDO"` and had already flipped the
 * live row to PROGRAMADO — with the old notes still on it — by the time
 * this version shipped, so a status-based check would never find anything
 * to do again. Checking for the new notes' own prefix instead means this
 * still self-terminates (once the prefix is there, it stays there) but
 * also actually fixes a row the earlier buggy pass already half-fixed.
 */
const TQ_6313005_HISTORY_PREFIX = "Ciclo de manutenção 2022–2023 concluído";

async function reconcileTq6313005Reclassification(): Promise<void> {
  const seed = TANKS_SEED.find((t) => t.id === "tq-6313005");
  if (!seed) return;
  const tank = await getTank("tq-6313005");
  if (!tank || tank.notes?.startsWith(TQ_6313005_HISTORY_PREFIX)) return;
  await saveTank(seed);
}

/**
 * TQ-1222-21/44 and TQ-27001/27009 were briefly PROGRAMADO (placeholder
 * 2026/2027 baseline dates, no real confirmed stop); TQ-1222-62/27010 were
 * ATRASADO/CRITICO. User confirmed none of the 6 are actually scheduled or
 * in maintenance this cycle — only the 8 tanks with real video evidence
 * are — so TANKS_SEED now has all 6 back as SEM_PROJETO. Adopts the seed
 * wholesale (same reasoning as reconcileTq6313005Reclassification: these
 * rows never carried anything beyond placeholder scope-text notes, nothing
 * worth preserving over a clean reset). Each entry's own `stillStale`
 * check is the exact status it needs to still have to need fixing, so this
 * is self-terminating per tank — once a row is SEM_PROJETO again, it no
 * longer matches and this never touches it a second time, same idiom as
 * reconcileOctober2026ReportSync above.
 */
const DEMOTED_TO_NO_PROJECT: { tankId: string; stillStale: (tank: Tank) => boolean }[] = [
  { tankId: "tq-1222-21", stillStale: (t) => t.status === "PROGRAMADO" },
  { tankId: "tq-1222-44", stillStale: (t) => t.status === "PROGRAMADO" },
  { tankId: "tq-27001", stillStale: (t) => t.status === "PROGRAMADO" },
  { tankId: "tq-27009", stillStale: (t) => t.status === "PROGRAMADO" },
  { tankId: "tq-1222-62", stillStale: (t) => t.status === "ATRASADO" },
  { tankId: "tq-27010", stillStale: (t) => t.status === "CRITICO" },
];

async function reconcileDemotedToNoProject(): Promise<void> {
  const seedById = new Map(TANKS_SEED.map((t) => [t.id, t]));
  for (const { tankId, stillStale } of DEMOTED_TO_NO_PROJECT) {
    const seed = seedById.get(tankId);
    if (!seed) continue;
    const tank = await getTank(tankId);
    if (!tank || !stillStale(tank)) continue;
    await saveTank(seed);
  }
}

/**
 * Physical-progress update the user gave directly on 05/11/2026 for 5 of
 * the 8 real tanks (a fuller cronograma is coming separately later — this
 * is just the headline % for now). Each `currentOrder`/`currentProgress`
 * pair in TANKS_SEED was picked so weightedProgress() lands on exactly the
 * number given, same "equivalent template position" approach as the rev.
 * 13 report figures above — the stage name isn't claimed to be the real
 * one, only the overall percentage. `stillStale` checks the ATUAL
 * activity's own progress field against its previous value, since that's
 * what uniquely marks a row as not yet carrying this update (unlike
 * baselineStart or notes, which this change doesn't touch) — self-
 * terminating the same way once the row has the new progress.
 */
const PROGRESS_UPDATE_NOV_2026: { tankId: string; stillStale: (tank: Tank) => boolean }[] = [
  { tankId: "tq-1222-25", stillStale: (t) => t.activities.find((a) => a.status === "ATUAL")?.progress === 33 },
  { tankId: "tq-1222-33", stillStale: (t) => t.activities.find((a) => a.status === "ATUAL")?.progress === 58 },
  { tankId: "tq-1222-36", stillStale: (t) => t.activities.find((a) => a.status === "ATUAL")?.progress === 16 },
  { tankId: "tq-6313004", stillStale: (t) => t.activities.find((a) => a.status === "ATUAL")?.progress === 44 },
  { tankId: "tq-1222-35", stillStale: (t) => t.activities.find((a) => a.status === "ATUAL")?.progress === 55 },
];

async function reconcileProgressUpdateNov2026(): Promise<void> {
  const seedById = new Map(TANKS_SEED.map((t) => [t.id, t]));
  for (const { tankId, stillStale } of PROGRESS_UPDATE_NOV_2026) {
    const seed = seedById.get(tankId);
    if (!seed) continue;
    const tank = await getTank(tankId);
    if (!tank || !stillStale(tank)) continue;
    await saveTank({ ...seed, notes: tank.notes ?? seed.notes });
  }
}

/**
 * Real .mpp cronograma import (05/11/2026) for the same 5 tanks as
 * PROGRESS_UPDATE_NOV_2026 above — supersedes that quick headline-%
 * update with the actual project schedule (14-15 real phases per tank,
 * via buildFromSchedule, instead of the 11-stage generic template). A row
 * still on the old template always has exactly 11 activities; once it's
 * replaced by the real schedule it has 14 or 15, so the length itself is
 * what tells this apart — self-terminating the same way as every other
 * reconciliation here.
 */
const SCHEDULE_IMPORT_NOV_2026: { tankId: string; expectedLength: number }[] = [
  { tankId: "tq-1222-25", expectedLength: 14 },
  { tankId: "tq-1222-33", expectedLength: 14 },
  { tankId: "tq-1222-36", expectedLength: 14 },
  { tankId: "tq-1222-35", expectedLength: 14 },
  { tankId: "tq-6313004", expectedLength: 15 },
];

async function reconcileScheduleImportNov2026(): Promise<void> {
  const seedById = new Map(TANKS_SEED.map((t) => [t.id, t]));
  for (const { tankId, expectedLength } of SCHEDULE_IMPORT_NOV_2026) {
    const seed = seedById.get(tankId);
    if (!seed) continue;
    const tank = await getTank(tankId);
    if (!tank || tank.activities.length === expectedLength) continue;
    await saveTank({ ...seed, notes: tank.notes ?? seed.notes });
  }
}

/**
 * TQ-41004's new revitalização cycle (10/12/2026) — same idiom as
 * SCHEDULE_IMPORT_NOV_2026 above, just a later batch: this row was still
 * sitting on its 2023 cycle's generic 11-stage template (CONCLUIDO), with
 * no real schedule for the brand-new 2026/2027 parada at all. The seed now
 * carries the real 14-stage schedule (all at progress 0 — nothing in this
 * new cycle has actually started yet), so the activity count alone tells
 * old from new apart, same self-terminating check as above.
 */
const SCHEDULE_IMPORT_DEC_2026: { tankId: string; expectedLength: number }[] = [
  { tankId: "tq-41004", expectedLength: 14 },
];

async function reconcileScheduleImportDec2026(): Promise<void> {
  const seedById = new Map(TANKS_SEED.map((t) => [t.id, t]));
  for (const { tankId, expectedLength } of SCHEDULE_IMPORT_DEC_2026) {
    const seed = seedById.get(tankId);
    if (!seed) continue;
    const tank = await getTank(tankId);
    if (!tank || tank.activities.length === expectedLength) continue;
    await saveTank({ ...seed, notes: tank.notes ?? seed.notes });
  }
}

/**
 * Follow-up fix for the schedule import right above: unlike every other
 * tank in that batch, TQ-41004's pre-import notes were just the plain
 * scope text (not something worth keeping over the seed's own notes), so
 * `tank.notes ?? seed.notes` above kept the stale text instead of the new
 * one that folds in the 2023 cycle's history — same gap, same fix, as
 * reconcileTq6313005Reclassification above. Checks for the new notes' own
 * prefix, so it self-terminates once applied.
 */
const TQ_41004_HISTORY_PREFIX = "Ciclo de manutenção 2023 concluído";

async function reconcileTq41004NotesHistory(): Promise<void> {
  const seed = TANKS_SEED.find((t) => t.id === "tq-41004");
  if (!seed) return;
  const tank = await getTank("tq-41004");
  if (!tank || tank.notes?.startsWith(TQ_41004_HISTORY_PREFIX)) return;
  await saveTank(seed);
}

/**
 * Duration/planned-date correction (10/12/2026) from newer, more detailed
 * .mpp cronograma files for 5 tanks already on the real schedule — only
 * durationDays/plannedStart/plannedEnd move, on 13 of each tank's 14 (or
 * 15) stages. MATERIAIS is deliberately excluded everywhere: on every real
 * tank checked, its actual plannedEnd/progress tracks a much broader,
 * ongoing procurement/logistics process than the short same-named leaf
 * node in any of these .mpp files, so overwriting it from the file would
 * corrupt already-recorded, in-progress execution data. The same reasoning
 * excludes any stage outside the 14 known keys (e.g. TQ-6313004's own
 * DOCUMENTAÇÃO NECESSÁRIA) — there's no corresponding data for it in the
 * new files, so it's left alone. progress/actualStart/actualEnd/status and
 * baselineStart/baselineEnd are untouched for every activity: this updates
 * the plan, never the recorded execution. stillStale checks
 * RETORNO_OPERACIONAL's own plannedEnd against its previous value, which
 * this change moves for every one of these 5 tanks — self-terminating the
 * same way as the other reconciliations above.
 */
const DURATION_DATE_UPDATE_DEC_2026: { tankId: string; stillStale: (tank: Tank) => boolean }[] = [
  { tankId: "tq-1222-35", stillStale: (t) => t.activities.find((a) => a.stageKey === "RETORNO_OPERACIONAL")?.plannedEnd === "2027-01-25" },
  { tankId: "tq-1222-36", stillStale: (t) => t.activities.find((a) => a.stageKey === "RETORNO_OPERACIONAL")?.plannedEnd === "2027-04-15" },
  { tankId: "tq-1222-25", stillStale: (t) => t.activities.find((a) => a.stageKey === "RETORNO_OPERACIONAL")?.plannedEnd === "2027-04-02" },
  { tankId: "tq-1222-33", stillStale: (t) => t.activities.find((a) => a.stageKey === "RETORNO_OPERACIONAL")?.plannedEnd === "2027-03-30" },
  { tankId: "tq-6313004", stillStale: (t) => t.activities.find((a) => a.stageKey === "RETORNO_OPERACIONAL")?.plannedEnd === "2027-03-12" },
];

async function reconcileDurationDateUpdateDec2026(): Promise<void> {
  const seedById = new Map(TANKS_SEED.map((t) => [t.id, t]));
  for (const { tankId, stillStale } of DURATION_DATE_UPDATE_DEC_2026) {
    const seed = seedById.get(tankId);
    if (!seed) continue;
    const tank = await getTank(tankId);
    if (!tank || !stillStale(tank)) continue;
    await saveTank({ ...seed, notes: tank.notes ?? seed.notes });
  }
}

export async function listTanks(): Promise<Tank[]> {
  await ensureSchema();
  await ensureSeeded();
  await reconcilePlaceholderMetadata();
  await reconcileOctober2026ReportSync();
  await reconcileTq6313005Reclassification();
  await reconcileDemotedToNoProject();
  await reconcileProgressUpdateNov2026();
  await reconcileScheduleImportNov2026();
  await reconcileScheduleImportDec2026();
  await reconcileTq41004NotesHistory();
  await reconcileDurationDateUpdateDec2026();
  const sql = getSql();
  const rows = await sql.query("SELECT data FROM tanks ORDER BY id");
  return rows.map((r: Record<string, unknown>) => r.data as Tank);
}

export async function getTank(id: string): Promise<Tank | null> {
  const sql = getSql();
  const rows = await sql.query("SELECT data FROM tanks WHERE id = $1", [id]);
  return rows[0]?.data ?? null;
}

async function saveTank(tank: Tank): Promise<void> {
  const sql = getSql();
  await sql.query("UPDATE tanks SET data = $2, updated_at = now() WHERE id = $1", [
    tank.id,
    JSON.stringify(tank),
  ]);
}

/**
 * A `status` in the patch is a request, not a direct write: it's run
 * through deriveTankStatus (CRITICO/SEM_PROJETO excepted, see there) so it
 * can't end up contradicting what the activities actually say — e.g.
 * picking CONCLUIDO here only sticks if every activity really is, which is
 * also what makes this call idempotent-safe against a stale/delayed
 * duplicate landing after a later edit (resetTankExecution, another
 * activity edit) already moved the tank on: it reconciles instead of
 * blindly clobbering whatever's there.
 */
export async function updateTankMeta(
  tankId: string,
  patch: Partial<Pick<Tank, "status" | "notes" | "responsible">>
): Promise<Tank | null> {
  await ensureSchema();
  const tank = await getTank(tankId);
  if (!tank) return null;
  const status = patch.status !== undefined ? deriveTankStatus(tank.activities, patch.status, todayISO()) : tank.status;
  const updated: Tank = { ...tank, ...patch, status };
  await saveTank(updated);
  return updated;
}

interface ActivityEdit {
  plannedStart?: string;
  durationDays?: number;
  progress?: number;
  /** An empty string explicitly clears the field — omitting it leaves the stored value untouched. */
  actualStart?: string;
  actualEnd?: string;
}

/**
 * Mirrors the exact reducer logic the client used to run itself against
 * localStorage, plus a final pass that re-derives every activity's status
 * (and the tank's own) from the resulting dates/progress — see
 * deriveActivityStatus/deriveTankStatus. Runs on every edit, not just ones
 * that touch progress/actual dates, because shifting an upstream activity's
 * planned dates (recalculateSchedule) can push a downstream one's planned
 * end across "today", flipping it between ATUAL and ATRASADO.
 */
export async function updateTankActivity(
  tankId: string,
  activityId: string,
  edit: ActivityEdit
): Promise<Tank | null> {
  await ensureSchema();
  const tank = await getTank(tankId);
  if (!tank) return null;

  let activities = tank.activities;
  if (edit.plannedStart !== undefined || edit.durationDays !== undefined) {
    activities = recalculateSchedule(activities, activityId, {
      plannedStart: edit.plannedStart,
      durationDays: edit.durationDays,
    });
  }
  if (edit.progress !== undefined || edit.actualStart !== undefined || edit.actualEnd !== undefined) {
    activities = activities.map((a) =>
      a.id === activityId
        ? {
            ...a,
            progress: edit.progress ?? a.progress,
            actualStart: edit.actualStart !== undefined ? edit.actualStart || undefined : a.actualStart,
            actualEnd: edit.actualEnd !== undefined ? edit.actualEnd || undefined : a.actualEnd,
          }
        : a
    );
  }

  const today = todayISO();
  activities = activities.map((a) => ({ ...a, status: deriveActivityStatus(a, today) }));
  const status = deriveTankStatus(activities, tank.status, today);

  const updated: Tank = { ...tank, status, activities };
  await saveTank(updated);
  return updated;
}

/**
 * Clears every activity's real-execution data (dates + progress) back to a
 * clean not-yet-started state, re-captures baseline from the CURRENT
 * planned dates, then re-derives status from scratch — the one-click fix
 * for a tank whose plan was edited into a new window while its old
 * execution data (a leftover CONCLUIDO/real dates from a previous cycle)
 * was left behind.
 *
 * Re-capturing baseline matters just as much as clearing the real dates:
 * baseline is normally never touched after it's first set (it's the fixed
 * reference deviation is measured against), but a tank being redone years
 * later for a genuinely new cycle needs a new reference too — otherwise
 * "Desvio" keeps comparing the new plan against the OLD cycle's baseline
 * (a multi-year gap that reads as a wild deviation), and the Gantt's time
 * axis has to stretch to cover both, cramming years of month labels into a
 * fixed-width chart until they're unreadable.
 */
export async function resetTankExecution(tankId: string): Promise<Tank | null> {
  await ensureSchema();
  const tank = await getTank(tankId);
  if (!tank) return null;

  const today = todayISO();
  const activities = tank.activities.map((a) => {
    const reset: Activity = {
      ...a,
      progress: 0,
      actualStart: undefined,
      actualEnd: undefined,
      baselineStart: a.plannedStart,
      baselineEnd: a.plannedEnd,
    };
    return { ...reset, status: deriveActivityStatus(reset, today) };
  });
  const status = deriveTankStatus(activities, tank.status, today);

  const updated: Tank = { ...tank, status, activities };
  await saveTank(updated);
  return updated;
}

export async function resetTanksToSeed(): Promise<void> {
  await ensureSchema();
  const sql = getSql();
  for (const tank of TANKS_SEED) {
    await sql.query(
      "INSERT INTO tanks (id, data, updated_at) VALUES ($1, $2, now()) ON CONFLICT (id) DO UPDATE SET data = $2, updated_at = now()",
      [tank.id, JSON.stringify(tank)]
    );
  }
}
