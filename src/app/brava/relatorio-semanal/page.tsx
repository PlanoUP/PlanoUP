"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileDown, ExternalLink, Loader2, PencilLine, Presentation } from "lucide-react";
import PageHeader from "@/components/brava/PageHeader";
import { cn } from "@/lib/brava/cn";

/**
 * Relatório semanal de tanques (PDF para envio por e-mail).
 *
 * O gerador vive na apresentação "BRAVA TANK EXPERIENCE", publicada como
 * arquivo estático em /public/brava-report/index.html (atualizado a cada
 * semana com os MPPs). Esta página a embute no Shutdown Control e chama o
 * gerador exposto em `window.BTE` (mesma origem), para o PDF sair daqui.
 */
const REPORT_SRC = "/brava-report/index.html";

type Week = { w: number; y: number };
type BteMeta = { statusDate: string; baselineDate?: string; week: Week; tanks: number };
type Bte = {
  meta: () => BteMeta;
  fullReport: (onStep?: (i: number, n: number) => void) => Promise<{ pages: number; bytes: number }>;
};

const VIEWS = [
  { key: "reportview", label: "Report da semana", icon: FileDown },
  { key: "report", label: "Observações", icon: PencilLine },
  { key: "consolidated", label: "Apresentação", icon: Presentation },
] as const;

function fmtDate(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function RelatorioSemanalPage() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [view, setView] = useState<(typeof VIEWS)[number]["key"]>("reportview");
  const [meta, setMeta] = useState<BteMeta | null>(null);
  const [status, setStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const getBte = useCallback((): Bte | null => {
    try {
      return ((frame.current?.contentWindow as unknown as { BTE?: Bte }) ?? {}).BTE ?? null;
    } catch {
      return null;
    }
  }, []);

  const readMeta = useCallback(() => {
    const b = getBte();
    if (b) setMeta(b.meta());
  }, [getBte]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (getBte()) {
        readMeta();
        window.clearInterval(id);
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [getBte, readMeta]);

  function go(key: (typeof VIEWS)[number]["key"]) {
    setView(key);
    const w = frame.current?.contentWindow;
    if (w) w.location.hash = key;
  }

  async function gerarPdf() {
    const b = getBte();
    if (!b) {
      setStatus("A apresentação ainda está carregando — tente em alguns segundos.");
      return;
    }
    setBusy(true);
    setStatus("Preparando…");
    try {
      const r = await b.fullReport((i, n) => setStatus(`Gerando página ${i} de ${n}…`));
      setStatus(`PDF gerado · ${r.pages} páginas · ${(r.bytes / 1e6).toFixed(1)} MB — anexe no e-mail.`);
    } catch (e) {
      setStatus("Falha ao gerar: " + ((e as Error)?.message || "erro"));
    } finally {
      setBusy(false);
    }
  }

  const sub = meta
    ? `Semana ${meta.week.w}/${meta.week.y} · data de status ${fmtDate(meta.statusDate)} · ${meta.tanks} tanques ATI e TAG`
    : "Carregando dados da semana…";

  return (
    <>
      <PageHeader
        crumbs={[{ label: "Visão Geral", href: "/brava" }, { label: "Relatório Semanal" }]}
        title="Relatório Semanal de Tanques"
        subtitle={sub}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`${REPORT_SRC}#${view}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-brava-sm border border-brava-border bg-brava-white px-3 py-2 text-[12.5px] font-semibold text-brava-text-secondary transition-colors hover:border-brava-blue/40 hover:text-brava-blue"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Tela cheia
            </a>
            <button
              type="button"
              onClick={gerarPdf}
              disabled={busy}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-brava-sm px-3.5 py-2 text-[12.5px] font-bold text-brava-white shadow-brava-sm transition-colors",
                busy ? "bg-brava-blue/60" : "bg-brava-blue hover:bg-brava-blue-dark"
              )}
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileDown className="h-3.5 w-3.5" />}
              Gerar PDF semanal
            </button>
          </div>
        }
      />
      <div className="px-5 py-5 sm:px-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex gap-1 rounded-brava-sm border border-brava-border bg-brava-white p-1 shadow-brava-sm">
            {VIEWS.map((v) => {
              const Icon = v.icon;
              const active = v.key === view;
              return (
                <button
                  key={v.key}
                  type="button"
                  onClick={() => go(v.key)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-brava-sm px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors",
                    active ? "bg-brava-blue text-brava-white" : "text-brava-text-secondary hover:bg-brava-bg hover:text-brava-blue-dark"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {v.label}
                </button>
              );
            })}
          </div>
          {status ? (
            <p className="text-[12.5px] font-semibold text-brava-blue-dark">{status}</p>
          ) : (
            <p className="text-[12px] text-brava-text-secondary">
              Antes de gerar: revise as observações e, em cada tanque, a atividade e o descritivo das fotos.
            </p>
          )}
        </div>
        <div className="overflow-hidden rounded-brava-md border border-brava-border bg-brava-white shadow-brava-sm">
          <iframe
            ref={frame}
            src={`${REPORT_SRC}#reportview`}
            title="BRAVA Tank Experience — relatório semanal"
            onLoad={readMeta}
            className="block h-[calc(100vh-210px)] min-h-[560px] w-full"
          />
        </div>
      </div>
    </>
  );
}
