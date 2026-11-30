-- =====================================================================================
-- Impulsigo Corretor · planos comerciais definitivos (30/11/2026) e limites validados no banco.
--
-- Requer 0013 e 0014 aplicadas antes (colunas comerciais da tabela plans e cadastro do corretor).
-- Idempotente: pode ser aplicada de novo sem efeito colateral. Nada é apagado; contas, imóveis e
-- fotos existentes continuam como estão (os limites valem só para o que for enviado depois).
--
-- • Presença Pro: R$ 69,90/mês, implantação gratuita, até 50 imóveis ativos e 20 fotos por imóvel.
-- • Premium: R$ 119,90/mês, implantação gratuita, até 150 imóveis ativos e 30 fotos por imóvel.
-- • Limite de fotos por imóvel aplicado por trigger (não só na interface).
-- • Buckets públicos de imagens passam a aceitar só imagens de até 5 MB.
-- • Plano legado "corretor" deixa de ser oferecido (contas que já o usam continuam funcionando).
-- Mesmos valores em src/lib/entitlements.ts e src/marketing/offer.ts (conferidos por teste).
-- Reversão: supabase/rollback/0015_planos_comerciais_down.sql
-- =====================================================================================

-- ---------------------------------------------------------------------------
-- 1. Planos do corretor autônomo
-- ---------------------------------------------------------------------------
insert into public.plans (code, name, public_name, audience, position, setup_fee, monthly_fee, highlights, limits, features, active)
values
  ('presenca_pro', 'Presença Pro', 'PRESENÇA PRO', 'solo', 10, 0, 69.90,
   array['Implantação gratuita', 'Até 50 imóveis', 'Até 20 fotos por imóvel', 'Site profissional personalizado',
         'Cartão de visita digital', 'CRM, funil e agenda de visitas', 'Hospedagem, SSL e suporte técnico'],
   '{"max_properties": 50, "max_users": 1, "max_brokers": 1, "max_photos_per_property": 20, "max_videos_per_property": 0}',
   '{"model3d": false, "virtual_tour": false, "analytics_advanced": false, "reports": false, "premium_listings": false,
     "custom_domain": false, "qr_codes": false, "property_videos": false, "business_card": true, "support": "whatsapp"}',
   true),
  ('corretor_premium', 'Premium Corretor', 'PREMIUM', 'solo', 11, 0, 119.90,
   array['Implantação gratuita', 'Até 150 imóveis', 'Até 30 fotos por imóvel', 'Tudo do Presença Pro',
         'Domínio próprio', 'QR Code por imóvel', 'Vídeos nos anúncios', 'Suporte prioritário'],
   '{"max_properties": 150, "max_users": 2, "max_brokers": 1, "max_photos_per_property": 30, "max_videos_per_property": 3}',
   '{"model3d": true, "virtual_tour": true, "analytics_advanced": true, "reports": true, "premium_listings": true,
     "custom_domain": true, "qr_codes": true, "property_videos": true, "business_card": true, "support": "priority"}',
   true)
on conflict (code) do update set
  name = excluded.name,
  public_name = excluded.public_name,
  audience = excluded.audience,
  position = excluded.position,
  setup_fee = excluded.setup_fee,
  monthly_fee = excluded.monthly_fee,
  highlights = excluded.highlights,
  limits = excluded.limits,
  features = excluded.features,
  active = excluded.active;

-- Plano legado do corretor (0009): não é mais vendido. Quem já está nele continua igual;
-- a troca de plano é feita pelo admin da plataforma (platform_update_tenant).
update public.plans set active = false where code = 'corretor' and active;

-- ---------------------------------------------------------------------------
-- 2. Limite de fotos por imóvel (vale para inserções novas; nada existente é removido)
-- ---------------------------------------------------------------------------
create or replace function private.enforce_media_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_max int;
  v_count int;
begin
  if new.kind <> 'photo' then
    return new;
  end if;
  -- Reordenar, trocar a capa ou editar a legenda de uma foto não conta como foto nova.
  if tg_op = 'UPDATE' and old.kind = 'photo' and old.property_id = new.property_id then
    return new;
  end if;
  v_max := nullif(private.plan_entitlements(new.tenant_id) #>> '{limits,max_photos_per_property}', '')::int;
  if v_max is null then
    return new;
  end if;
  -- Envios simultâneos do mesmo imóvel entram em fila (o limite não é furado por concorrência).
  perform pg_advisory_xact_lock(hashtext('property_media:' || new.property_id::text));
  select count(*) into v_count
  from public.property_media m
  where m.property_id = new.property_id and m.kind = 'photo' and m.id <> new.id;
  if v_count >= v_max then
    raise exception 'plan_limit_reached:max_photos_per_property' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function private.enforce_media_plan() from public, anon, authenticated;

drop trigger if exists property_media_plan on public.property_media;
create trigger property_media_plan before insert or update of kind, property_id on public.property_media
  for each row execute function private.enforce_media_plan();

-- ---------------------------------------------------------------------------
-- 3. Arquivos públicos: só imagens, até 5 MB (as fotos já chegam comprimidas pelo painel)
-- ---------------------------------------------------------------------------
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png']
where id in ('property-media', 'tenant-assets');
