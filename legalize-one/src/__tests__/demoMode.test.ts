import { describe, expect, test } from 'vitest'
import { DEMO } from '@/demo/fixtures'
import { DEMO_URL, demoFetch } from '@/demo/server'

// Ambiente de teste sem sessionStorage: o banco fictício segue só em memória (mesmo comportamento).
const rest = (path: string, init?: RequestInit) => demoFetch(`${DEMO_URL}/rest/v1/${path}`, init)

describe('demonstração do corretor (banco fictício no navegador)', () => {
  test('nunca usa o endereço do Supabase real', () => {
    expect(DEMO_URL).toMatch(/\.invalid$/)
  })

  test('lista contatos da conta fictícia com filtro e ordem', async () => {
    const res = await rest(`leads?select=*&tenant_id=eq.${DEMO.tenantId}&order=created_at.desc`)
    const rows = (await res.json()) as { name: string; status: string }[]
    expect(rows.length).toBeGreaterThan(10)
    expect(rows[0].name).toBe('Carla Mendes')
    expect(new Set(rows.map((r) => r.status))).toContain('proposal')
  })

  test('mudar a etapa vale só na demonstração e persiste na aba', async () => {
    const [first] = (await (await rest('leads?select=id&status=eq.new&order=created_at.desc')).json()) as { id: string }[]
    await rest(`leads?id=eq.${first.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'qualified' }) })
    const [after] = (await (await rest(`leads?select=status&id=eq.${first.id}`)).json()) as { status: string }[]
    expect(after.status).toBe('qualified')
  })

  test('contato enviado pelo site do corretor entra no CRM como "Novo contato"', async () => {
    const res = await rest('rpc/submit_broker_lead', {
      method: 'POST',
      body: JSON.stringify({ p_broker_slug: 'demo', p_channel: 'form', p_name: 'Visitante', p_phone: '84988881234' }),
    })
    expect(res.status).toBe(200)
    const rows = (await (await rest('leads?select=name,status&name=eq.Visitante')).json()) as { status: string }[]
    expect(rows).toEqual([{ name: 'Visitante', status: 'new' }].map((r) => expect.objectContaining(r)))
  })

  test('envio de arquivos fica desligado', async () => {
    const res = await demoFetch(`${DEMO_URL}/storage/v1/object/tenant-assets/x.webp`, { method: 'POST' })
    expect(res.status).toBe(403)
  })
})
