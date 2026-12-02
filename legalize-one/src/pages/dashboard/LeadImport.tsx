import { ArrowLeft, FileSpreadsheet, Upload } from 'lucide-react'
import { useState, type ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/Button'
import { rowsFromCsv, type ImportResult } from '@/dashboard/crm'
import { importLeads } from '@/dashboard/crmApi'
import { Section } from '@/dashboard/FormParts'
import { listLeads } from '@/dashboard/leadsApi'
import { useFeatures } from '@/dashboard/useFeatures'
import { useWorkspace } from '@/dashboard/workspace'
import { usePageTitle } from '@/hooks/usePageTitle'
import { formatPhoneBR } from '@/utils/format'

const MAX_ROWS = 2000

/** Importação de contatos por planilha (CSV): confere duplicados antes de gravar. */
export default function LeadImport() {
  usePageTitle('Importar contatos · Painel')
  const ws = useWorkspace()
  const navigate = useNavigate()
  const features = useFeatures(ws.tenantId)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const canImport = ws.can('leads.view_all')

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    setError('')
    setResult(null)
    if (!file) return
    if (file.size > 2_000_000) return setError('Arquivo grande demais (máximo 2 MB). Divida em partes.')
    setFileName(file.name)
    try {
      const [text, existing] = await Promise.all([file.text(), listLeads(ws.tenantId)])
      const parsed = rowsFromCsv(text, existing)
      if (!parsed.rows.length && !parsed.skipped.length) return setError('Não encontramos linhas na planilha. A primeira linha precisa ter os títulos das colunas.')
      if (parsed.rows.length > MAX_ROWS) return setError(`Até ${MAX_ROWS} contatos por vez. Divida a planilha.`)
      setResult(parsed)
    } catch {
      setError('Não foi possível ler o arquivo. Salve a planilha como CSV e tente de novo.')
    }
  }

  async function confirm() {
    if (!result?.rows.length) return
    setBusy(true)
    setError('')
    try {
      const n = await importLeads(ws.tenantId, result.rows, features.saasSchema)
      navigate(`/dashboard/contatos?importados=${n}`, { replace: true })
    } catch (err) {
      setBusy(false)
      setError(err instanceof Error ? err.message : 'Não foi possível importar.')
    }
  }

  return (
    <div className="space-y-5">
      <Link to="/dashboard/contatos" className="inline-flex min-h-11 items-center gap-1.5 text-[14px] font-semibold text-navy-800">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Contatos
      </Link>
      <div>
        <h1 className="font-display text-[28px] font-bold tracking-[-0.02em] text-navy-950">Importar contatos</h1>
        <p className="mt-1 max-w-2xl text-[14.5px] text-slate">
          Traga sua lista de clientes de uma planilha. Os contatos entram como "Novo contato". Quem já existe (mesmo telefone ou e-mail) fica de fora.
        </p>
      </div>

      {!canImport ? (
        <p role="alert" className="rounded-2xl bg-red-50 p-4 text-[15px] text-red-800">
          Só o responsável pela conta importa contatos.
        </p>
      ) : (
        <Section title="1. Escolha a planilha" description="Formato CSV (no Excel ou Google Planilhas: Arquivo › Salvar/Baixar como CSV).">
          <p className="text-[14px] text-slate">
            Colunas reconhecidas: <strong>nome</strong>, <strong>telefone</strong> (ou whatsapp/celular), <strong>e-mail</strong>, <strong>etiquetas</strong> (separadas por
            vírgula) e <strong>observações</strong>. A ordem não importa.
          </p>
          <label className="mt-4 inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-navy-950/15 bg-white px-5 text-sm font-semibold text-navy-800 hover:bg-sand">
            <FileSpreadsheet className="size-4" aria-hidden="true" />
            {fileName || 'Selecionar arquivo CSV'}
            <input type="file" accept=".csv,text/csv" onChange={(e) => void onFile(e)} className="sr-only" />
          </label>
        </Section>
      )}

      {error && (
        <p role="alert" className="rounded-2xl bg-red-50 p-4 text-[15px] text-red-800">
          {error}
        </p>
      )}

      {result && (
        <Section title="2. Confira antes de importar" description={`${result.rows.length} contato(s) prontos · ${result.skipped.length} linha(s) ignorada(s).`}>
          {result.rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-[14px]">
                <thead className="text-[12.5px] text-slate">
                  <tr>
                    <th className="py-2 font-semibold">Nome</th>
                    <th className="py-2 font-semibold">Telefone</th>
                    <th className="py-2 font-semibold">E-mail</th>
                    <th className="py-2 font-semibold">Etiquetas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-950/8">
                  {result.rows.slice(0, 20).map((r, i) => (
                    <tr key={i}>
                      <td className="py-2 font-semibold text-navy-950">{r.name}</td>
                      <td className="py-2">{r.phone ? formatPhoneBR(r.phone) : '—'}</td>
                      <td className="py-2 break-all">{r.email ?? '—'}</td>
                      <td className="py-2">{r.tags.join(', ') || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {result.rows.length > 20 && <p className="mt-2 text-[13px] text-slate">… e mais {result.rows.length - 20}.</p>}
            </div>
          )}
          {result.skipped.length > 0 && (
            <details className="mt-4 text-[14px]">
              <summary className="cursor-pointer font-semibold text-navy-800">Ver linhas ignoradas</summary>
              <ul className="mt-2 space-y-1 text-slate">
                {result.skipped.slice(0, 50).map((s) => (
                  <li key={s.line}>
                    Linha {s.line}: {s.reason}
                  </li>
                ))}
              </ul>
            </details>
          )}
          <div className="mt-5 flex justify-end">
            <Button type="button" disabled={busy || !result.rows.length} onClick={() => void confirm()}>
              <Upload className="size-4" aria-hidden="true" />
              Importar {result.rows.length} contato(s)
            </Button>
          </div>
        </Section>
      )}
    </div>
  )
}
