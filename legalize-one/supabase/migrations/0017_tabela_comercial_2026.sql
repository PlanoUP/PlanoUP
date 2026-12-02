-- =====================================================================================
-- Impulsigo Corretor · Tabela Comercial 2026 (02/12/2026): três planos com implantação.
--
-- Requer 0015 aplicada antes. Idempotente: pode ser aplicada de novo sem efeito colateral.
-- Nada é apagado; contas, imóveis e fotos existentes continuam como estão.
--
-- • Impulsigo Start (código presenca_pro): R$ 597 de implantação + R$ 59,90/mês; 50 imóveis, 20 fotos.
-- • Impulsigo Pro (código corretor_premium): R$ 1.197 + R$ 119,90/mês; 150 imóveis, 30 fotos.
-- • Impulsigo 360° (código corretor_360, novo): R$ 1.797 + R$ 1.197/mês; recursos do Pro + serviços
--   de marketing (tráfego, criativos, vídeos), que são trabalho da equipe e não mudam o banco.
-- Os códigos antigos foram mantidos para não mexer em contas já cadastradas.
-- Planos das imobiliárias (start, pro, premium) não são alterados.
-- Mesmos valores em src/lib/entitlements.ts e src/marketing/offer.ts (conferidos por teste).
-- Reversão: supabase/rollback/0017_tabela_comercial_2026_down.sql
-- =====================================================================================

insert into public.plans (code, name, public_name, audience, position, setup_fee, monthly_fee, highlights, limits, features, active)
values
  ('presenca_pro', 'Impulsigo Start', 'IMPULSIGO START', 'solo', 10, 597.00, 59.90,
   array['Até 50 imóveis', 'Até 20 fotos por imóvel', 'Site profissional personalizado', 'Apresentação de imóveis',
         'Integração com WhatsApp', 'Captação de clientes', 'Hospedagem e suporte'],
   '{"max_properties": 50, "max_users": 1, "max_brokers": 1, "max_photos_per_property": 20, "max_videos_per_property": 0}',
   '{"model3d": false, "virtual_tour": false, "analytics_advanced": false, "reports": false, "premium_listings": false,
     "custom_domain": false, "qr_codes": false, "property_videos": false, "business_card": true, "support": "whatsapp",
     "crm": false, "public_site": true, "whatsapp_api": false, "ai_agents": false}',
   true),
  ('corretor_premium', 'Impulsigo Pro', 'IMPULSIGO PRO', 'solo', 11, 1197.00, 119.90,
   array['Tudo do Start', 'Até 150 imóveis', 'Até 30 fotos por imóvel', 'Catálogo interativo', 'Painel administrativo',
         'CRM integrado e funil de vendas', 'Dashboard gerencial', 'Domínio próprio', 'Suporte prioritário'],
   '{"max_properties": 150, "max_users": 2, "max_brokers": 1, "max_photos_per_property": 30, "max_videos_per_property": 3}',
   '{"model3d": true, "virtual_tour": true, "analytics_advanced": true, "reports": true, "premium_listings": true,
     "custom_domain": true, "qr_codes": true, "property_videos": true, "business_card": true, "support": "priority",
     "crm": true, "public_site": true, "whatsapp_api": false, "ai_agents": false}',
   true),
  ('corretor_360', 'Impulsigo 360°', 'IMPULSIGO 360°', 'solo', 12, 1797.00, 1197.00,
   array['Tudo do Pro', 'Gestão de tráfego pago (verba à parte)', '8 criativos por mês', '4 vídeos por mês',
         'Estratégia de marketing', 'Relatório de desempenho', 'Acompanhamento comercial'],
   '{"max_properties": 150, "max_users": 2, "max_brokers": 1, "max_photos_per_property": 30, "max_videos_per_property": 3}',
   '{"model3d": true, "virtual_tour": true, "analytics_advanced": true, "reports": true, "premium_listings": true,
     "custom_domain": true, "qr_codes": true, "property_videos": true, "business_card": true, "support": "priority",
     "crm": true, "public_site": true, "whatsapp_api": false, "ai_agents": false}',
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
