import { cn } from "@/lib/brava/cn";
import { AGGREGATE_BAR_CLASSES } from "./statusStyles";

export default function ParadaGroupLabel({
  code,
  title,
  status,
  done,
  total,
}: {
  code: string;
  title: string;
  status: "SEM_ARQUIVO" | "EM_ANDAMENTO" | "CONCLUIDO";
  done: number;
  total: number;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3 rounded-brava-sm border px-3 py-1.5", AGGREGATE_BAR_CLASSES[status])}>
      <p className="text-[11px] font-extrabold uppercase tracking-wide">
        <span className="opacity-70">{code}</span> {title}
      </p>
      <p className="text-[10.5px] font-bold">
        {done}/{total}
      </p>
    </div>
  );
}
