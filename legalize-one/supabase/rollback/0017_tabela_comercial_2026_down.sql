-- =====================================================================================
-- Reversão da 0017 (Tabela Comercial 2026). Não apaga contas, imóveis nem fotos.
-- Volta Start e Pro para os nomes e valores da 0015 (implantação gratuita, R$ 69,90 e R$ 119,90)
-- e tira o Impulsigo 360° da venda. Contas que já estiverem no 360° continuam funcionando;
-- mude o plano delas pelo admin da plataforma antes, se for o caso.
-- Rodar manualmente (SQL Editor do Supabase) só se for preciso desfazer a 0017.
-- =====================================================================================
update public.plans set
  name = 'Presença Pro', public_name = 'PRESENÇA PRO', setup_fee = 0, monthly_fee = 69.90,
  highlights = array['Implantação gratuita', 'Até 50 imóveis', 'Até 20 fotos por imóvel', 'Site profissional personalizado',
                     'Cartão de visita digital', 'CRM, funil e agenda de visitas', 'Hospedagem, SSL e suporte técnico']
where code = 'presenca_pro';

update public.plans set
  name = 'Premium Corretor', public_name = 'PREMIUM', setup_fee = 0, monthly_fee = 119.90,
  highlights = array['Implantação gratuita', 'Até 150 imóveis', 'Até 30 fotos por imóvel', 'Tudo do Presença Pro',
                     'Domínio próprio', 'QR Code por imóvel', 'Vídeos nos anúncios', 'Suporte prioritário']
where code = 'corretor_premium';

update public.plans set active = false where code = 'corretor_360';
