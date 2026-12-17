// Follow-up do Corretor (migration 0021): conta por código, isolamento, scripts, interesses e resultado do contato.
// Rodar: npm run test:db
import { PGlite } from '@electric-sql/pglite'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { after, before, describe, test } from 'node:test'

const root = new URL('..', import.meta.url)
const sql = (path) => readFileSync(new URL(path, root), 'utf8')

const U = {
  ana: 'a1111111-1111-4111-8111-111111111111',
  bia: 'b2222222-2222-4222-8222-222222222222',
  eve: 'e5555555-5555-4555-8555-555555555555',
  platform: 'f4444444-4444-4444-8444-444444444444',
  agencyOwner: 'c3333333-3333-4333-8333-333333333333',
  buyer: 'd6666666-6666-4666-8666-666666666666',
  late: 'd7777777-7777-4777-8777-777777777777',
  pro: 'a8888888-8888-4888-8888-888888888888',
  essencial: 'a9999999-9999-4999-8999-999999999999',
  early: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
}
const CODE = 'CORRETOR-97-TESTE'

let db

async function as(who, fn, aal = who === 'platform' ? 'aal2' : 'aal1') {
  if (who === 'service') {
    await db.exec(`select set_config('request.jwt.claim.sub', '', false), set_config('request.jwt.claims', '', false); set role service_role;`)
  } else if (who === 'anon') {
    await db.exec(`select set_config('request.jwt.claim.sub', '', false), set_config('request.jwt.claims', '', false); set role anon;`)
  } else if (who === 'server') {
    await db.exec(`select set_config('request.jwt.claim.sub', '', false), set_config('request.jwt.claims', '', false); reset role;`)
  } else {
    const claims = JSON.stringify({ sub: U[who], aal })
    await db.exec(`select set_config('request.jwt.claim.sub', '${U[who]}', false), set_config('request.jwt.claims', '${claims}', false); set role authenticated;`)
  }
  try {
    return await fn()
  } finally {
    await db.exec('reset role;')
  }
}
const q = async (text, params = []) => (await db.query(text, params)).rows
const one = async (text, params = []) => (await q(text, params))[0]
async function rejects(promise, pattern) {
  await assert.rejects(promise, (err) => {
    assert.match(String(err.message), pattern)
    return true
  })
}
const redeem = (who, code, name = 'Corretor Teste', phone = '84999990000') =>
  as(who, () => one(`select public.create_followup_account($1, $2, $3, 'Natal') as r`, [code, name, phone]).then((x) => x.r))

before(async () => {
  db = new PGlite()
  await db.exec(sql('tests/supabase-shim.sql'))
  for (const file of readdirSync(new URL('migrations/', root)).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(sql(`migrations/${file}`))
  }
  await db.exec(sql('seed.sql'))
  for (const [name, id] of Object.entries(U)) {
    await q(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, `${name}@example.com`, '{}'])
  }
  await q(`update public.profiles set is_platform_admin = true where id = $1`, [U.platform])
})

after(async () => {
  await db?.close()
})

