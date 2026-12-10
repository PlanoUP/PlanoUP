# Relatório semanal de tanques — ferramentas de atualização

Esta pasta guarda o que gera a apresentação **BRAVA TANK EXPERIENCE**. A apresentação é o mesmo arquivo que o Shutdown Control serve em `/brava/relatorio-semanal`, a partir de `public/brava-report/index.html`, e é dela que sai o PDF semanal.

## Atualização da semana (resumo)

1. **Avanço dos MPPs.** Use a planilha de acompanhamento semanal (a última está em `sem2/`). Dela saem as macros de avanço, uma por tanque; as macros de referência ficam em `macros/`. Aplique as macros no MS Project e salve os MPPs com a **data de status** da semana.
2. **Recriar a apresentação.** Ponha os 7 MPPs numa pasta, com estes nomes:
   `TQ-1222_36.mpp TQ-1222_25.mpp TQ-1222_33.mpp TQ-1222_35.mpp TQ-41004.mpp TQ-6313004.mpp MASTER.mpp`
   ```bash
   ./tools/brava-report/build_semana.sh /caminho/da/pasta
   ```
   O script faz quatro coisas:
   - extrai os MPPs (MPXJ) para `full2/`;
   - gera os dados em `app/new/`, inclusive a curva S;
   - monta `app/out/index.html`;
   - copia o resultado para `public/brava-report/index.html`.
3. **Fotos novas.** Há dois caminhos. No primeiro, alguém preenche a galeria no painel e usa "⤓ Exportar fotos". O pacote `.json` exportado é embutido com o comando abaixo, que roda a partir da raiz do repositório:
   ```bash
   ./tools/brava-report/setup.sh               # só em ambiente novo
   python3 tools/brava-report/app/embed_fotos.py pacote.json
   ./tools/brava-report/build_semana.sh        # sem argumento: só remonta
   ```
   No segundo, as imagens soltas chegam com o tanque, a atividade e o descritivo de cada uma. Nesse caso, monte um pacote no mesmo formato (`{fotos:[{tag,caption,act,date,ts,data}]}`) e rode os mesmos comandos.
4. **Publicar.** Faça commit e push na branch do painel. O Vercel gera o deploy; depois disso, aponte `brava-tanques.vercel.app` para o deploy novo, se ele não mudar sozinho.

## O que vem de onde

| Item do relatório | Fonte |
|---|---|
| Realizado por tanque | MPP: % trabalho concluído |
| Previsto | Boletins 01 – Curva S (LB0), em `rev4/bol.json`, na semana do status. Só mude se sair revisão de boletim ou de LB. |
| Datas agendadas × LB, status, etapas | MPP: datas agendadas e linha de base |
| Em andamento / próximas 2 semanas | MPP: atividades folha ativas |
| Observações | Texto automático, editável no painel (fica salvo só no navegador de quem editou) |
| Fotos | `app/new/FOTOS_EMB.json` (embutidas) e a galeria do navegador |

## Ambiente novo

`build_semana.sh` chama `setup.sh` sozinho na primeira vez. O `setup.sh` cria links em `/home/claude/<pasta>`, ou em `$BRAVA_BASE`, e instala MPXJ, JPype1, openpyxl e as dependências npm.

## Estrutura do código da apresentação

`app/orig.html` é o bundle original. `app/inject.mjs` troca os dados e aplica os patches. O módulo do report é montado nesta ordem:

`bte_head.js` + `bte_sheet_v2.js` + `bte_mid.js` + `bte_fotos.js` + `bte_pdf.js` + `bte_tail_v2.js`

O módulo expõe `window.BTE` (`meta()`, `fullReport()` etc.), que a página do painel usa.
