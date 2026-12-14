# Site da Legalize Soluções Imobiliárias

Site exclusivo do cliente Legalize (plano Pro da Impulsigo), separado da plataforma, mas ligado à conta dele:

- **Contatos do site** → `submit_broker_lead` → caem em Contatos no CRM dele na Impulsigo.
- **Visitas, imóveis vistos e cliques no WhatsApp** → `track_event` → aparecem em Resultados no painel.
- **Imóveis** → os mesmos da conta dele (`get_broker_properties`). Sem imóvel publicado, o site mostra "Novos imóveis em breve".
- **Área do gerente** (`/gerente`) → login da Impulsigo; cadastra, edita, publica e arquiva imóveis e envia fotos nas
  mesmas tabelas do painel (o que ele fizer aqui aparece lá, e vice-versa). As permissões são as do banco.
- Contatos (WhatsApp, e-mail, Instagram, CRECI, cidades, frase) vêm do cadastro dele ("Meu site" no painel).
  Nome do CEO, anos de mercado e sonhos entregues ficam em `src/config.ts`.

## Rodar

```bash
cp .env.example .env.local   # preencher a chave PUBLICÁVEL do Supabase
npm install
npm run dev
npm test        # funções de formatação
npm run build
```

Na Vercel: projeto com Root Directory `legalize-site`, variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`.