describe('Follow-up do Corretor', () => {
  test('plano existe inativo, com CRM e sem site público; planos antigos intactos', async () => {
    const p = await one(`select active, audience, setup_fee, monthly_fee, features from public.plans where code = 'followup_corretor'`)
    assert.equal(p.active, false)
    assert.equal(p.audience, 'solo')
    assert.equal(Number(p.setup_fee), 97)
    assert.equal(p.features.crm, true)
    assert.equal(p.features.public_site, false)
  })

  test('código: só o admin cadastra; visitante não executa nada', async () => {
    await rejects(as('ana', () => q(`select public.platform_set_followup_code($1)`, [CODE])), /not_allowed|permission/i)
    await as('platform', () => q(`select public.platform_set_followup_code($1, 'teste')`, [CODE]))
    const stored = await one(`select code_hash, label from private.followup_access_codes`)
    assert.notEqual(stored.code_hash, CODE)
    assert.equal(stored.label, 'teste')
    await rejects(as('anon', () => q(`select public.create_followup_account($1, 'x')`, [CODE])), /permission denied/)
    await rejects(as('ana', () => q(`select * from private.followup_access_codes`)), /permission denied/)
  })

  test('código errado não cria conta; limite de tentativas por hora', async () => {
    const r = await redeem('eve', 'ERRADO-123')
    assert.deepEqual(r, { ok: false, error: 'invalid_code' })
    for (let i = 0; i < 7; i++) await redeem('eve', `ERRADO-${i}`)
    const blocked = await redeem('eve', CODE)
    assert.deepEqual(blocked, { ok: false, error: 'too_many_attempts' })
    assert.equal((await one(`select count(*)::int n from public.tenant_members where user_id = $1`, [U.eve])).n, 0)
  })

  test('código certo cria conta ativa, sem site público; código é de uso único', async () => {
    const r = await redeem('ana', ' corretor-97-teste ', 'Ana Corretora')
    assert.equal(r.ok, true)
    const t = await one(`select status, plan_code, kind from public.tenants where id = $1`, [r.tenant_id])
    assert.deepEqual(t, { status: 'active', plan_code: 'followup_corretor', kind: 'solo' })
    const b = await one(`select name, public_profile, profile_slug, whatsapp, city from public.brokers where tenant_id = $1`, [r.tenant_id])
    // Essencial: endereço do site já reservado (para um upgrade futuro), mas fora do ar.
    assert.match(b.profile_slug, /^ana-corretora/)
    assert.deepEqual({ ...b, profile_slug: undefined }, { name: 'Ana Corretora', public_profile: false, profile_slug: undefined, whatsapp: '84999990000', city: 'Natal' })
    const s = await one(`select status, current_period_end from public.subscriptions where tenant_id = $1`, [r.tenant_id])
    assert.equal(s.status, 'active')
    assert.equal(s.current_period_end, null)
    assert.deepEqual(await redeem('ana', CODE), { ok: false, error: 'already_has_account' })
    // Mesmo código, outra pessoa: não vale mais (nada de código compartilhado).
    assert.deepEqual(await redeem('bia', CODE, 'Bia'), { ok: false, error: 'invalid_code' })
    assert.equal((await one(`select redeemed_count from private.followup_access_codes`)).redeemed_count, 1)
    // Código novo gerado pelo admin para a Bia: formato legível, guardado só como hash, uso único.
    await rejects(as('ana', () => q(`select public.platform_new_followup_code()`)), /not_allowed|permission/i)
    const gen = (await as('platform', () => one(`select public.platform_new_followup_code('followup_corretor', 'pix bia') as c`))).c
    assert.match(gen, /^ESS-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/)
    assert.equal((await one(`select count(*)::int n from private.followup_access_codes where code_hash = $1`, [gen])).n, 0)
    assert.equal((await redeem('bia', gen.toLowerCase(), 'Bia')).ok, true)
  })

  test('código desativado deixa de funcionar', async () => {
    await as('platform', () => q(`select public.platform_set_followup_code($1, null, false)`, [CODE]))
    assert.deepEqual(await redeem('agencyOwner', CODE), { ok: false, error: 'invalid_code' })
    await as('platform', () => q(`select public.platform_set_followup_code($1, null, true)`, [CODE]))
  })

  test('isolamento: cada corretor vê só os próprios contatos, imóveis, scripts e interesses', async () => {
    const tenantOf = async (who) => (await one(`select tenant_id from public.tenant_members where user_id = $1`, [U[who]])).tenant_id
    const ta = await tenantOf('ana')
    const tb = await tenantOf('bia')
    const brokerOf = async (t) => (await one(`select id from public.brokers where tenant_id = $1`, [t])).id

    const leadA = await as('ana', () =>
      one(`insert into public.leads (tenant_id, broker_id, name, phone, channel, source) values ($1, $2, 'Carlos', '84988887777', 'whatsapp', 'Indicação') returning id`, [
        ta,
        null,
      ]),
    )
    const propA = await as('ana', async () =>
      one(`insert into public.properties (tenant_id, slug, title, type, purpose, status, price) values ($1, 'casa-a', 'Casa A', 'casa', 'venda', 'draft', 250000) returning id`, [ta]),
    )
    const propB = await as('bia', () =>
      one(`insert into public.properties (tenant_id, slug, title, type, purpose, status) values ($1, 'casa-b', 'Casa B', 'casa', 'venda', 'draft') returning id`, [tb]),
    )
    await as('ana', () => q(`insert into public.lead_property_interests (tenant_id, lead_id, property_id) values ($1, $2, $3)`, [ta, leadA.id, propA.id]))
    // Imóvel de outra conta: barrado (chave do mesmo tenant ou política).
    await rejects(
      as('ana', () => q(`insert into public.lead_property_interests (tenant_id, lead_id, property_id) values ($1, $2, $3)`, [ta, leadA.id, propB.id])),
      /foreign key|violates|row-level/,
    )
    await as('ana', () => q(`insert into public.followup_scripts (tenant_id, stage, title, body) values ($1, 'first_contact', 'Oi', 'Olá [nome]!')`, [ta]))
    await rejects(
      as('bia', () => q(`insert into public.followup_scripts (tenant_id, stage, title, body) values ($1, 'first_contact', 'Oi', 'invasão')`, [ta])),
      /row-level security/,
    )

    const bSees = await as('bia', async () => ({
      leads: (await q(`select id from public.leads`)).length,
      props: (await q(`select id from public.properties`)).length,
      scripts: (await q(`select id from public.followup_scripts`)).length,
      interests: (await q(`select lead_id from public.lead_property_interests`)).length,
    }))
    assert.deepEqual(bSees, { leads: 0, props: 1, scripts: 0, interests: 0 })
    const aSees = await as('ana', async () => (await q(`select lead_id from public.lead_property_interests`)).length)
    assert.equal(aSees, 1)
    assert.ok(await brokerOf(ta))

    // Sem site público: não publica imóvel.
    await rejects(as('ana', () => q(`update public.properties set status = 'published' where id = $1`, [propA.id])), /plan_feature_unavailable:public_site/)
    // Reservado e vendido funcionam.
    await as('ana', () => q(`update public.properties set reserved = true where id = $1`, [propA.id]))
    await as('ana', () => q(`update public.properties set status = 'sold' where id = $1`, [propA.id]))
  })

  test('resultado do contato: etapa, próximo contato e histórico; outra conta barrada', async () => {
    const lead = await as('ana', () => one(`select id from public.leads limit 1`))
    const next1 = (await as('ana', () => one(`select public.followup_register_outcome($1, 'replied') as n`, [lead.id]))).n
    let l = await one(`select status, next_follow_up_at, last_contact_at from public.leads where id = $1`, [lead.id])
    assert.equal(l.status, 'contacted')
    assert.ok(l.last_contact_at)
    assert.ok(Math.abs(new Date(l.next_follow_up_at) - Date.now() - 2 * 864e5) < 6e4)
    assert.ok(next1)

    await as('ana', () => q(`select public.followup_register_outcome($1, 'visit', now() + interval '3 days', 'Sábado 10h')`, [lead.id]))
    l = await one(`select status from public.leads where id = $1`, [lead.id])
    assert.equal(l.status, 'visit_scheduled')

    await as('ana', () => q(`select public.followup_register_outcome($1, 'cold')`, [lead.id]))
    l = await one(`select status, interest, lost_reason from public.leads where id = $1`, [lead.id])
    assert.deepEqual(l, { status: 'lost', interest: 'low', lost_reason: 'Esfriou' })

    await as('ana', () => q(`select public.followup_register_outcome($1, 'closed')`, [lead.id]))
    l = await one(`select status, next_follow_up_at from public.leads where id = $1`, [lead.id])
    assert.deepEqual(l, { status: 'converted', next_follow_up_at: null })

    const events = await as('ana', () => q(`select detail->>'outcome' o from public.lead_events where lead_id = $1 and kind = 'contact' order by id`, [lead.id]))
    assert.deepEqual(events.map((e) => e.o), ['replied', 'visit', 'cold', 'closed'])

    await rejects(as('bia', () => q(`select public.followup_register_outcome($1, 'closed')`, [lead.id])), /not accessible/)
    await rejects(as('ana', () => q(`select public.followup_register_outcome($1, 'sumiu')`, [lead.id])), /invalid outcome/)
  })

  describe('compra na Cakto libera o acesso', () => {
    const record = (order, event, email = 'buyer@example.com', plan = 'followup_corretor') =>
      as('service', () =>
        one(`select public.followup_record_purchase($1, $2, $3, $4, 'Comprador', '5584999990000', 'prod-1', 97, 'pix', 'ABC') as s`, [order, event, email, plan]).then((r) => r.s),
      )

    test('só o servidor registra compras', async () => {
      await rejects(as('ana', () => q(`select public.followup_record_purchase('x', 'purchase_approved', 'a@b.com', 'followup_pro')`)), /permission denied/)
      await rejects(as('anon', () => q(`select public.followup_record_purchase('x', 'purchase_approved', 'a@b.com', 'followup_pro')`)), /permission denied/)
      assert.equal(await record('ped-0', 'pix_gerado'), 'ignored')
    })

    test('sem compra aprovada, sem código: não cria conta', async () => {
      assert.deepEqual(await redeem('buyer', ''), { ok: false, error: 'no_purchase' })
    })

    test('compra aprovada no e-mail da conta cria a conta, uma vez só', async () => {
      assert.equal(await record('ped-1', 'purchase_approved', 'BUYER@example.com'), 'paid')
      assert.equal(await record('ped-1', 'purchase_approved', 'buyer@example.com'), 'paid')
      // Só o e-mail não basta: com outro WhatsApp (ou sem), a compra não é usada.
      assert.deepEqual(await redeem('buyer', '', 'Intruso', '84911112222'), { ok: false, error: 'phone_mismatch' })
      assert.deepEqual(await redeem('buyer', '', 'Intruso', null), { ok: false, error: 'phone_mismatch' })
      assert.equal((await one(`select redeemed_by from private.followup_purchases where order_id = 'ped-1'`)).redeemed_by, null)
      const r = await redeem('buyer', '', 'Comprador Teste', '(84) 9 9999-0000')
      assert.equal(r.ok, true)
      const p = await one(`select redeemed_by, tenant_id from private.followup_purchases where order_id = 'ped-1'`)
      assert.equal(p.redeemed_by, U.buyer)
      assert.equal(p.tenant_id, r.tenant_id)
      const s = await one(`select provider_ref from public.subscriptions where tenant_id = $1`, [r.tenant_id])
      assert.equal(s.provider_ref, 'ped-1')
      // Outra pessoa com outro e-mail não usa a compra de ninguém.
      assert.deepEqual(await redeem('late', ''), { ok: false, error: 'no_purchase' })
    })

    test('reembolso suspende a conta daquele pedido; aprovação repetida não reativa', async () => {
      assert.equal(await record('ped-1', 'refund'), 'refunded')
      const t = await one(`select t.status from public.tenants t join private.followup_purchases p on p.tenant_id = t.id where p.order_id = 'ped-1'`)
      assert.equal(t.status, 'suspended')
      assert.equal(await record('ped-1', 'purchase_approved'), 'refunded')
    })

    test('compra reembolsada antes de usar não libera acesso', async () => {
      await record('ped-2', 'purchase_approved', 'late@example.com')
      await record('ped-2', 'chargeback', 'late@example.com')
      assert.deepEqual(await redeem('late', ''), { ok: false, error: 'no_purchase' })
    })
  })

  describe('plano Pro, upgrade e site', () => {
    const record = (order, event, email, plan) =>
      as('service', () => one(`select public.followup_record_purchase($1, $2, $3, $4) as s`, [order, event, email, plan]).then((r) => r.s))
    const tenantOf = async (who) =>
      one(`select t.id, t.plan_code from public.tenants t join public.tenant_members m on m.tenant_id = t.id where m.user_id = $1`, [U[who]])

    test('compra do Pro cria conta Pro com site no ar; contato do site cai no funil ligado ao imóvel', async () => {
      await record('pro-1', 'purchase_approved', 'pro@example.com', 'followup_pro')
      const r = await redeem('pro', '', 'Carla Mendes')
      assert.equal(r.ok, true)
      assert.equal(r.plan, 'followup_pro')
      const b = await one(`select id, profile_slug, public_profile from public.brokers where tenant_id = $1`, [r.tenant_id])
      assert.equal(b.public_profile, true)
      assert.match(b.profile_slug, /^carla-mendes/)
      const prop = await as('pro', () =>
        one(`insert into public.properties (tenant_id, broker_id, slug, title, type, purpose, status, price) values ($1, $2, 'casa-pro', 'Casa Pro', 'casa', 'venda', 'published', 300000) returning id`, [r.tenant_id, b.id]),
      )
      const profile = await as('anon', () => one(`select public.get_broker_profile($1) as p`, [b.profile_slug]))
      assert.equal(profile.p.name, 'Carla Mendes')
      const props = await as('anon', () => q(`select id from public.get_broker_properties($1)`, [b.profile_slug]))
      assert.deepEqual(props.map((x) => x.id), [prop.id])
      const lead = await as('anon', () =>
        one(`select public.submit_broker_lead($1, 'info_request', $2, 'Visitante', '84988887777', null, 'Quero visitar') as id`, [b.profile_slug, prop.id]),
      )
      const l = await one(`select status, tenant_id from public.leads where id = $1`, [lead.id])
      assert.deepEqual(l, { status: 'new', tenant_id: r.tenant_id })
      const link = await one(`select count(*)::int n from public.lead_property_interests where lead_id = $1 and property_id = $2`, [lead.id, prop.id])
      assert.equal(link.n, 1)
    })

    test('Essencial não publica site; upgrade pago no mesmo e-mail vira Pro na hora, sem perder dados', async () => {
      await record('ess-1', 'purchase_approved', 'essencial@example.com', 'followup_corretor')
      const r = await redeem('essencial', '', 'Bruno Lima')
      assert.equal(r.plan, 'followup_corretor')
      const b = await one(`select id, profile_slug, public_profile from public.brokers where tenant_id = $1`, [r.tenant_id])
      assert.equal(b.public_profile, false)
      await rejects(as('essencial', () => q(`update public.brokers set public_profile = true where id = $1`, [b.id])), /public_site/)
      const p = await as('essencial', () =>
        one(`insert into public.properties (tenant_id, broker_id, slug, title, type, purpose, status) values ($1, $2, 'casa-ess', 'Casa Ess', 'casa', 'venda', 'draft') returning id`, [r.tenant_id, b.id]),
      )
      assert.equal(await as('anon', () => one(`select public.get_broker_profile($1) as p`, [b.profile_slug])).then((x) => x.p), null)

      await record('up-1', 'purchase_approved', 'essencial@example.com', 'followup_upgrade')
      assert.equal((await tenantOf('essencial')).plan_code, 'followup_pro')
      assert.equal((await one(`select status from public.properties where id = $1`, [p.id])).status, 'published')
      assert.equal((await one(`select public_profile from public.brokers where id = $1`, [b.id])).public_profile, true)

      // Reembolso do upgrade: volta ao Essencial, site sai do ar, imóvel continua lá.
      await record('up-1', 'refund', 'essencial@example.com', 'followup_upgrade')
      assert.equal((await tenantOf('essencial')).plan_code, 'followup_corretor')
      assert.equal((await one(`select status from public.properties where id = $1`, [p.id])).status, 'draft')
      assert.equal((await one(`select public_profile from public.brokers where id = $1`, [b.id])).public_profile, false)
      assert.equal((await one(`select t.status from public.tenants t where t.id = $1`, [r.tenant_id])).status, 'active')
    })

    test('upgrade pago antes da conta existir: botão "Já paguei o upgrade" libera', async () => {
      await record('up-2', 'purchase_approved', 'early@example.com', 'followup_upgrade')
      assert.deepEqual(await redeem('early', ''), { ok: false, error: 'no_purchase' })
      await record('ess-2', 'purchase_approved', 'early@example.com', 'followup_corretor')
      assert.equal((await redeem('early', '', 'Edu')).plan, 'followup_corretor')
      const r = await as('early', () => one(`select public.followup_claim_upgrade() as r`))
      assert.deepEqual(r.r, { ok: true, plan: 'followup_pro' })
      assert.equal((await tenantOf('early')).plan_code, 'followup_pro')
      // Sem compra de upgrade, não sobe.
      const ana = await as('ana', () => one(`select public.followup_claim_upgrade() as r`))
      assert.deepEqual(ana.r, { ok: false, error: 'no_purchase' })
    })

    test('comprou com outro e-mail: número do pedido + e-mail da compra libera; um sem o outro não', async () => {
      await record('ord-777-abc-123456', 'purchase_approved', 'outro@exemplo.com', 'followup_pro')
      const by = (code, email) =>
        as('late', () => one(`select public.create_followup_account($1, 'Lia', null, null, $2) as r`, [code, email]).then((x) => x.r))
      assert.deepEqual(await by('ord-777-abc-123456', 'errado@exemplo.com'), { ok: false, error: 'no_order' })
      assert.deepEqual(await by('ord-000', 'outro@exemplo.com'), { ok: false, error: 'no_order' })
      const r = await by(' ORD-777-ABC-123456 ', 'Outro@Exemplo.com')
      assert.equal(r.ok, true)
      assert.equal(r.plan, 'followup_pro')
      const p = await one(`select redeemed_by, tenant_id from private.followup_purchases where order_id = 'ord-777-abc-123456'`)
      assert.deepEqual(p, { redeemed_by: U.late, tenant_id: r.tenant_id })
    })

    test('código manual pode ser do Pro; só o admin cria', async () => {
      await rejects(as('ana', () => q(`select public.platform_set_followup_code('PRO-CODIGO-1', 'x', true, 'followup_pro')`)), /not_allowed|permission/)
      await as('platform', () => q(`select public.platform_set_followup_code('PRO-CODIGO-1', 'pro', true, 'followup_pro')`))
      assert.equal((await one(`select plan_code from private.followup_access_codes where label = 'pro'`)).plan_code, 'followup_pro')
    })
  })
})
