import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Lead } from '../data/types.ts'
import {
  applyOutcome,
  dateInputToIso,
  fillScript,
  formatPhone,
  normalizePhone,
  parseMoney,
  relativeDay,
  stageFromDb,
  stageToDb,
  STAGES,
  toCsv,
  todayQueue,
  waLink,
} from './followup.ts'

const now = new Date(2026, 11, 16, 10, 0, 0)
const day = (offset: number, h = 9) => new Date(2026, 11, 16 + offset, h).toISOString()
const lead = (over: Partial<Lead>): Lead => ({
  id: Math.random().toString(36).slice(2),
  name: 'Fulano',
  phone: '84999990000',
  source: null,
  stage: 'contato',
  temperature: null,
  value: null,
  notes: null,
  nextAt: null,
  lastContactAt: null,
  createdAt: day(-5),
  example: false,
  ...over,
})

test('etapas: ida e volta com o banco', () => {
  for (const s of STAGES) assert.equal(stageFromDb(stageToDb(s.id)), s.id)
  assert.equal(stageFromDb('qualified'), 'contato')
  assert.equal(stageFromDb('qualquer'), 'novo')
})

test('fila de hoje: atrasados, depois quentes, sem fechados nem futuros', () => {
  const late = lead({ name: 'Atrasado', nextAt: day(-2) })
  const hot = lead({ name: 'Quente', nextAt: day(0, 15), temperature: 'quente' })
  const warm = lead({ name: 'Hoje', nextAt: day(0, 8) })
  const fresh = lead({ name: 'Novo', stage: 'novo' })
  const future = lead({ name: 'Amanhã', nextAt: day(1) })
  const closed = lead({ name: 'Fechado', stage: 'fechado', nextAt: day(-1) })
  const q = todayQueue([future, warm, closed, fresh, hot, late], now)
  assert.deepEqual(
    q.map((i) => `${i.lead.name}:${i.bucket}`),
    ['Atrasado:atrasado', 'Quente:hoje', 'Hoje:hoje', 'Novo:novo'],
  )
})

test('resultado em um toque recalcula etapa e próximo contato', () => {
  const base = { stage: 'novo' as const, temperature: 'morno' as const }
  const r = applyOutcome(base, 'replied', now)
  assert.equal(r.stage, 'contato')
  assert.equal(new Date(r.nextAt!).getTime() - now.getTime(), 2 * 864e5)
  assert.equal(applyOutcome(base, 'cold', now).temperature, 'frio')
  assert.equal(applyOutcome(base, 'cold', now).stage, 'frio')
  assert.equal(applyOutcome(base, 'closed', now).nextAt, null)
  assert.equal(applyOutcome({ stage: 'proposta', temperature: null }, 'no_answer', now).stage, 'proposta')
  assert.equal(applyOutcome(base, 'visit', now, day(3)).nextAt, day(3))
})

test('script troca variáveis', () => {
  assert.equal(fillScript('Oi [nome], sobre o [imóvel]! [corretor]', { name: 'Maria Souza', property: 'Casa no Centro', broker: 'João Lima' }), 'Oi Maria, sobre o Casa no Centro! João')
  assert.equal(fillScript('Oi [Nome]! Sobre o imóvel [imovel].', {}), 'Oi tudo bem! Sobre o imóvel que conversamos.')
  assert.equal(fillScript('Veja: [site]', { site: 'https://x.app/c/ana' }), 'Veja: https://x.app/c/ana')
})

test('telefone e WhatsApp', () => {
  assert.equal(normalizePhone('(84) 99999-0000'), '84999990000')
  assert.equal(normalizePhone('123'), null)
  assert.equal(formatPhone('5584999990000'), '(84) 99999-0000')
  assert.equal(waLink('84999990000', 'Olá João'), 'https://wa.me/5584999990000?text=Ol%C3%A1%20Jo%C3%A3o')
  assert.equal(waLink('5584999990000', 'x'), 'https://wa.me/5584999990000?text=x')
})

test('dinheiro, datas e CSV', () => {
  assert.equal(parseMoney('250.000,00'), 250000)
  assert.equal(parseMoney('180 mil'), 180000)
  assert.equal(parseMoney(''), null)
  assert.equal(relativeDay(day(0), now), 'hoje')
  assert.equal(relativeDay(day(1), now), 'amanhã')
  assert.equal(relativeDay(day(-3), now), 'há 3 dias')
  assert.equal(new Date(dateInputToIso('2026-12-20')!).getDate(), 20)
  const csv = toCsv(['Nome', 'Valor'], [['Ana; "A"', 1500.5]])
  assert.equal(csv, '﻿Nome;Valor\r\n"Ana; ""A""";1500,5')
})
