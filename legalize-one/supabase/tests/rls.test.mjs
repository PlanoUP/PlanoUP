// Testes de isolamento multi-tenant em Postgres real (PGlite), com os papéis do Supabase.
// Rodar: npm run test:db
import { PGlite } from '@electric-sql/pglite'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { after, before, describe, test } from 'node:test'

const root = new URL('..', import.meta.url)
const sql = (path) => readFileSync(new URL(path, root), 'utf8')

const U = {
  ownerA: '11111111-1111-4111-8111-111111111111',
  ownerB: '22222222-2222-4222-8222-222222222222',
  brokerA: '33333333-3333-4333-8333-333333333333',
  platform: '44444444-4444-4444-8444-444444444444',
  outsider: '55555555-5555-4555-8555-555555555555',
  newbie: '77777777-7777-4777-8777-777777777777',
  crm: '88888888-8888-4888-8888-888888888888',
}

let db
let tenantA
let tenantB

/** Executa como um papel do Supabase (anon, usuário autenticado ou servidor). */
// `aal`: aal1 = entrou só com senha; aal2 = senha + código (verificação em duas etapas).
// O admin da plataforma usa aal2 por padrão (sem isso ele não tem poderes de plataforma).
async function as(who, fn, aal = who === 'platform' ? 'aal2' : 'aal1') {
  if (who === 'anon') {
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
/** Imobiliária de teste criada pelo servidor (a função legada não é mais executável pela API, ver 0019). */
async function agencyFor(who, slug, name) {
  const claims = JSON.stringify({ sub: U[who], aal: 'aal1' })
  await db.exec(`select set_config('request.jwt.claim.sub', '${U[who]}', false), set_config('request.jwt.claims', '${claims}', false); reset role;`)
  return (await q(`select public.create_tenant_with_owner($1, $2) as id`, [slug, name]))[0].id
}
async function rejects(promise, pattern) {
  await assert.rejects(promise, (err) => {
    assert.match(String(err.message), pattern)
    return true
  })
}

before(async () => {
  db = new PGlite()
  await db.exec(sql('tests/supabase-shim.sql'))
  for (const file of readdirSync(new URL('migrations/', root)).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(sql(`migrations/${file}`))
  }
  await db.exec(sql('seed.sql'))
  for (const [name, id] of Object.entries(U)) {
    await q(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [
      id,
      `${name}@example.com`,
      JSON.stringify({ full_name: name }),
    ])
  }
  await q(`update public.profiles set is_platform_admin = true where id = $1`, [U.platform])
  // Plano de teste com limite baixo.
  await q(`insert into public.plans (code, name, limits, features) values ('tiny', 'Tiny', '{"max_properties": 2}', '{"model3d": false}')`)

  tenantA = await agencyFor('ownerA', 'imob-a', 'Imobiliária A')
  tenantB = await agencyFor('ownerB', 'imob-b', 'Imobiliária B')
})

after(async () => {
  await db?.close()
})

describe('onboarding e papéis', () => {
  test('create_tenant_with_owner: cria tenant, configurações, assinatura e owner', async () => {
    const rows = await as('ownerA', () => q(`select role from public.tenant_members where tenant_id = $1`, [tenantA]))
    assert.deepEqual(rows, [{ role: 'owner' }])
    const settings = await as('ownerA', () => q(`select display_name from public.tenant_settings where tenant_id = $1`, [tenantA]))
    assert.equal(settings[0].display_name, 'Imobiliária A')
  })

  test('anônimo não cria imobiliária', async () => {
    await as('anon', () => rejects(q(`select public.create_tenant_with_owner('imob-x', 'X')`), /permission denied/))
  })

  test('usuário logado não cria imobiliária ativa pela função legada (só create_account, que nasce pendente)', async () => {
    await as('outsider', () => rejects(q(`select public.create_tenant_with_owner('imob-y', 'Y')`), /permission denied/))
  })

  test('usuário não se promove a admin da plataforma', async () => {
    await as('ownerA', () =>
      rejects(q(`update public.profiles set is_platform_admin = true where id = $1`, [U.ownerA]), /permission denied/),
    )
  })

  test('owner não altera status, plano nem slug do próprio tenant', async () => {
    await as('ownerA', () => rejects(q(`update public.tenants set plan_code = 'premium' where id = $1`, [tenantA]), /only platform admins/))
    await as('ownerA', () => rejects(q(`update public.tenants set status = 'suspended' where id = $1`, [tenantA]), /only platform admins/))
    const renamed = await as('ownerA', () => q(`update public.tenants set name = 'Imobiliária A Ltda' where id = $1 returning id`, [tenantA]))
    assert.equal(renamed.length, 1)
  })

  test('admin da plataforma vê todas as imobiliárias; usuários comuns só as suas', async () => {
    const all = await as('platform', () => q(`select slug from public.tenants order by slug`))
    assert.deepEqual(all.map((r) => r.slug), ['imob-a', 'imob-b', 'legalize'])
    const mine = await as('ownerA', () => q(`select slug from public.tenants`))
    assert.deepEqual(mine.map((r) => r.slug), ['imob-a'])
    const none = await as('outsider', () => q(`select slug from public.tenants`))
    assert.equal(none.length, 0)
  })
})

describe('isolamento de imóveis', () => {
  let propA
  let propB

  test('owner cadastra imóvel; slug gerado automaticamente', async () => {
    const rows = await as('ownerA', () =>
      q(
        `insert into public.properties (tenant_id, title, type, purpose, neighborhood, city, state, price, street, street_number, hide_exact_address)
         values ($1, 'Casa em condomínio', 'casa-condominio', 'venda', 'Capim Macio', 'Natal', 'RN', 1180000, 'Rua das Flores', '123', true)
         returning id, slug, status`,
        [tenantA],
      ),
    )
    propA = rows[0].id
    assert.equal(rows[0].slug, 'casa-em-condominio-capim-macio-natal')
    assert.equal(rows[0].status, 'draft')
  })

  test('slug é único dentro do tenant e pode repetir entre tenants', async () => {
    const dup = await as('ownerA', () =>
      q(`insert into public.properties (tenant_id, title, type, neighborhood, city) values ($1, 'Casa em condomínio', 'casa', 'Capim Macio', 'Natal') returning slug`, [tenantA]),
    )
    assert.equal(dup[0].slug, 'casa-em-condominio-capim-macio-natal-2')
    const other = await as('ownerB', () =>
      q(`insert into public.properties (tenant_id, title, type, neighborhood, city) values ($1, 'Casa em condomínio', 'casa', 'Capim Macio', 'Natal') returning id, slug`, [tenantB]),
    )
    propB = other[0].id
    assert.equal(other[0].slug, 'casa-em-condominio-capim-macio-natal')
  })

  test('um tenant não vê, não altera e não cria imóveis em outro', async () => {
    const seen = await as('ownerA', () => q(`select id from public.properties where tenant_id = $1`, [tenantB]))
    assert.equal(seen.length, 0)
    const updated = await as('ownerA', () => q(`update public.properties set title = 'Hackeado' where id = $1 returning id`, [propB]))
    assert.equal(updated.length, 0)
    const deleted = await as('ownerA', () => q(`delete from public.properties where id = $1 returning id`, [propB]))
    assert.equal(deleted.length, 0)
    await as('ownerA', () =>
      rejects(q(`insert into public.properties (tenant_id, title, type) values ($1, 'Intruso', 'casa')`, [tenantB]), /row-level security/),
    )
  })

  test('tenant_id é imutável (não dá para "mover" um imóvel para outra imobiliária)', async () => {
    await as('ownerA', () => rejects(q(`update public.properties set tenant_id = $1 where id = $2`, [tenantB, propA]), /immutable|row-level security/))
  })

  test('anônimo não lê tabelas internas', async () => {
    for (const table of ['properties', 'leads', 'tenant_settings', 'analytics_events', 'tenant_members', 'brokers', 'tenants']) {
      await as('anon', () => rejects(q(`select 1 from public.${table} limit 1`), /permission denied/))
    }
  })

  test('site público: só imóveis publicados, com endereço exato oculto quando pedido', async () => {
    let pub = await as('anon', () => q(`select id from public.get_published_properties($1)`, [tenantA]))
    assert.equal(pub.length, 0, 'rascunho não aparece')
    await as('ownerA', () => q(`update public.properties set status = 'published' where id = $1`, [propA]))
    pub = await as('anon', () => q(`select slug, street, street_number, neighborhood, published_at from public.get_published_properties($1)`, [tenantA]))
    assert.equal(pub.length, 1)
    assert.equal(pub[0].street, null)
    assert.equal(pub[0].street_number, null)
    assert.equal(pub[0].neighborhood, 'Capim Macio')
    assert.ok(pub[0].published_at, 'published_at preenchido ao publicar')
  })

  test('imobiliária suspensa some do site público', async () => {
    await as('platform', () => q(`update public.tenants set status = 'suspended' where id = $1`, [tenantA]))
    const pub = await as('anon', () => q(`select id from public.get_published_properties($1)`, [tenantA]))
    assert.equal(pub.length, 0)
    const resolved = await as('anon', () => q(`select * from public.resolve_tenant(null, 'imob-a')`))
    assert.equal(resolved.length, 0)
    await as('platform', () => q(`update public.tenants set status = 'active' where id = $1`, [tenantA]))
  })

  test('3D: não sai no público quando desativado', async () => {
    await as('platform', () => q(`update public.tenants set plan_code = 'pro' where id = $1`, [tenantA]))
    await as('ownerA', () =>
      q(`update public.properties set model3d = '{"enabled": false, "url": "/m.glb"}' where id = $1`, [propA]),
    )
    let pub = await as('anon', () => q(`select model3d from public.get_published_properties($1) where id = $2`, [tenantA, propA]))
    assert.equal(pub[0].model3d, null)
    await as('ownerA', () => q(`update public.properties set model3d = '{"enabled": true, "url": "/m.glb"}' where id = $1`, [propA]))
    pub = await as('anon', () => q(`select model3d from public.get_published_properties($1) where id = $2`, [tenantA, propA]))
    assert.equal(pub[0].model3d.url, '/m.glb')
  })

  test('domínio identifica a imobiliária', async () => {
    const byHost = await as('anon', () => q(`select slug from public.resolve_tenant('legalize-one.vercel.app:443')`))
    assert.deepEqual(byHost, [{ slug: 'legalize' }])
    const unknown = await as('anon', () => q(`select slug from public.resolve_tenant('desconhecido.com')`))
    assert.equal(unknown.length, 0)
    // Domínio tem prioridade sobre o slug padrão; domínio desconhecido cai no slug padrão.
    const priority = await as('anon', () => q(`select slug from public.resolve_tenant('legalize-one.vercel.app', 'imob-a')`))
    assert.deepEqual(priority, [{ slug: 'legalize' }])
    const fallback = await as('anon', () => q(`select slug from public.resolve_tenant('localhost', 'imob-a')`))
    assert.deepEqual(fallback, [{ slug: 'imob-a' }])
    const profile = await as('anon', () => q(`select display_name, legal_name, whatsapp from public.get_tenant_profile('00000000-0000-4000-8000-000000000001')`))
    assert.deepEqual(profile, [{ display_name: 'Legalize', legal_name: 'Legalize Soluções Imobiliárias', whatsapp: '5584999999999' }])
  })
})

describe('corretores', () => {
  let brokerRow
  let assigned
  let unassigned

  test('owner adiciona corretor (membro + cadastro)', async () => {
    await as('ownerA', () => q(`insert into public.tenant_members (tenant_id, user_id, role) values ($1, $2, 'broker')`, [tenantA, U.brokerA]))
    brokerRow = (await as('ownerA', () =>
      q(`insert into public.brokers (tenant_id, user_id, name, whatsapp) values ($1, $2, 'Corretor A', '5584988887777') returning id`, [tenantA, U.brokerA]),
    ))[0].id
    assigned = (await as('ownerA', () =>
      q(`insert into public.properties (tenant_id, title, type, broker_id, status) values ($1, 'Apartamento do corretor', 'apartamento', $2, 'published') returning id`, [tenantA, brokerRow]),
    ))[0].id
    unassigned = (await as('ownerA', () => q(`select id from public.properties where tenant_id = $1 and broker_id is null limit 1`, [tenantA])))[0].id
  })

  test('admin não concede papel owner; owner pode', async () => {
    // Promove brokerA a admin temporariamente e tenta criar um owner.
    await as('ownerA', () => q(`update public.tenant_members set role = 'admin' where tenant_id = $1 and user_id = $2`, [tenantA, U.brokerA]))
    await as('brokerA', () =>
      rejects(q(`insert into public.tenant_members (tenant_id, user_id, role) values ($1, $2, 'owner')`, [tenantA, U.outsider]), /row-level security/),
    )
    await as('ownerA', () => q(`update public.tenant_members set role = 'broker' where tenant_id = $1 and user_id = $2`, [tenantA, U.brokerA]))
  })

  test('corretor vê os imóveis da imobiliária, edita só os seus e não muda status', async () => {
    const seen = await as('brokerA', () => q(`select id from public.properties where tenant_id = $1`, [tenantA]))
    assert.ok(seen.length >= 3)
    const ok = await as('brokerA', () => q(`update public.properties set description = 'Vista mar' where id = $1 returning id`, [assigned]))
    assert.equal(ok.length, 1)
    const notMine = await as('brokerA', () => q(`update public.properties set description = 'x' where id = $1 returning id`, [unassigned]))
    assert.equal(notMine.length, 0)
    await as('brokerA', () => rejects(q(`update public.properties set status = 'sold' where id = $1`, [assigned]), /brokers cannot change/))
    await as('brokerA', () => rejects(q(`insert into public.properties (tenant_id, title, type) values ($1, 'Novo', 'casa')`, [tenantA]), /row-level security/))
  })

  test('corretor cadastra imóvel próprio só como rascunho, sem destaque nem verificação', async () => {
    const draft = await as('brokerA', () =>
      q(`insert into public.properties (tenant_id, title, type, broker_id) values ($1, 'Casa do corretor', 'casa', $2) returning status`, [tenantA, brokerRow]),
    )
    assert.equal(draft[0].status, 'draft')
    await as('brokerA', () =>
      rejects(q(`insert into public.properties (tenant_id, title, type, broker_id, status) values ($1, 'Publicada', 'casa', $2, 'published')`, [tenantA, brokerRow]), /row-level security/),
    )
    await as('brokerA', () =>
      rejects(q(`insert into public.properties (tenant_id, title, type, broker_id, featured) values ($1, 'Destaque', 'casa', $2, true)`, [tenantA, brokerRow]), /row-level security/),
    )
    await as('brokerA', () =>
      rejects(q(`insert into public.properties (tenant_id, title, type, broker_id) values ($1, 'Em outro', 'casa', $2)`, [tenantB, brokerRow]), /row-level security|foreign key/),
    )
    await as('brokerA', () => rejects(q(`update public.properties set featured = true where id = $1`, [assigned]), /brokers cannot change/))
    await as('brokerA', () =>
      rejects(q(`update public.properties set documentation_verified = true where id = $1`, [assigned]), /brokers cannot change/),
    )
  })

  test('fotos: corretor grava só na pasta dos próprios imóveis; gerente em qualquer imóvel', async () => {
    const mine = await as('brokerA', () =>
      q(`insert into storage.objects (bucket_id, name) values ('property-media', $1) returning id`, [`${tenantA}/${assigned}/a.webp`]),
    )
    assert.equal(mine.length, 1)
    await as('brokerA', () =>
      rejects(q(`insert into storage.objects (bucket_id, name) values ('property-media', $1)`, [`${tenantA}/${unassigned}/a.webp`]), /row-level security/),
    )
    await as('brokerA', () =>
      rejects(q(`insert into storage.objects (bucket_id, name) values ('property-media', $1)`, [`${tenantA}/qualquer/a.webp`]), /row-level security/),
    )
    const manager = await as('ownerA', () =>
      q(`insert into storage.objects (bucket_id, name) values ('property-media', $1) returning id`, [`${tenantA}/${unassigned}/b.webp`]),
    )
    assert.equal(manager.length, 1)
    const media = await as('brokerA', () =>
      q(`insert into public.property_media (tenant_id, property_id, storage_path) values ($1, $2, $3) returning id`, [tenantA, assigned, `${tenantA}/${assigned}/a.webp`]),
    )
    assert.equal(media.length, 1)
    await as('brokerA', () =>
      rejects(q(`insert into public.property_media (tenant_id, property_id, storage_path) values ($1, $2, 'x')`, [tenantA, unassigned]), /row-level security/),
    )
  })

  test('corretor não ativa/desativa o próprio acesso', async () => {
    await as('brokerA', () => rejects(q(`update public.brokers set active = false where id = $1`, [brokerRow]), /not allowed/))
    const ok = await as('brokerA', () => q(`update public.brokers set phone = '84988887777' where id = $1 returning id`, [brokerRow]))
    assert.equal(ok.length, 1)
  })

  describe('leads', () => {
    let leadMine
    let leadOther

    test('anônimo registra lead validado; corretor responsável é atribuído', async () => {
      leadMine = (await as('anon', () =>
        q(`select public.submit_lead($1, 'visit_request', $2, 'Maria', '(84) 98888-1111', null, 'Quero visitar', 'property_page', '/imovel/x', null, 'sess-1', '{"utm_source":"instagram"}') as id`, [tenantA, assigned]),
      ))[0].id
      leadOther = (await as('anon', () =>
        q(`select public.submit_lead($1, 'whatsapp', null) as id`, [tenantA]),
      ))[0].id
      const row = (await as('server', () => q(`select broker_id, phone, utm_source, channel from public.leads where id = $1`, [leadMine])))[0]
      assert.equal(row.broker_id, brokerRow)
      assert.equal(row.phone, '84988881111')
      assert.equal(row.utm_source, 'instagram')
    })

    test('lead é rejeitado com dados inválidos ou imóvel de outra imobiliária', async () => {
      const call = (args) => as('anon', () => q(`select public.submit_lead(${args})`, [tenantA]))
      await rejects(call(`$1, 'form', null, null, '84999990000'`), /name and phone or email/)
      await rejects(call(`$1, 'form', null, 'João', '123'`), /invalid phone/)
      await rejects(call(`$1, 'form', null, 'João', null, 'nao-e-email'`), /invalid email/)
      await rejects(call(`$1, 'canal-inventado'`), /invalid channel/)
      const foreignProperty = (await as('server', () => q(`select id from public.properties where tenant_id = $1 limit 1`, [tenantB])))[0].id
      await rejects(as('anon', () => q(`select public.submit_lead($1, 'whatsapp', $2)`, [tenantA, foreignProperty])), /invalid property/)
      await as('anon', () => rejects(q(`insert into public.leads (tenant_id, channel) values ($1, 'form')`, [tenantA]), /permission denied/))
    })

    test('corretor vê só os próprios leads; admin vê todos; outra imobiliária não vê nenhum', async () => {
      const broker = await as('brokerA', () => q(`select id from public.leads`))
      assert.deepEqual(broker.map((r) => r.id), [leadMine])
      const owner = await as('ownerA', () => q(`select id from public.leads`))
      assert.equal(owner.length, 2)
      const otherTenant = await as('ownerB', () => q(`select id from public.leads`))
      assert.equal(otherTenant.length, 0)
      assert.ok(leadOther)
    })

    test('notas: corretor anota o próprio lead; outra imobiliária não', async () => {
      const note = await as('brokerA', () => q(`insert into public.lead_notes (tenant_id, lead_id, body) values ($1, $2, 'Ligar amanhã') returning id`, [tenantA, leadMine]))
      assert.equal(note.length, 1)
      await as('ownerB', () =>
        rejects(q(`insert into public.lead_notes (tenant_id, lead_id, body) values ($1, $2, 'x')`, [tenantA, leadMine]), /row-level security/),
      )
    })

    test('corretor registra contato só em nome próprio; atualiza status do próprio lead', async () => {
      const own = await as('brokerA', () =>
        q(`insert into public.leads (tenant_id, broker_id, name, phone, channel) values ($1, $2, 'Cliente WhatsApp', '84999990001', 'whatsapp') returning id`, [tenantA, brokerRow]),
      )
      assert.equal(own.length, 1)
      await as('brokerA', () =>
        rejects(q(`insert into public.leads (tenant_id, name, channel) values ($1, 'Sem corretor', 'call')`, [tenantA]), /row-level security/),
      )
      const moved = await as('brokerA', () => q(`update public.leads set status = 'contacted' where id = $1 returning status`, [leadMine]))
      assert.equal(moved[0].status, 'contacted')
      const notMine = await as('brokerA', () => q(`update public.leads set status = 'lost' where id = $1 returning id`, [leadOther]))
      assert.equal(notMine.length, 0)
    })

    test('colegas veem o nome uns dos outros; outra imobiliária não', async () => {
      const seen = await as('brokerA', () => q(`select id, full_name from public.profiles where id = $1`, [U.ownerA]))
      assert.equal(seen[0]?.full_name, 'ownerA')
      const foreign = await as('ownerB', () => q(`select id from public.profiles where id = $1`, [U.ownerA]))
      assert.equal(foreign.length, 0)
      const outsider = await as('outsider', () => q(`select id from public.profiles where id <> $1`, [U.outsider]))
      assert.equal(outsider.length, 0)
    })
  })
})

describe('analytics', () => {
  test('evento anônimo registrado; imóvel de outra imobiliária é descartado', async () => {
    const foreign = (await as('server', () => q(`select id from public.properties where tenant_id = $1 limit 1`, [tenantB])))[0].id
    await as('anon', () =>
      q(`select public.track_event($1, 'property_view', $2, 'sess-9', '/imovel/x', 'https://google.com', '{"utm_medium":"cpc"}', '{"device":"mobile"}')`, [tenantA, foreign]),
    )
    const rows = await as('ownerA', () => q(`select property_id, utm_medium, metadata from public.analytics_events where session_id = 'sess-9'`))
    assert.equal(rows.length, 1)
    assert.equal(rows[0].property_id, null)
    assert.equal(rows[0].utm_medium, 'cpc')
    await as('anon', () => rejects(q(`select public.track_event($1, 'evento_inventado')`, [tenantA]), /check constraint/))
    const other = await as('ownerB', () => q(`select id from public.analytics_events where session_id = 'sess-9'`))
    assert.equal(other.length, 0)
  })

  test('corretor não lê analytics (só gestores)', async () => {
    const rows = await as('brokerA', () => q(`select id from public.analytics_events`))
    assert.equal(rows.length, 0)
  })

  test('resultados: resumo do período só para gestores, com números corretos', async () => {
    const prop = (await as('server', () => q(`select id from public.properties where tenant_id = $1 and status = 'published' limit 1`, [tenantA])))[0].id
    const ev = (type, session, property = null) =>
      as('anon', () => q(`select public.track_event($1, $2, $3, $4, '/x', 'https://www.google.com/search', '{}', '{}')`, [tenantA, type, property, session]))
    for (const sess of ['m-1', 'm-2', 'm-3']) await ev('page_view', sess)
    await ev('page_view', 'm-1')
    await ev('property_view', 'm-1', prop)
    await ev('property_view', 'm-2', prop)
    await ev('3d_open', 'm-1', prop)
    await ev('whatsapp_click', 'm-1', prop)
    // Evento antigo (fora do período) entra só no "período anterior".
    await as('server', () => q(`insert into public.analytics_events (tenant_id, event_type, session_id, occurred_at) values ($1, 'page_view', 'old', now() - interval '40 days')`, [tenantA]))

    const m = (await as('ownerA', () => q(`select public.tenant_metrics($1, 30) as m`, [tenantA])))[0].m
    assert.ok(m.totals.visitors >= 3)
    assert.equal(m.previous.visitors, 1)
    const p = m.properties.find((x) => x.id === prop)
    assert.equal(p.views, 2)
    assert.equal(p.viewers, 2)
    assert.equal(p.immersive_sessions, 1)
    assert.equal(p.intent_sessions, 1)
    assert.equal(m.daily.length, 31)
    assert.ok(m.sources.some((s) => s.source === 'google.com'))

    await as('brokerA', () => rejects(q(`select public.tenant_metrics($1)`, [tenantA]), /not allowed/))
    await as('ownerB', () => rejects(q(`select public.tenant_metrics($1)`, [tenantA]), /not allowed/))
    await as('anon', () => rejects(q(`select public.tenant_metrics($1)`, [tenantA]), /permission denied/))
    const viaAdmin = (await as('platform', () => q(`select public.tenant_metrics($1, 7) as m`, [tenantA])))[0].m
    assert.equal(viaAdmin.period.days, 7)
  })
})

describe('planos e limites', () => {
  test('limite de imóveis aplicado pelo banco', async () => {
    await as('platform', () => q(`update public.tenants set plan_code = 'tiny' where id = $1`, [tenantB]))
    await as('ownerB', () => q(`insert into public.properties (tenant_id, title, type) values ($1, 'Segundo imóvel', 'casa')`, [tenantB]))
    await as('ownerB', () =>
      rejects(q(`insert into public.properties (tenant_id, title, type) values ($1, 'Terceiro imóvel', 'casa')`, [tenantB]), /plan_limit_reached:max_properties/),
    )
  })

  test('3D bloqueado em plano sem o recurso', async () => {
    const id = (await as('server', () => q(`select id from public.properties where tenant_id = $1 limit 1`, [tenantB])))[0].id
    await as('ownerB', () =>
      rejects(q(`update public.properties set model3d = '{"enabled": true}' where id = $1`, [id]), /plan_feature_unavailable:model3d/),
    )
  })

  test('entitlements visíveis só para membros', async () => {
    const ent = await as('ownerA', () => q(`select public.tenant_entitlements($1) as e`, [tenantA]))
    assert.equal(ent[0].e.plan, 'pro')
    await as('ownerB', () => rejects(q(`select public.tenant_entitlements($1)`, [tenantA]), /not a member/))
  })
})

describe('storage', () => {
  test('upload só na pasta da própria imobiliária', async () => {
    const ok = await as('ownerA', () => q(`insert into storage.objects (bucket_id, name) values ('property-media', $1) returning id`, [`${tenantA}/casa/foto-1.webp`]))
    assert.equal(ok.length, 1)
    await as('ownerA', () =>
      rejects(q(`insert into storage.objects (bucket_id, name) values ('property-media', $1)`, [`${tenantB}/casa/foto-1.webp`]), /row-level security/),
    )
    await as('ownerA', () =>
      rejects(q(`insert into storage.objects (bucket_id, name) values ('property-media', 'sem-tenant/foto.webp')`), /row-level security/),
    )
    await as('brokerA', () =>
      rejects(q(`insert into storage.objects (bucket_id, name) values ('tenant-assets', $1)`, [`${tenantA}/logo.png`]), /row-level security/),
    )
    const platform = await as('platform', () =>
      q(`insert into storage.objects (bucket_id, name) values ('property-media', $1) returning id`, [`${tenantB}/casa/foto-2.webp`]),
    )
    assert.equal(platform.length, 1)
    await as('outsider', () =>
      rejects(q(`insert into storage.objects (bucket_id, name) values ('property-media', $1)`, [`${tenantA}/casa/foto-3.webp`]), /row-level security/),
    )
  })
})

describe('salvaguardas do schema', () => {
  test('toda tabela do schema public tem RLS habilitada', async () => {
    const rows = await q(`select tablename from pg_tables where schemaname = 'public' and not rowsecurity`)
    assert.deepEqual(rows, [], `tabelas sem RLS: ${rows.map((r) => r.tablename).join(', ')}`)
  })

  test('anônimo só lê o catálogo de planos (demais leituras via funções públicas)', async () => {
    const rows = await q(`
      select table_name from information_schema.role_table_grants
      where grantee = 'anon' and table_schema in ('public', 'private') and privilege_type = 'SELECT' order by table_name`)
    assert.deepEqual(rows.map((r) => r.table_name), ['plans'])
    const writes = await q(`
      select table_name, privilege_type from information_schema.role_table_grants
      where grantee = 'anon' and table_schema = 'public' and privilege_type <> 'SELECT'`)
    assert.deepEqual(writes, [])
  })

  test('views ficam fora do schema exposto e não são lidas diretamente', async () => {
    for (const view of ['public_properties', 'public_tenant_profiles', 'public_property_media']) {
      await as('anon', () => rejects(q(`select 1 from private.${view} limit 1`), /permission denied/))
      const inPublic = await q(`select 1 from pg_views where schemaname = 'public' and viewname = $1`, [view])
      assert.equal(inPublic.length, 0)
    }
  })

  test('funções expostas pela API = só a superfície pública intencional', async () => {
    // SECURITY DEFINER no schema public executáveis por anon/authenticated (viram endpoints RPC).
    const rows = await q(`
      select p.proname, has_function_privilege('anon', p.oid, 'execute') as anon
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.prosecdef
        and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))
      order by p.proname`)
    assert.deepEqual(rows, [
      { proname: 'create_account', anon: false },
      { proname: 'create_followup_account', anon: false },
      { proname: 'create_solo_account', anon: false },
      { proname: 'followup_claim_upgrade', anon: false },
      { proname: 'followup_register_outcome', anon: false },
      { proname: 'get_broker_media', anon: true },
      { proname: 'get_broker_profile', anon: true },
      { proname: 'get_broker_properties', anon: true },
      { proname: 'get_broker_testimonials', anon: true },
      { proname: 'get_published_media', anon: true },
      { proname: 'get_published_properties', anon: true },
      { proname: 'get_tenant_profile', anon: true },
      { proname: 'platform_add_domain', anon: false },
      { proname: 'platform_create_tenant', anon: false },
      { proname: 'platform_list_tenants', anon: false },
      { proname: 'platform_new_followup_code', anon: false },
      { proname: 'platform_overview', anon: false },
      { proname: 'platform_record_payment', anon: false },
      { proname: 'platform_set_followup_code', anon: false },
      { proname: 'platform_set_subscription', anon: false },
      { proname: 'platform_tenant_billing', anon: false },
      { proname: 'platform_update_tenant', anon: false },
      { proname: 'register_lead_contact', anon: false },
      { proname: 'resolve_tenant', anon: true },
      { proname: 'submit_broker_lead', anon: true },
      { proname: 'submit_lead', anon: true },
      { proname: 'tenant_entitlements', anon: false },
      { proname: 'tenant_metrics', anon: false },
      { proname: 'track_event', anon: true },
    ])
  })
})

describe('painel da plataforma (novas imobiliárias)', () => {
  let created

  test('só o admin da plataforma cria, lista e altera imobiliárias', async () => {
    for (const who of ['ownerA', 'outsider', 'brokerA']) {
      await as(who, () => rejects(q(`select public.platform_create_tenant('Imob Z', 'imob-z', 'start')`), /not_allowed/))
      await as(who, () => rejects(q(`select public.platform_list_tenants()`), /not_allowed/))
      await as(who, () => rejects(q(`select public.platform_update_tenant($1, 'premium')`, [tenantA]), /not_allowed/))
      await as(who, () => rejects(q(`select public.platform_add_domain($1, 'www.exemplo.com.br')`, [tenantA]), /not_allowed/))
    }
    await as('anon', () => rejects(q(`select public.platform_list_tenants()`), /permission denied/))
  })

  test('cria imobiliária com configurações, assinatura e domínio, sem tornar o admin membro', async () => {
    created = await as('platform', async () =>
      (await q(`select public.platform_create_tenant('Imobiliária Nova', 'imob-nova', 'pro', 'https://WWW.ImobNova.com.br/') as id`))[0].id,
    )
    const [t] = await as('server', () => q(`select name, plan_code, status from public.tenants where id = $1`, [created]))
    assert.deepEqual(t, { name: 'Imobiliária Nova', plan_code: 'pro', status: 'active' })
    const [s] = await as('server', () => q(`select display_name from public.tenant_settings where tenant_id = $1`, [created]))
    assert.equal(s.display_name, 'Imobiliária Nova')
    const [sub] = await as('server', () => q(`select plan_code, status from public.subscriptions where tenant_id = $1`, [created]))
    assert.deepEqual(sub, { plan_code: 'pro', status: 'trialing' })
    const members = await as('server', () => q(`select 1 from public.tenant_members where tenant_id = $1`, [created]))
    assert.equal(members.length, 0)
    const resolved = await as('anon', () => q(`select tenant_id from public.resolve_tenant('www.imobnova.com.br', null)`))
    assert.equal(resolved[0].tenant_id, created)
  })

  test('valida slug, plano e domínio duplicados', async () => {
    await as('platform', () => rejects(q(`select public.platform_create_tenant('Outra', 'imob-nova', 'start')`), /slug_taken/))
    await as('platform', () => rejects(q(`select public.platform_create_tenant('Outra', 'Com Espaço', 'start')`), /invalid_slug/))
    await as('platform', () => rejects(q(`select public.platform_create_tenant('Outra', 'outra', 'nao-existe')`), /invalid_plan/))
    await as('platform', () => rejects(q(`select public.platform_add_domain($1, 'www.imobnova.com.br')`, [tenantA]), /domain_taken/))
    await as('platform', () => rejects(q(`select public.platform_add_domain($1, 'sem-ponto')`, [tenantA]), /invalid_domain/))
  })

  test('lista com números e muda plano/situação mantendo a assinatura em sincronia', async () => {
    await as('platform', () => q(`select public.platform_update_tenant($1, 'premium', 'suspended')`, [created]))
    const [list] = await as('platform', () => q(`select public.platform_list_tenants() as data`))
    const row = list.data.find((r) => r.id === created)
    assert.equal(row.plan, 'premium')
    assert.equal(row.status, 'suspended')
    assert.deepEqual(row.domains, ['www.imobnova.com.br'])
    assert.equal(row.owner, null)
    const a = list.data.find((r) => r.id === tenantA)
    assert.equal(a.owner.email, 'ownerA@example.com')
    const [sub] = await as('server', () => q(`select plan_code from public.subscriptions where tenant_id = $1`, [created]))
    assert.equal(sub.plan_code, 'premium')
    // Suspensa: o site deixa de resolver.
    const resolved = await as('anon', () => q(`select tenant_id from public.resolve_tenant('www.imobnova.com.br', null)`))
    assert.equal(resolved.length, 0)
  })
})

describe('verificação em duas etapas (exigida no banco)', () => {
  test('admin da plataforma sem o código (aal1) não tem poderes de plataforma', async () => {
    await as('platform', () => rejects(q(`select public.platform_list_tenants()`), /not_allowed/), 'aal1')
    const seen = await as('platform', () => q(`select slug from public.tenants`), 'aal1')
    assert.equal(seen.length, 0)
    const ok = await as('platform', () => q(`select slug from public.tenants`), 'aal2')
    assert.ok(ok.length >= 3)
  })

  test('quem ativou a verificação só acessa a imobiliária com o código', async () => {
    const before = await as('ownerA', () => q(`select id from public.properties where tenant_id = $1`, [tenantA]))
    await as('server', () => q(`insert into auth.mfa_factors (user_id, status) values ($1, 'verified')`, [U.ownerA]))
    try {
      const tenants = await as('ownerA', () => q(`select id from public.tenants`), 'aal1')
      assert.equal(tenants.length, 0, 'senha sozinha não mostra a imobiliária')
      const props = await as('ownerA', () => q(`select id from public.properties where tenant_id = $1`, [tenantA]), 'aal1')
      assert.equal(props.length, 0)
      await as('ownerA', () =>
        rejects(q(`insert into public.properties (tenant_id, title, type, purpose, price) values ($1, 'X', 'casa', 'venda', 1)`, [tenantA]), /row-level security/),
      'aal1')
      await as('ownerA', () => rejects(q(`select public.tenant_metrics($1, 30)`, [tenantA]), /not allowed|42501|permission/i), 'aal1')
      const withCode = await as('ownerA', () => q(`select id from public.properties where tenant_id = $1`, [tenantA]), 'aal2')
      assert.equal(withCode.length, before.length, 'com o código, tudo como antes')
    } finally {
      await as('server', () => q(`update auth.mfa_factors set status = 'unverified' where user_id = $1`, [U.ownerA]))
    }
  })

  test('fator ainda não confirmado não bloqueia (cadastro em andamento)', async () => {
    const tenants = await as('ownerA', () => q(`select id from public.tenants`), 'aal1')
    assert.equal(tenants.length, 1)
  })
})

describe('modalidade corretor (perfil público, imóveis, depoimentos)', () => {
  const SOLO = '66666666-6666-4666-8666-666666666666'
  let soloBroker
  let agencyBroker
  let soloPublished

  before(async () => {
    await as('server', async () => {
      await q(`insert into public.tenants (id, slug, name, plan_code, kind) values ($1, 'joao-corretor', 'João Corretor', 'corretor', 'solo')`, [SOLO])
      await q(`insert into public.tenant_settings (tenant_id, display_name) values ($1, 'João Corretor')`, [SOLO])
      await q(`insert into public.tenant_members (tenant_id, user_id, role) values ($1, $2, 'owner')`, [SOLO, U.outsider])
      soloBroker = (await q(
        `insert into public.brokers (tenant_id, user_id, name, creci, whatsapp, profile_slug, public_profile, headline)
         values ($1, $2, 'João Silva', 'CRECI 1234', '5584999990000', 'joao-silva', true, 'Especialista em condomínios') returning id`,
        [SOLO, U.outsider],
      ))[0].id
      soloPublished = (await q(`insert into public.properties (tenant_id, title, type, status, city) values ($1, 'Casa do João', 'casa', 'published', 'Natal') returning id`, [SOLO]))[0].id
      await q(`insert into public.properties (tenant_id, title, type, status) values ($1, 'Rascunho do João', 'casa', 'draft')`, [SOLO])
      // Corretor da imobiliária A com página própria.
      agencyBroker = (await q(`select id from public.brokers where tenant_id = $1 and user_id = $2`, [tenantA, U.brokerA]))[0].id
      await q(`update public.brokers set profile_slug = 'corretor-a', public_profile = true where id = $1`, [agencyBroker])
    })
  })

  test('contas existentes continuam como imobiliária', async () => {
    const rows = await as('server', () => q(`select kind from public.tenants where id = any($1)`, [[tenantA, tenantB]]))
    assert.deepEqual(rows.map((r) => r.kind), ['agency', 'agency'])
  })

  test('perfil público: só publicado, ativo e sem dados internos', async () => {
    const [{ p }] = await as('anon', () => q(`select public.get_broker_profile('JOAO-SILVA') as p`))
    assert.equal(p.name, 'João Silva')
    assert.equal(p.account.kind, 'solo')
    assert.equal(p.whatsapp, '5584999990000')
    assert.equal(p.professionalTitle, null)
    assert.equal(p.user_id, undefined)
    assert.equal(p.userId, undefined)
    await as('server', () => q(`update public.brokers set public_profile = false where id = $1`, [soloBroker]))
    assert.equal((await as('anon', () => q(`select public.get_broker_profile('joao-silva') as p`)))[0].p, null)
    await as('server', () => q(`update public.brokers set public_profile = true where id = $1`, [soloBroker]))
    await as('server', () => q(`update public.tenants set status = 'suspended' where id = $1`, [SOLO]))
    assert.equal((await as('anon', () => q(`select public.get_broker_profile('joao-silva') as p`)))[0].p, null)
    await as('server', () => q(`update public.tenants set status = 'active' where id = $1`, [SOLO]))
  })

  test('imóveis: autônomo = publicados da conta; de imobiliária = só os que ele atende', async () => {
    const solo = await as('anon', () => q(`select id from public.get_broker_properties('joao-silva')`))
    assert.deepEqual(solo.map((r) => r.id), [soloPublished])
    const agency = await as('anon', () => q(`select id, broker_name from public.get_broker_properties('corretor-a')`))
    assert.ok(agency.length >= 1)
    const owners = await as('server', () => q(`select distinct broker_id from public.properties where id = any($1)`, [agency.map((r) => r.id)]))
    assert.deepEqual(owners.map((r) => r.broker_id), [agencyBroker])
  })

  test('endereço do perfil: único, formato válido e palavras reservadas recusadas', async () => {
    await as('server', () => rejects(q(`update public.brokers set profile_slug = 'joao-silva' where id = $1`, [agencyBroker]), /duplicate key|unique/))
    await as('server', () => rejects(q(`update public.brokers set profile_slug = 'entrar' where id = $1`, [agencyBroker]), /check constraint/))
    await as('server', () => rejects(q(`update public.brokers set profile_slug = 'Com Espaço' where id = $1`, [agencyBroker]), /check constraint/))
  })

  test('corretor edita o próprio perfil, mas não se marca como demonstração', async () => {
    const ok = await as('brokerA', () => q(`update public.brokers set headline = 'Apartamentos no Tirol' where id = $1 returning id`, [agencyBroker]))
    assert.equal(ok.length, 1)
    await as('brokerA', () => rejects(q(`update public.brokers set is_demo = true where id = $1`, [agencyBroker]), /demo flag/))
  })

  test('depoimentos: dono cadastra manual; origem verificada é da plataforma; isolados entre contas', async () => {
    await as('outsider', () => q(`insert into public.broker_testimonials (tenant_id, broker_id, author_name, rating, comment) values ($1, $2, 'Maria', 5, 'Ótimo atendimento')`, [SOLO, soloBroker]))
    await as('outsider', () => q(`insert into public.broker_testimonials (tenant_id, broker_id, author_name, rating, comment, status) values ($1, $2, 'Oculto', 4, 'Não aparece', 'hidden')`, [SOLO, soloBroker]))
    await as('outsider', () =>
      rejects(q(`insert into public.broker_testimonials (tenant_id, broker_id, author_name, rating, comment, source) values ($1, $2, 'Falso', 5, 'Verificado?', 'verified')`, [SOLO, soloBroker]), /managed by the platform/),
    )
    await as('ownerA', () =>
      rejects(q(`insert into public.broker_testimonials (tenant_id, broker_id, author_name, rating, comment) values ($1, $2, 'Intruso', 5, 'Outra conta')`, [SOLO, soloBroker]), /row-level security/),
    )
    assert.equal((await as('ownerA', () => q(`select id from public.broker_testimonials where tenant_id = $1`, [SOLO]))).length, 0)
    await as('anon', () => rejects(q(`select id from public.broker_testimonials`), /permission denied/))
    const pub = await as('anon', () => q(`select author_name, source from public.get_broker_testimonials('joao-silva')`))
    assert.deepEqual(pub, [{ author_name: 'Maria', source: 'manual' }])
  })

  test('contato pela página do corretor chega a ele', async () => {
    const [{ id }] = await as('anon', () =>
      q(`select public.submit_broker_lead('joao-silva', 'form', null, 'Cliente', '84988887777', null, 'Quero ver casas') as id`),
    )
    const [lead] = await as('server', () => q(`select tenant_id, broker_id, source from public.leads where id = $1`, [id]))
    assert.deepEqual(lead, { tenant_id: SOLO, broker_id: soloBroker, source: 'broker_page' })
    await as('anon', () => rejects(q(`select public.submit_broker_lead('nao-existe', 'form', null, 'X', '84988887777')`), /invalid broker/))
  })
})

describe('clientes em processo (cadastro, documentos e histórico)', () => {
  let brokerRow
  let mine
  let other

  before(async () => {
    ;[{ id: brokerRow }] = await as('server', () => q(`select id from public.brokers where tenant_id = $1 and user_id = $2`, [tenantA, U.brokerA]))
  })

  test('CPF precisa ser válido e único na imobiliária', async () => {
    await as('ownerA', () =>
      rejects(q(`insert into public.clients (tenant_id, full_name, cpf, phone) values ($1, 'Ana Souza', '12345678900', '84999990000')`, [tenantA]), /check constraint/),
    )
    ;[{ id: other }] = await as('ownerA', () =>
      q(`insert into public.clients (tenant_id, full_name, cpf, phone) values ($1, 'Ana Souza', '52998224725', '84999990000') returning id`, [tenantA]),
    )
    await as('ownerA', () =>
      rejects(q(`insert into public.clients (tenant_id, full_name, cpf, phone) values ($1, 'Outra Ana', '52998224725', '84999990001')`, [tenantA]), /duplicate key|unique/),
    )
  })

  test('corretor cadastra só em nome próprio e vê só os dele', async () => {
    await as('brokerA', () =>
      rejects(q(`insert into public.clients (tenant_id, full_name, cpf, phone) values ($1, 'Sem dono', '11144477735', '84999990002')`, [tenantA]), /row-level security/),
    )
    ;[{ id: mine }] = await as('brokerA', () =>
      q(`insert into public.clients (tenant_id, broker_id, full_name, cpf, phone, income_type) values ($1, $2, 'Bruno Lima', '11144477735', '84999990002', 'informal') returning id`, [tenantA, brokerRow]),
    )
    const seen = await as('brokerA', () => q(`select id from public.clients where tenant_id = $1`, [tenantA]))
    assert.deepEqual(seen.map((r) => r.id), [mine])
    await as('brokerA', () => rejects(q(`update public.clients set broker_id = null where id = $1`, [mine]), /reassign/))
    await as('brokerA', () => rejects(q(`delete from public.clients where id = $1 returning id`, [mine]).then((r) => assert.equal(r.length, 1)), /./))
    assert.equal((await as('ownerB', () => q(`select id from public.clients`))).length, 0)
    await as('anon', () => rejects(q(`select id from public.clients`), /permission denied/))
  })

  test('etapa: muda a data e registra histórico', async () => {
    await as('brokerA', () => q(`update public.clients set stage = 'in_review' where id = $1`, [mine]))
    const events = await as('brokerA', () => q(`select kind, detail from public.client_events where client_id = $1 order by id`, [mine]))
    assert.deepEqual(events.map((e) => e.kind), ['created', 'stage'])
    assert.deepEqual(events[1].detail, { from: 'docs_pending', to: 'in_review' })
    assert.equal((await as('brokerA', () => q(`select id from public.client_events where client_id = $1`, [other]))).length, 0)
  })

  test('documentos: arquivo na pasta do cliente; só quem acessa o cliente envia/lê; gerente aprova', async () => {
    const path = `${tenantA}/${mine}/rg.pdf`
    await as('brokerA', () => q(`insert into storage.objects (bucket_id, name) values ('client-documents', $1)`, [path]))
    await as('brokerA', () =>
      rejects(q(`insert into storage.objects (bucket_id, name) values ('client-documents', $1)`, [`${tenantA}/${other}/x.pdf`]), /row-level security/),
    )
    await as('ownerB', () => rejects(q(`insert into storage.objects (bucket_id, name) values ('client-documents', $1)`, [`${tenantA}/${mine}/y.pdf`]), /row-level security/))
    assert.equal((await as('ownerB', () => q(`select name from storage.objects where bucket_id = 'client-documents'`))).length, 0)

    const [{ id: doc }] = await as('brokerA', () =>
      q(`insert into public.client_documents (tenant_id, client_id, kind, storage_path, file_name) values ($1, $2, 'identidade', $3, 'rg.pdf') returning id`, [tenantA, mine, path]),
    )
    const notChanged = await as('brokerA', () => q(`update public.client_documents set status = 'accepted' where id = $1 returning id`, [doc]))
    assert.equal(notChanged.length, 0)
    await as('ownerA', () => q(`update public.client_documents set status = 'accepted' where id = $1`, [doc]))
    const kinds = await as('ownerA', () => q(`select kind from public.client_events where client_id = $1 order by id`, [mine]))
    assert.deepEqual(kinds.map((e) => e.kind), ['created', 'stage', 'document_added', 'document_status'])
  })

  test('gerente exclui o cliente e tudo dele vai junto', async () => {
    await as('ownerA', () => q(`delete from public.clients where id = $1`, [mine]))
    assert.equal((await as('server', () => q(`select id from public.client_documents where client_id = $1`, [mine]))).length, 0)
    assert.equal((await as('server', () => q(`select id from public.client_events where client_id = $1`, [mine]))).length, 0)
  })
})

// =====================================================================================
// Impulsigo Corretor · Fase 01 (migrations 0013 e 0014)
// =====================================================================================
describe('CRM: etapas, agenda, propostas e histórico', () => {
  let broker
  let lead
  let othersLead

  before(async () => {
    await as('server', async () => {
      broker = (await q(`select id from public.brokers where tenant_id = $1 and user_id = $2`, [tenantA, U.brokerA]))[0].id
      lead = (await q(`insert into public.leads (tenant_id, broker_id, name, phone, channel) values ($1, $2, 'Ana Compradora', '84999991234', 'form') returning id`, [tenantA, broker]))[0].id
      othersLead = (await q(`insert into public.leads (tenant_id, name, phone, channel) values ($1, 'Sem responsável', '84999995678', 'form') returning id`, [tenantA]))[0].id
    })
  })

  test('funil com as 8 etapas; contato aceita "qualificado" e "proposta"', async () => {
    const values = await q(`select unnest(enum_range(null::public.lead_status))::text as v`)
    assert.deepEqual(values.map((r) => r.v), ['new', 'contacted', 'qualified', 'visit_scheduled', 'negotiation', 'proposal', 'converted', 'lost'])
    const moved = await as('brokerA', () => q(`update public.leads set status = 'qualified' where id = $1 returning status`, [lead]))
    assert.equal(moved[0].status, 'qualified')
  })

  test('tarefa: corretor cria em nome próprio no contato que atende; não no dos outros', async () => {
    const own = await as('brokerA', () =>
      q(`insert into public.crm_tasks (tenant_id, lead_id, broker_id, kind, title, due_at) values ($1, $2, $3, 'call', 'Ligar para Ana', now() + interval '1 day') returning id`, [tenantA, lead, broker]),
    )
    assert.equal(own.length, 1)
    await as('brokerA', () =>
      rejects(q(`insert into public.crm_tasks (tenant_id, lead_id, broker_id, title, due_at) values ($1, $2, $3, 'Invadir', now())`, [tenantA, othersLead, broker]), /row-level security/),
    )
    await as('brokerA', () =>
      rejects(q(`insert into public.crm_tasks (tenant_id, title, due_at) values ($1, 'Sem responsável', now())`, [tenantA]), /row-level security/),
    )
    await as('ownerB', () =>
      rejects(q(`insert into public.crm_tasks (tenant_id, lead_id, title, due_at) values ($1, $2, 'Outra conta', now())`, [tenantA, lead]), /row-level security/),
    )
    assert.equal((await as('ownerB', () => q(`select id from public.crm_tasks`))).length, 0)
    assert.equal((await as('ownerA', () => q(`select id from public.crm_tasks where lead_id = $1`, [lead]))).length, 1)
  })

  test('visita agendada leva o contato para "Visita agendada" e conclusão entra no histórico', async () => {
    const [{ id: visit }] = await as('brokerA', () =>
      q(`insert into public.crm_tasks (tenant_id, lead_id, broker_id, kind, title, due_at) values ($1, $2, $3, 'visit', 'Visita ao apartamento', now() + interval '2 days') returning id`, [tenantA, lead, broker]),
    )
    const [{ status }] = await as('brokerA', () => q(`select status from public.leads where id = $1`, [lead]))
    assert.equal(status, 'visit_scheduled')
    await as('brokerA', () => q(`update public.crm_tasks set done_at = now() where id = $1`, [visit]))
    const kinds = await as('brokerA', () => q(`select kind from public.lead_events where lead_id = $1 order by id`, [lead]))
    assert.deepEqual(kinds.map((e) => e.kind), ['created', 'status', 'task_created', 'task_created', 'status', 'task_done'])
  })

  test('proposta: avança para "Proposta"; aceita vira "Ganho"; só quem atende o contato registra', async () => {
    const [{ id: proposal }] = await as('brokerA', () =>
      q(`insert into public.proposals (tenant_id, lead_id, amount, terms) values ($1, $2, 480000, 'Financiamento') returning id`, [tenantA, lead]),
    )
    assert.equal((await as('brokerA', () => q(`select status from public.leads where id = $1`, [lead])))[0].status, 'proposal')
    await as('brokerA', () => q(`update public.proposals set status = 'accepted' where id = $1`, [proposal]))
    assert.equal((await as('brokerA', () => q(`select status from public.leads where id = $1`, [lead])))[0].status, 'converted')
    await as('brokerA', () =>
      rejects(q(`insert into public.proposals (tenant_id, lead_id, amount) values ($1, $2, 100000)`, [tenantA, othersLead]), /row-level security/),
    )
    await as('ownerB', () => rejects(q(`insert into public.proposals (tenant_id, lead_id, amount) values ($1, $2, 1)`, [tenantA, lead]), /row-level security/))
    assert.equal((await as('ownerB', () => q(`select id from public.proposals`))).length, 0)
    await rejects(as('brokerA', () => q(`insert into public.proposals (tenant_id, lead_id, amount) values ($1, $2, 0)`, [tenantA, lead])), /check constraint/)
  })

  test('histórico: só gatilhos escrevem; outra conta e corretor sem acesso não leem', async () => {
    await as('brokerA', () =>
      rejects(q(`insert into public.lead_events (tenant_id, lead_id, kind) values ($1, $2, 'note')`, [tenantA, lead]), /permission denied/),
    )
    assert.equal((await as('ownerB', () => q(`select id from public.lead_events where lead_id = $1`, [lead]))).length, 0)
    assert.equal((await as('brokerA', () => q(`select id from public.lead_events where lead_id = $1`, [othersLead]))).length, 0)
    const kinds = await as('ownerA', () => q(`select kind from public.lead_events where lead_id = $1 order by id`, [lead]))
    assert.ok(kinds.some((e) => e.kind === 'proposal') && kinds.some((e) => e.kind === 'proposal_status'))
  })
})

describe('cadastro aberto do corretor (aguardando aprovação)', () => {
  let account

  test('anônimo não cria conta', async () => {
    await as('anon', () => rejects(q(`select public.create_solo_account('Fulano', 'fulano-corretor')`), /permission denied/))
  })

  test('valida endereço e dados antes de criar', async () => {
    await as('newbie', () => rejects(q(`select public.create_solo_account('Bia', 'dashboard')`), /invalid slug/))
    await as('newbie', () => rejects(q(`select public.create_solo_account('Bia', 'Bia Lima!')`), /invalid slug/))
    await as('newbie', () => rejects(q(`select public.create_solo_account('Bia', 'joao-silva')`), /slug already taken/))
    await as('newbie', () => rejects(q(`select public.create_solo_account('Bia', 'bia-lima', null, '123')`), /invalid whatsapp/))
  })

  test('cria conta de corretor aguardando aprovação, com página ainda fora do ar', async () => {
    account = (await as('newbie', () => q(`select public.create_solo_account('Bia Lima', 'Bia-Lima', 'CRECI-RN 9999', '(84) 99999-0000') as id`)))[0].id
    const [t] = await as('newbie', () => q(`select kind, status, plan_code from public.tenants where id = $1`, [account]))
    assert.deepEqual(t, { kind: 'solo', status: 'pending', plan_code: 'presenca_pro' })
    const [m] = await as('newbie', () => q(`select role from public.tenant_members where tenant_id = $1`, [account]))
    assert.equal(m.role, 'owner')
    const [b] = await as('newbie', () => q(`select profile_slug, public_profile, whatsapp, creci from public.brokers where tenant_id = $1`, [account]))
    assert.deepEqual(b, { profile_slug: 'bia-lima', public_profile: false, whatsapp: '84999990000', creci: 'CRECI-RN 9999' })
    // Mesmo publicando o perfil, a página só aparece depois da aprovação.
    await as('newbie', () => q(`update public.brokers set public_profile = true where tenant_id = $1`, [account]))
    const [{ p }] = await as('anon', () => q(`select public.get_broker_profile('bia-lima') as p`))
    assert.equal(p, null)
  })

  test('uma conta por pessoa; o corretor não se aprova sozinho', async () => {
    await as('newbie', () => rejects(q(`select public.create_solo_account('Bia 2', 'bia-lima-2')`), /already has an account/))
    await as('newbie', () => rejects(q(`select public.platform_update_tenant($1, null, 'active')`, [account]), /not_allowed/))
    const [{ status }] = await as('server', () => q(`select status from public.tenants where id = $1`, [account]))
    assert.equal(status, 'pending')
  })

  test('admin da plataforma aprova e a página vai ao ar', async () => {
    await as('platform', () => q(`select public.platform_update_tenant($1, null, 'active')`, [account]))
    const [{ p }] = await as('anon', () => q(`select public.get_broker_profile('bia-lima') as p`))
    assert.equal(p.name, 'Bia Lima')
    assert.deepEqual(p.socialLinks, {})
  })
})

describe('planos comerciais', () => {
  test('anônimo lê nome comercial e preços dos planos à venda', async () => {
    const rows = await as('anon', () => q(`select code, public_name, setup_fee::float, monthly_fee::float from public.plans where audience = 'solo' and active order by position`))
    assert.deepEqual(rows, [
      { code: 'presenca_pro', public_name: 'IMPULSIGO START', setup_fee: 597, monthly_fee: 59.9 },
      { code: 'corretor_premium', public_name: 'IMPULSIGO PRO', setup_fee: 1197, monthly_fee: 119.9 },
      { code: 'corretor_360', public_name: 'IMPULSIGO 360°', setup_fee: 1797, monthly_fee: 1197 },
      { code: 'crm_essencial', public_name: 'CRM ESSENCIAL', setup_fee: 0, monthly_fee: 49.9 },
    ])
  })

  test('só o admin da plataforma ajusta preços; limites e recursos não mudam pela API', async () => {
    const byOwner = await as('ownerA', () => q(`update public.plans set monthly_fee = 1 where code = 'presenca_pro' returning code`))
    assert.equal(byOwner.length, 0)
    await as('anon', () => rejects(q(`update public.plans set monthly_fee = 1 where code = 'presenca_pro'`), /permission denied/))
    await as('platform', () => q(`update public.plans set monthly_fee = 119 where code = 'presenca_pro'`))
    assert.equal((await q(`select monthly_fee::float as v from public.plans where code = 'presenca_pro'`))[0].v, 119)
    await as('platform', () => rejects(q(`update public.plans set limits = '{}' where code = 'presenca_pro'`), /permission denied/))
    await as('platform', () => q(`update public.plans set monthly_fee = 59.90 where code = 'presenca_pro'`))
  })
})

describe('limites dos planos do corretor (validados no banco)', () => {
  let solo
  let prop
  const photo = (n) => q(`insert into public.property_media (tenant_id, property_id, storage_path, position) values ($1, $2, $3, $4) returning id`,
    [solo, prop, `${solo}/${prop}/f${n}.webp`, n])

  before(async () => {
    solo = (await q(`select id from public.tenants where slug = 'bia-lima'`))[0].id
    prop = (await as('newbie', () => q(`insert into public.properties (tenant_id, title, type, neighborhood, city) values ($1, 'Apartamento com vista', 'apartamento', 'Ponta Negra', 'Natal') returning id`, [solo])))[0].id
  })

  test('Presença Pro: limites e recursos lidos pelo próprio corretor', async () => {
    const [{ e }] = await as('newbie', () => q(`select public.tenant_entitlements($1) as e`, [solo]))
    assert.equal(e.plan, 'presenca_pro')
    assert.equal(e.limits.max_properties, 50)
    assert.equal(e.limits.max_photos_per_property, 20)
    assert.equal(e.features.business_card, true)
    assert.equal(e.features.qr_codes, false)
    await as('ownerA', () => rejects(q(`select public.tenant_entitlements($1)`, [solo]), /not a member/))
  })

  test('outra conta não envia fotos para o imóvel do corretor', async () => {
    await as('ownerA', () => rejects(q(`insert into public.property_media (tenant_id, property_id, storage_path) values ($1, $2, 'x')`, [solo, prop]), /row-level security/))
  })

  test('Presença Pro: até 20 fotos por imóvel; reordenar não conta como foto nova', async () => {
    for (let n = 1; n <= 20; n++) await as('newbie', () => photo(n))
    await as('newbie', () => rejects(photo(21), /plan_limit_reached:max_photos_per_property/))
    await as('newbie', () => q(`update public.property_media set position = position + 100 where property_id = $1`, [prop]))
    const [{ n }] = await q(`select count(*)::int as n from public.property_media where property_id = $1`, [prop])
    assert.equal(n, 20)
  })

  test('upgrade para Premium libera 30 fotos; downgrade não apaga nada, só bloqueia novas', async () => {
    await as('newbie', () => rejects(q(`select public.platform_update_tenant($1, 'corretor_premium')`, [solo]), /not_allowed/))
    await as('platform', () => q(`select public.platform_update_tenant($1, 'corretor_premium')`, [solo]))
    const [s1] = await q(`select plan_code from public.subscriptions where tenant_id = $1`, [solo])
    assert.equal(s1.plan_code, 'corretor_premium')
    for (let n = 21; n <= 30; n++) await as('newbie', () => photo(n))
    await as('newbie', () => rejects(photo(31), /max_photos_per_property/))
    await as('platform', () => q(`select public.platform_update_tenant($1, 'presenca_pro')`, [solo]))
    const [{ n }] = await q(`select count(*)::int as n from public.property_media where property_id = $1`, [prop])
    assert.equal(n, 30)
    await as('newbie', () => rejects(photo(32), /max_photos_per_property/))
  })

  test('Presença Pro: até 50 imóveis ativos (arquivados não contam)', async () => {
    await as('newbie', () => q(`insert into public.properties (tenant_id, title, type, neighborhood, city)
      select $1, 'Casa ' || g, 'casa', 'Centro', 'Natal' from generate_series(1, 49) g`, [solo]))
    await as('newbie', () => rejects(
      q(`insert into public.properties (tenant_id, title, type, neighborhood, city) values ($1, 'Casa extra', 'casa', 'Centro', 'Natal')`, [solo]),
      /plan_limit_reached:max_properties/))
    await as('newbie', () => q(`update public.properties set status = 'archived' where tenant_id = $1 and title = 'Casa 1'`, [solo]))
    await as('newbie', () => q(`insert into public.properties (tenant_id, title, type, neighborhood, city) values ($1, 'Casa extra', 'casa', 'Centro', 'Natal')`, [solo]))
  })

  test('Impulsigo 360°: plano novo com os mesmos limites e recursos do Pro', async () => {
    await as('platform', () => q(`select public.platform_update_tenant($1, 'corretor_360')`, [solo]))
    const [{ e }] = await as('newbie', () => q(`select public.tenant_entitlements($1) as e`, [solo]))
    assert.equal(e.plan, 'corretor_360')
    assert.equal(e.limits.max_properties, 150)
    assert.equal(e.limits.max_photos_per_property, 30)
    assert.equal(e.features.property_videos, true)
    await as('platform', () => q(`select public.platform_update_tenant($1, 'presenca_pro')`, [solo]))
  })

  test('plano legado "corretor" não é mais oferecido', async () => {
    await as('platform', () => rejects(q(`select public.platform_update_tenant($1, 'corretor')`, [solo]), /invalid_plan/))
  })

  test('buckets públicos: só imagens de até 5 MB', async () => {
    const rows = await q(`select id, file_size_limit::int as max, allowed_mime_types as mime from storage.buckets where id in ('property-media', 'tenant-assets') order by id`)
    assert.deepEqual(rows.map((r) => [r.id, r.max, r.mime]), [
      ['property-media', 5242880, ['image/webp', 'image/jpeg', 'image/png']],
      ['tenant-assets', 5242880, ['image/webp', 'image/jpeg', 'image/png']],
    ])
  })

  test('as migrations 0015, 0016 e 0017 podem ser aplicadas de novo sem efeito colateral', async () => {
    await db.exec(sql('migrations/0015_planos_comerciais.sql'))
    await db.exec(sql('migrations/0016_videos_imoveis.sql'))
    await db.exec(sql('migrations/0017_tabela_comercial_2026.sql'))
    const rows = await q(`select code, setup_fee::float as setup, monthly_fee::float as fee, limits ->> 'max_photos_per_property' as photos from public.plans where code in ('presenca_pro', 'corretor_premium', 'corretor_360') order by position`)
    assert.deepEqual(rows, [
      { code: 'presenca_pro', setup: 597, fee: 59.9, photos: '20' },
      { code: 'corretor_premium', setup: 1197, fee: 119.9, photos: '30' },
      { code: 'corretor_360', setup: 1797, fee: 1197, photos: '30' },
    ])
    const [{ n }] = await q(`select count(*)::int as n from public.property_media where property_id = $1`, [prop])
    assert.equal(n, 30)
  })
})

describe('vídeos nos anúncios (Premium, só links do YouTube/Vimeo)', () => {
  let solo
  let prop
  const video = (url, extra = {}) => q(`insert into public.property_media (tenant_id, property_id, kind, url, storage_path) values ($1, $2, 'video', $3, $4) returning id`,
    [solo, prop, url, extra.storage_path ?? null])

  before(async () => {
    solo = (await q(`select id from public.tenants where slug = 'bia-lima'`))[0].id
    // O Presença Pro desta conta já está no limite de 50 imóveis (teste anterior): cria no Premium.
    await as('platform', () => q(`select public.platform_update_tenant($1, 'corretor_premium')`, [solo]))
    prop = (await as('newbie', () => q(`insert into public.properties (tenant_id, title, type, neighborhood, city) values ($1, 'Cobertura com vídeo', 'cobertura', 'Ponta Negra', 'Natal') returning id`, [solo])))[0].id
  })

  test('Presença Pro não cadastra vídeo', async () => {
    await as('platform', () => q(`select public.platform_update_tenant($1, 'presenca_pro')`, [solo]))
    await as('newbie', () => rejects(video('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), /plan_feature_unavailable:property_videos/))
  })

  test('Premium: até 3 vídeos por imóvel, só links válidos e sem arquivo', async () => {
    await as('platform', () => q(`select public.platform_update_tenant($1, 'corretor_premium')`, [solo]))
    await as('newbie', () => video('https://www.youtube.com/watch?v=dQw4w9WgXcQ'))
    await as('newbie', () => video('https://vimeo.com/123456789'))
    await as('newbie', () => rejects(video('https://evil.example.com/v.mp4'), /invalid_video_url/))
    await as('newbie', () => rejects(video('javascript:alert(1)'), /invalid_video_url/))
    await as('newbie', () => rejects(video('https://youtu.be/dQw4w9WgXcQ', { storage_path: `${solo}/${prop}/v.mp4` }), /invalid_video_url/))
    await as('newbie', () => video('https://youtu.be/dQw4w9WgXcQ'))
    await as('newbie', () => rejects(video('https://youtu.be/aaaaaaaaaaa'), /plan_limit_reached:max_videos_per_property/))
    // Trocar o link de um vídeo existente vale a mesma validação.
    await as('newbie', () => rejects(q(`update public.property_media set url = 'https://evil.example.com/x' where property_id = $1 and kind = 'video' and url like 'https://vimeo%'`, [prop]), /invalid_video_url/))
  })

  test('fotos continuam com o limite do plano e não contam como vídeo', async () => {
    await as('newbie', () => q(`insert into public.property_media (tenant_id, property_id, storage_path) values ($1, $2, 'x.webp')`, [solo, prop]))
    const [{ n }] = await q(`select count(*)::int as n from public.property_media where property_id = $1 and kind = 'video'`, [prop])
    assert.equal(n, 3)
  })

  test('outra conta não cadastra vídeo no imóvel do corretor; downgrade não apaga vídeos', async () => {
    await as('ownerA', () => rejects(q(`insert into public.property_media (tenant_id, property_id, kind, url) values ($1, $2, 'video', 'https://youtu.be/bbbbbbbbbbb')`, [solo, prop]), /row-level security|max_videos/))
    await as('platform', () => q(`select public.platform_update_tenant($1, 'presenca_pro')`, [solo]))
    const [{ n }] = await q(`select count(*)::int as n from public.property_media where property_id = $1 and kind = 'video'`, [prop])
    assert.equal(n, 3)
  })
})

describe('operação SaaS: CRM avulso, recursos por plano, assinaturas (0018)', () => {
  let crmAccount
  let solo
  let crmLead
  let soloLead

  before(async () => {
    solo = (await q(`select id from public.tenants where kind = 'solo' and created_by = $1`, [U.newbie]))[0].id
    await as('platform', () => q(`select public.platform_update_tenant($1, 'presenca_pro')`, [solo]))
    soloLead = (await q(`insert into public.leads (tenant_id, name, phone, channel) values ($1, 'Lead do Start', '84988887777', 'form') returning id`, [solo]))[0].id
  })

  test('cadastro com plano: só planos à venda para o público solo; conta nasce aguardando aprovação', async () => {
    await as('crm', () => rejects(q(`select public.create_account('Carla CRM', 'carla-crm', 'crm_connect')`), /invalid_plan/))
    await as('crm', () => rejects(q(`select public.create_account('Carla CRM', 'carla-crm', 'premium')`), /invalid_plan/))
    await as('crm', () => rejects(q(`select public.create_account('Carla CRM', 'carla-crm', 'crm_essencial', null, null, 'astronauta')`), /invalid segment/))
    await as('anon', () => rejects(q(`select public.create_account('X', 'xx-x', 'crm_essencial')`), /permission denied/))
    crmAccount = (await as('crm', () => q(`select public.create_account('Carla CRM', 'carla-crm', 'crm_essencial', '(84) 98888-0000', 'Carla Imóveis', 'imobiliaria', 'organizar_leads', null, 'emerald') as id`)))[0].id
    const [t] = await q(`select status, plan_code, kind, name from public.tenants where id = $1`, [crmAccount])
    assert.deepEqual(t, { status: 'pending', plan_code: 'crm_essencial', kind: 'solo', name: 'Carla Imóveis' })
    const [sub] = await q(`select status, monthly_amount::float as m from public.subscriptions where tenant_id = $1`, [crmAccount])
    assert.deepEqual(sub, { status: 'trialing', m: 49.9 })
    const [o] = await as('crm', () => q(`select segment, goal, requested_plan from public.tenant_onboarding where tenant_id = $1`, [crmAccount]))
    assert.deepEqual(o, { segment: 'imobiliaria', goal: 'organizar_leads', requested_plan: 'crm_essencial' })
    await as('crm', () => rejects(q(`select public.create_account('Outra', 'outra-conta', 'crm_essencial')`), /already has an account/))
    await as('ownerA', () => rejects(q(`select segment from public.tenant_onboarding where tenant_id = $1`, [crmAccount]).then((r) => { if (!r.length) throw new Error('hidden') }), /hidden/))
  })

  test('CRM sem site: não publica perfil nem imóvel; usa o funil completo', async () => {
    await as('crm', () => rejects(q(`update public.brokers set public_profile = true where tenant_id = $1`, [crmAccount]), /plan_feature_unavailable:public_site/))
    await as('crm', () => rejects(q(
      `insert into public.properties (tenant_id, title, type, purpose, neighborhood, city, state, price, status) values ($1, 'Apto', 'apartamento', 'venda', 'Centro', 'Natal', 'RN', 300000, 'published')`, [crmAccount]),
      /plan_feature_unavailable:public_site/))
    const [p] = await as('crm', () => q(`insert into public.properties (tenant_id, title, type, purpose, neighborhood, city, state, price) values ($1, 'Apto interno', 'apartamento', 'venda', 'Centro', 'Natal', 'RN', 300000) returning status`, [crmAccount]))
    assert.equal(p.status, 'draft')
    crmLead = (await as('crm', () => q(`insert into public.leads (tenant_id, name, phone, channel, tags, deal_value, interest, budget_min, budget_max) values ($1, 'Pedro', '84977776666', 'call', '{" vip ","vip","investidor"}', 450000, 'high', 300000, 500000) returning id, tags, stage_changed_at`, [crmAccount])))[0]
    assert.deepEqual([...crmLead.tags].sort(), ['investidor', 'vip'])
    assert.ok(crmLead.stage_changed_at)
    crmLead = crmLead.id
    await as('crm', () => q(`update public.leads set status = 'qualified' where id = $1`, [crmLead]))
    await as('crm', () => q(`insert into public.crm_tasks (tenant_id, lead_id, kind, title, due_at) values ($1, $2, 'follow_up', 'Retornar', now() + interval '1 day')`, [crmAccount, crmLead]))
    await as('crm', () => rejects(q(`update public.leads set budget_min = 600000 where id = $1`, [crmLead]), /leads_crm_fields_check/))
    await as('crm', () => rejects(q(`update public.leads set tags = array[repeat('x', 31)] where id = $1`, [crmLead]), /leads_crm_fields_check/))
  })

  test('motivo de perda só fica gravado quando o contato está perdido', async () => {
    const [lost] = await as('crm', () => q(`update public.leads set status = 'lost', lost_reason = 'Comprou com outro corretor' where id = $1 returning lost_reason`, [crmLead]))
    assert.equal(lost.lost_reason, 'Comprou com outro corretor')
    const [back] = await as('crm', () => q(`update public.leads set status = 'negotiation' where id = $1 returning lost_reason`, [crmLead]))
    assert.equal(back.lost_reason, null)
  })

  test('Start (sem CRM): contato chega e é atendido, mas sem agenda, propostas nem etapas avançadas (no banco)', async () => {
    const [moved] = await as('newbie', () => q(`update public.leads set status = 'contacted' where id = $1 returning status`, [soloLead]))
    assert.equal(moved.status, 'contacted')
    await as('newbie', () => rejects(q(`update public.leads set status = 'qualified' where id = $1`, [soloLead]), /plan_feature_unavailable:crm/))
    await as('newbie', () => rejects(q(`insert into public.crm_tasks (tenant_id, lead_id, title, due_at) values ($1, $2, 'Ligar', now())`, [solo, soloLead]), /row-level security/))
    await as('newbie', () => rejects(q(`insert into public.proposals (tenant_id, lead_id, amount) values ($1, $2, 1000)`, [solo, soloLead]), /row-level security/))
    // Upgrade para o Pro libera; downgrade preserva os dados (só deixam de aparecer).
    await as('platform', () => q(`select public.platform_update_tenant($1, 'corretor_premium')`, [solo]))
    await as('newbie', () => q(`insert into public.crm_tasks (tenant_id, lead_id, title, due_at) values ($1, $2, 'Ligar', now())`, [solo, soloLead]))
    await as('platform', () => q(`select public.platform_update_tenant($1, 'presenca_pro')`, [solo]))
    assert.equal((await as('newbie', () => q(`select id from public.crm_tasks where tenant_id = $1`, [solo]))).length, 0)
    assert.equal((await q(`select id from public.crm_tasks where tenant_id = $1`, [solo])).length, 1)
  })

  test('acompanhamento registrado (follow-up assistido): histórico, data do contato e "em atendimento"', async () => {
    const fresh = (await as('crm', () => q(`insert into public.leads (tenant_id, name, phone, channel) values ($1, 'Lia', '84966665555', 'form') returning id`, [crmAccount])))[0].id
    await as('crm', () => q(`select public.register_lead_contact($1, 'whatsapp', 'Mandei as opções')`, [fresh]))
    const [l] = await q(`select status, last_contact_at is not null as touched from public.leads where id = $1`, [fresh])
    assert.deepEqual(l, { status: 'contacted', touched: true })
    const [e] = await as('crm', () => q(`select kind, detail ->> 'channel' as ch from public.lead_events where lead_id = $1 and kind = 'contact'`, [fresh]))
    assert.deepEqual(e, { kind: 'contact', ch: 'whatsapp' })
    await as('ownerA', () => rejects(q(`select public.register_lead_contact($1, 'call')`, [fresh]), /lead not accessible/))
    await as('crm', () => rejects(q(`select public.register_lead_contact($1, 'pombo')`, [fresh]), /invalid channel/))
  })

  test('assinatura: só o admin ativa, registra pagamento e vê a visão executiva', async () => {
    await as('crm', () => rejects(q(`select public.platform_set_subscription($1, null, 'active')`, [crmAccount]), /not_allowed/))
    await as('crm', () => rejects(q(`select public.platform_record_payment($1, 'monthly', 49.9)`, [crmAccount]), /not_allowed/))
    await as('crm', () => rejects(q(`select public.platform_overview()`), /not_allowed/))
    await as('platform', () => rejects(q(`select public.platform_set_subscription($1, null, 'active')`, [crmAccount]), /not_allowed/), 'aal1')

    await as('platform', () => q(`select public.platform_set_subscription($1, null, 'active', null, null, 0, 5::smallint, 'Primeiro cliente', true)`, [crmAccount]))
    const [t] = await q(`select status from public.tenants where id = $1`, [crmAccount])
    assert.equal(t.status, 'active')
    await as('platform', () => q(`select public.platform_record_payment($1, 'monthly', 49.90, current_date, 'pix')`, [crmAccount]))
    const [sub] = await q(`select status, started_at is not null as started, current_period_end > now() + interval '27 days' as ahead from public.subscriptions where tenant_id = $1`, [crmAccount])
    assert.deepEqual(sub, { status: 'active', started: true, ahead: true })

    const [{ v }] = await as('platform', () => q(`select public.platform_overview() as v`))
    assert.ok(v.mrr >= 49.9)
    assert.ok(v.byPlan.crm_essencial >= 1)
    assert.ok(v.payments.monthly30d >= 49.9)
    assert.ok(v.infra.databaseBytes > 0)

    // Cliente vê os próprios pagamentos; outra conta não; ninguém além do admin lê o log.
    assert.equal((await as('crm', () => q(`select amount from public.subscription_payments where tenant_id = $1`, [crmAccount]))).length, 1)
    assert.equal((await as('ownerA', () => q(`select amount from public.subscription_payments where tenant_id = $1`, [crmAccount]))).length, 0)
    await as('crm', () => rejects(q(`insert into public.subscription_payments (tenant_id, kind, amount) values ($1, 'monthly', 1)`, [crmAccount]), /permission denied|row-level security/))
    assert.equal((await as('crm', () => q(`select id from public.platform_audit_log`))).length, 0)
    const [{ b }] = await as('platform', () => q(`select public.platform_tenant_billing($1) as b`, [crmAccount]))
    assert.equal(b.payments.length, 1)
    assert.ok(b.log.some((l) => l.action === 'subscription_updated'))
    assert.ok(b.log.some((l) => l.action === 'account_created'))
  })

  test('inadimplência: período vencido além da tolerância aparece na lista e na visão executiva', async () => {
    await as('platform', () => q(`select public.platform_set_subscription($1, null, null, now() - interval '10 days')`, [crmAccount]))
    const [{ list }] = await as('platform', () => q(`select public.platform_list_tenants() as list`))
    const row = list.find((r) => r.id === crmAccount)
    assert.equal(row.subscription.overdue, true)
    const [{ v }] = await as('platform', () => q(`select public.platform_overview() as v`))
    assert.ok(v.clients.overdue >= 1)
    // Cancelamento guarda data e motivo; dados continuam.
    await as('platform', () => q(`select public.platform_set_subscription($1, null, 'canceled', null, null, null, null, null, false, 'Mudou de área')`, [crmAccount]))
    const [c] = await q(`select canceled_at is not null as c, cancel_reason from public.subscriptions where tenant_id = $1`, [crmAccount])
    assert.deepEqual(c, { c: true, cancel_reason: 'Mudou de área' })
    assert.ok((await q(`select id from public.leads where tenant_id = $1`, [crmAccount])).length >= 2)
  })

  test('a 0018 pode ser aplicada de novo sem efeito colateral', async () => {
    await db.exec(sql('migrations/0018_crm_saas.sql'))
    const rows = await q(`select code, active, features ->> 'crm' as crm, features ->> 'public_site' as site from public.plans where audience = 'solo' order by position`)
    assert.deepEqual(rows.filter((r) => r.code.startsWith('crm_') || r.code === 'presenca_pro'), [
      { code: 'presenca_pro', active: true, crm: 'false', site: 'true' },
      { code: 'crm_essencial', active: true, crm: 'true', site: 'false' },
      { code: 'crm_connect', active: false, crm: 'true', site: 'false' },
      { code: 'crm_intelligence', active: false, crm: 'true', site: 'false' },
    ])
  })
})
