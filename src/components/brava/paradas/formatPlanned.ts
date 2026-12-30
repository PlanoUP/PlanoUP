import { parseISO } from "@/lib/brava/date-utils";

/** Compact dd/mm for a planned-date range on a card — the year rarely adds anything at this density. */
function ddmm(iso: string): string {
  const d = parseISO(iso);
  return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function formatPlannedRange(start?: string | null, end?: string | null): string | null {
  if (!start && !end) return null;
  if (start && end && start !== end) return `${ddmm(start)} – ${ddmm(end)}`;
  return ddmm((start || end) as string);
}
