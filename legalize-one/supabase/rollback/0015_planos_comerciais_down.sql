-- =====================================================================================
-- Reversão da 0015 (planos comerciais). Não apaga contas, imóveis nem fotos.
-- Volta os planos do corretor para os valores da 0014, remove o limite de fotos por imóvel,
-- reativa o plano legado "corretor" e tira as restrições dos buckets públicos.
-- Rodar manualmente (SQL Editor do Supabase) só se for preciso desfazer a 0015.
-- =====================================================================================
drop trigger if exists property_media_plan on public.property_media;
drop function if exists private.enforce_media_plan();

update public.plans set
  setup_fee = 990, monthly_fee = 99,
  highlights = array['Site profissional', 'Vitrine de imóveis', 'Integração com WhatsApp', 'CRM básico', 'Indicadores essenciais'],
  limits = '{"max_properties": 50, "max_users": 1, "max_brokers": 1}',
  features = '{"model3d": false, "virtual_tour": false, "analytics_advanced": false, "reports": false, "premium_listings": false, "custom_domain": false, "qr_codes": false, "support": "whatsapp"}'
where code = 'presenca_pro';

update public.plans set
  setup_fee = 2490, monthly_fee = 249,
  highlights = array['Tudo do Presença Pro', 'Dashboard comercial avançado', 'Relatórios para proprietários', 'QR Codes rastreáveis',
                     'Recursos de apresentação premium', 'Acompanhamento ampliado'],
  limits = '{"max_properties": 150, "max_users": 2, "max_brokers": 1}',
  features = '{"model3d": true, "virtual_tour": true, "analytics_advanced": true, "reports": true, "premium_listings": true, "custom_domain": false, "qr_codes": true, "support": "priority"}'
where code = 'corretor_premium';

update public.plans set active = true where code = 'corretor';

update storage.buckets set file_size_limit = null, allowed_mime_types = null
where id in ('property-media', 'tenant-assets');
