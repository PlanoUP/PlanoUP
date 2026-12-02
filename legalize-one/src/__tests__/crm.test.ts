import { describe, expect, it } from 'vitest'
import { cleanPhone, crmMetrics, followUpQueue, parseCsv, parseTags, rowsFromCsv, suggestedMessages, type LeadLike } from '@/dashboard/crm'

const NOW = Date.parse('2026-12-02T12:00:00Z')
const day = (n: number) => new Date(NOW - n * 86_400_000).toISOString()
const lead = (p: Partial<LeadLike> & { id: string }): LeadLike => ({
  name: p.id,
  phone: null,
  status: 'new',
  channel: 'form',
  source: null,
  created_at: day(0),
  updated_at: day(0),
  ...p,
})

describe('follow-up assistido', () => {
  it('lista quem passou do prazo da etapa, sem lembrete marcado, mais parado primeiro', () => {
    const leads = [
      lead({ id: 'novo-hoje', status: 'new', created_at: day(0) }),
      lead({ id: 'novo-2d', status: 'new', created_at: day(2) }),
      lead({ id: 'atend-2d', status: 'contacted', created_at: day(10), stage_changed_at: day(2) }),
      lead({ id: 'atend-5d', status: 'contacted', created_at: day(10), stage_changed_at: day(5) }),
      lead({ id: 'tocado', status: 'qualified', created_at: day(10), stage_changed_at: day(9), last_contact_at: day(1) }),
      lead({ id: 'agendado', status: 'contacted', created_at: day(20), stage_changed_at: day(20) }),
      lead({ id: 'ganho', status: 'converted', created_at: day(30) }),
    ]
    const q = followUpQueue(leads, new Set(['agendado']), NOW)
    expect(q.map((i) => i.lead.id)).toEqual(['atend-5d', 'novo-2d'])
    expect(q[1].reason).toBe('new_unanswered')
  })

  it('mensagens sugeridas usam o primeiro nome e o imóvel, sem envio automático', () => {
    const [m] = suggestedMessages({ firstName: 'Ana', from: 'Bia Imóveis', property: 'Casa no Capim Macio', status: 'new' })
    expect(m).toContain('Ana')
    expect(m).toContain('Casa no Capim Macio')
  })
})

describe('painel comercial (só dados reais)', () => {
  it('conversão, valor em negociação e propostas', () => {
    const leads = [
      lead({ id: 'a', status: 'converted', created_at: day(3), source: 'site' }),
      lead({ id: 'b', status: 'lost', created_at: day(4), source: 'site' }),
      lead({ id: 'c', status: 'negotiation', created_at: day(5), deal_value: 400000 }),
      lead({ id: 'd', status: 'qualified', created_at: day(40), deal_value: 250000 }),
      lead({ id: 'e', status: 'new', created_at: day(1) }),
    ]
    const m = crmMetrics({
      leads,
      tasks: [{ lead_id: 'c', kind: 'visit', due_at: day(-2), done_at: null }],
      proposals: [{ lead_id: 'c', amount: 380000, status: 'open', proposed_on: '2026-12-01' }],
      events: [
        { lead_id: 'a', kind: 'status', detail: { from: 'new', to: 'contacted' }, created_at: new Date(Date.parse(day(3)) + 2 * 3_600_000).toISOString() },
        { lead_id: 'b', kind: 'contact', detail: {}, created_at: new Date(Date.parse(day(4)) + 4 * 3_600_000).toISOString() },
      ],
      days: 30,
      now: NOW,
    })
    expect(m.inPeriod).toBe(4)
    expect(m.conversionRate).toBe(0.5)
    expect(m.pipelineValue).toBe(650000)
    expect(m.pipelineWithValue).toBe(2)
    expect(m.proposalsOpen).toBe(1)
    expect(m.proposalsOpenValue).toBe(380000)
    expect(m.visitsScheduled).toBe(1)
    expect(m.medianFirstResponseHours).toBe(3)
    expect(m.bySource[0]).toEqual({ source: 'site', leads: 2, won: 1 })
  })

  it('sem decisões no período: conversão indefinida (não inventa 0%)', () => {
    const m = crmMetrics({ leads: [lead({ id: 'x' })], tasks: [], proposals: [], days: 30, now: NOW })
    expect(m.conversionRate).toBeNull()
    expect(m.medianFirstResponseHours).toBeNull()
  })
})

describe('importação por planilha', () => {
  it('lê ponto e vírgula, aspas e colunas fora de ordem; ignora duplicados e inválidos', () => {
    const csv = '﻿E-mail;Nome;WhatsApp;Etiquetas\r\nana@ex.com;Ana Souza;+55 (84) 99999-0001;"vip, investidor"\r\n;Sem contato;;\r\nbia@ex.com;Bia;84999990002;\r\nana@ex.com;Ana de novo;;\r\n;Existente;84 98888-7777;\r\n'
    const { rows, skipped } = rowsFromCsv(csv, [{ phone: '84988887777', email: null }])
    expect(rows).toEqual([
      { name: 'Ana Souza', phone: '84999990001', email: 'ana@ex.com', tags: ['vip', 'investidor'], notes: null },
      { name: 'Bia', phone: '84999990002', email: 'bia@ex.com', tags: [], notes: null },
    ])
    expect(skipped.map((s) => s.line)).toEqual([3, 5, 6])
  })

  it('vírgula como separador e campos com quebra de linha entre aspas', () => {
    expect(parseCsv('nome,obs\n"Carla","linha 1\nlinha 2"\n')).toEqual([
      ['nome', 'obs'],
      ['Carla', 'linha 1\nlinha 2'],
    ])
  })

  it('telefone e etiquetas normalizados como o banco aceita', () => {
    expect(cleanPhone('+55 84 99999-0001')).toBe('84999990001')
    expect(cleanPhone('123')).toBeNull()
    expect(parseTags(' vip, vip ,investidor,, ')).toEqual(['vip', 'investidor'])
  })
})
