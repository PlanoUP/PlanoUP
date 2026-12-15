import { ParadaNodeStatus } from "@/lib/brava/paradas/types";
import { STATUS_DOT_CLASSES, STATUS_LABEL } from "./statusStyles";

const ORDER: ParadaNodeStatus[] = ["SEM_ARQUIVO", "EM_ANDAMENTO", "CONCLUIDO", "CANCELADO"];

export default function ParadaStatusLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-brava-sm border border-brava-border bg-brava-white px-3.5 py-2.5">
      {ORDER.map((s) => (
        <div key={s} className="flex items-center gap-1.5 text-[11.5px] font-semibold text-brava-text-secondary">
          <span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT_CLASSES[s]}`} />
          {STATUS_LABEL[s]}
        </div>
      ))}
    </div>
  );
}
