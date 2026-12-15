// Injeta os dados novos e as alterações de código no bundle da BRAVA TANK EXPERIENCE.
import fs from 'fs';
const ORIG = 'orig.html', OUT = process.argv[2] || 'out/index.html';
const html = fs.readFileSync(ORIG, 'utf8');
const TAG = '<script type="module" crossorigin>';
const a = html.indexOf(TAG) + TAG.length, b = html.indexOf('</script>', a);
let js = html.slice(a, b);
const inv = JSON.parse(fs.readFileSync('inventory.json', 'utf8'));
const N = n => JSON.parse(fs.readFileSync(`new/${n}.json`, 'utf8'));
const wR = N('wR');
const UR = JSON.parse(fs.readFileSync('data_UR.json', 'utf8'));
Object.assign(UR, {
  overview: 'Seis equipamentos no cronograma integrado: quatro na ATI, dois na TAG. Datas dos cronogramas de acompanhamento (REV0), status ' + wR.statusDate.slice(8, 10) + '/' + wR.statusDate.slice(5, 7) + '.',
  consolidated: 'Linha do tempo compartilhada com linha de base (barra cinza) e avanço previsto × realizado por tanque. Clicar em um tanque abre o macrocronograma. Botões no topo exportam a folha em PNG ou PDF.',
  sheet: 'Ficha executiva: datas, linha de base e avanço físico (previsto × realizado) extraídos do MPP.',
  report: 'Report semanal: avanço realizado × previsto, início e término agendados × linha de base, situação de prazo e observações editáveis. Exportar em PNG ou PDF A3.',
  scurve: 'Curva S da carteira: previsto acumulado dos Boletins 01 (LB0) ponderado pelo Hh de cada tanque, com o realizado na data de status.',
});
const data = { NR: N('NR'), OR: N('OR'), IR: N('IR'), CR: N('CR'), xR: N('xR'), UR };
// 1) literais de dados (de trás para frente para preservar posições)
for (const o of [...inv].filter(o => o.name in data).sort((x, y) => y.start - x.start)) {
  js = js.slice(0, o.start) + JSON.stringify(data[o.name]) + js.slice(o.end);
}
// 2) metadados
const rep = (from, to, label) => {
  const n = js.split(from).length - 1;
  if (n !== 1) throw new Error(`patch '${label}': ${n} ocorrências`);
  js = js.replace(from, () => to);
};
rep('AR="pessimista oficial 01/12/2026",RR="2026-11-05T16:30",bR="2026-11-05T12:13",ER="2025-10-30T07:00",kR="2027-08-20T15:00",FR=["TQ-41004"]',
  `AR=${JSON.stringify('acompanhamento REV0')},RR=${JSON.stringify(wR.statusDate)},bR=${JSON.stringify(wR.baselineDate)},ER=${JSON.stringify(wR.start)},kR=${JSON.stringify(wR.finish)},FR=${JSON.stringify(wR.globalFinishDrivenBy)}`, 'meta');
// 3) módulo do relatório (antes do slide consolidado)
const FEMB = fs.existsSync('new/FOTOS_EMB.json') ? fs.readFileSync('new/FOTOS_EMB.json', 'utf8') : '[]';
const bte = fs.readFileSync('bte_report.js', 'utf8').replace('/*__SCURVE__*/null', fs.readFileSync('new/SC.json', 'utf8')).replace('/*__FOTOS_EMB__*/[]', () => FEMB);
rep('function fb(){', bte + '\nfunction fb(){', 'bte');
// 4) slide consolidado
rep('s=400,r=1728-s,o=V.useMemo(()=>oo(vt.start,vt.finish,r-70,15),[]),u=106', 's=440,r=1728-s,o=V.useMemo(()=>oo(vt.start,vt.finish,r-70,15),[]),u=106', 'cons-width');
rep('h.jsx(Ln,{eyebrow:"Capítulo 02 · Cronograma Consolidado",title:"ATI e TAG em uma linha do tempo compartilhada"})',
  'h.jsx(Ln,{eyebrow:"Capítulo 02 · Cronograma Consolidado",title:"ATI e TAG em uma linha do tempo compartilhada"}),h.jsx("div",{style:{position:"absolute",top:50,right:260,zIndex:5},children:h.jsx(BTE.Buttons,{})})', 'cons-head');
rep('h.jsxs("div",{style:{fontSize:15.5,color:"var(--g500)",fontWeight:600},children:[Oe(d.start)," → ",Oe(d.finish)," · ",d.duration]}),d.criticalCount>0&&h.jsxs("div",{style:{fontSize:14.5,color:"var(--crit)",fontWeight:800},children:["● ",d.criticalCount," atividades críticas"]})',
  'h.jsxs("div",{style:{fontSize:14.5,color:"var(--g600)",fontWeight:700,lineHeight:1.3},children:[BTE.d10(d.start)," → ",BTE.d10(d.finish)," · ",d.duration]}),h.jsxs("div",{style:{fontSize:13.5,color:"var(--g500)",fontWeight:600,lineHeight:1.3},children:["LB ",BTE.d10(d.baselineStart)," → ",BTE.d10(d.baselineFinish)]}),h.jsx(BTE.Chip,{t:d})', 'cons-left');
rep('d.phases.map((T,y)=>h.jsx(de.div,{layoutId:y===1?"tankbar-"+d.tag:void 0',
  'd.baselineStart&&h.jsx(de.div,{title:"Linha de base "+Oe(d.baselineStart)+" → "+Oe(d.baselineFinish),initial:{scaleX:0},animate:{scaleX:1},transition:{duration:.9,delay:.25+m*.07},style:{position:"absolute",left:o.x(d.baselineStart),width:Math.max(4,o.x(d.baselineFinish)-o.x(d.baselineStart)),top:u/2-30,height:7,transformOrigin:"left",borderRadius:4,background:"var(--g400)",opacity:.85,zIndex:1}}),d.phases.map((T,y)=>h.jsx(de.div,{layoutId:y===1?"tankbar-"+d.tag:void 0', 'cons-lb');
rep('h.jsx(ba,{size:16}),"Entrega"]})]}),h.jsx(jc,{extra:h.jsxs("span",{children:["Interfaces entre equipamentos: "',
  'h.jsx(ba,{size:16}),"Entrega"]})]}),h.jsxs("div",{style:{position:"absolute",right:96,top:256,display:"flex",gap:22,fontSize:15,color:"var(--g600)",fontWeight:600,alignItems:"center"},children:[h.jsxs("span",{style:{display:"flex",gap:8,alignItems:"center"},children:[h.jsx("i",{style:{width:26,height:7,background:"var(--g400)",borderRadius:4}}),"Linha de base (LB)"]}),h.jsx("span",{children:"Prev. = % previsto da semana · Real. = % realizado (trabalho concluído)"})]}),h.jsx(jc,{extra:h.jsxs("span",{children:["Interfaces entre equipamentos: "', 'cons-legend');
// 5) rodapé e textos
rep('"Datas programadas — não representam avanço realizado"', '"Avanço: previsto × realizado no status"', 'footer');
rep('datas programadas no cenário pessimista oficial, não garantias de conclusão.', 'datas programadas nos cronogramas de acompanhamento (REV0), não garantias de conclusão.', 'deliveries');
// 6) ficha executiva
rep('[["Avanço físico","Previsto × realizado"],["Avanço financeiro","Orçado × realizado × saldo"]].map(([f,T])=>h.jsxs("div",{className:"panel"',
  '[["Avanço físico","Previsto × realizado"],["Avanço financeiro","Orçado × realizado × saldo"]].map(([f,T],I)=>I===0?h.jsx(BTE.SheetPanel,{t:e},f):h.jsxs("div",{className:"panel"', 'sheet-panel');
rep('h.jsxs("span",{children:[Oe(e.delivery.date),e.ajuste&&',
  'h.jsxs("span",{children:[Oe(e.delivery.date),h.jsxs("span",{style:{display:"block",fontSize:15,fontWeight:600,color:"var(--g500)"},children:["Linha de base: ",Oe(e.baselineStart)," → ",Oe(e.baselineFinish)]}),e.ajuste&&', 'sheet-lb');
rep('percentuais em branco até validação', 'avanço físico do MPP na data de status', 'sheet-note');
rep('" · UID ",e.uid]', '" · UID ",e.uid%1e4]', 'uid');
rep('children:s}),h.jsx("div",{style:{marginTop:10},children:h.jsx(On,{})})]},s))})]}),h.jsx(jc,{})]})}function db(){',
  'children:s}),h.jsx("div",{style:{marginTop:10},children:s==="Avanço físico"?(()=>{const X=BTE.totals();return h.jsxs("div",{style:{fontSize:15,fontWeight:700,color:"var(--g600)",lineHeight:1.35},children:[h.jsxs("span",{style:{fontSize:26,fontWeight:800,color:"var(--navy)"},children:[Math.round(X.real),"%"]})," real. · ",Math.round(X.prev),"% prev."]})})():h.jsx(On,{})})]},s))})]}),h.jsx(jc,{})]})}function db(){', 'overview-avanco');
// 6a) rótulo da data de status dentro da área do gráfico (não colide com o rodapé)
rep('h.jsxs("span",{style:{position:"absolute",bottom:-30,left:-60,width:120,textAlign:"center",fontSize:13,fontWeight:700,color:"var(--g500)"},children:["status ",Oe(Qp)]})',
  'h.jsxs("span",{style:{position:"absolute",bottom:4,left:6,whiteSpace:"nowrap",fontSize:13,fontWeight:800,color:"var(--crit)",background:"rgba(255,255,255,.92)",borderRadius:4,padding:"1px 6px"},children:["status ",Oe(Qp)]})', 'status-label');
rep('{t:"Curva S",key:"scurve",s:"Estrutura preparada para alimentação"}', '{t:"Curva S",key:"scurve",s:"Previsto (boletins) × realizado da carteira"}', 'menu-scurve');
// 6b) ficha: fase atual e status
rep('children:"FASE ATUAL"}),h.jsx("div",{style:{marginTop:8},children:h.jsx(On,{})})', 'children:"FASE ATUAL"}),h.jsx("div",{style:{marginTop:8},children:h.jsx(BTE.Phase,{t:e})})', 'fase');
rep('children:"STATUS"}),h.jsx("div",{style:{marginTop:8},children:h.jsx(On,{})})', 'children:"STATUS"}),h.jsx("div",{style:{marginTop:8},children:h.jsx(BTE.SheetStatus,{t:e})})', 'status');
// 6b2) registro fotográfico no lugar da faixa de 4 fotos
rep('h.jsx("div",{className:"panel",style:{padding:10,display:"flex",gap:8},children:[Mt.tank(t),...Mt.process].map((f,T)=>h.jsx("button",{onClick:()=>r(f),style:{flex:1,border:0,padding:0,borderRadius:12,overflow:"hidden",height:92},children:h.jsx("img",{src:f,alt:"",style:{width:"100%",height:"100%",objectFit:"cover"}})},T))})', 'h.jsx(BTE.PhotoCard,{tag:t})', 'fotos');
rep('style:{position:"absolute",left:840,right:96,top:700,display:"grid",gridTemplateColumns:"1fr 1fr 1.25fr",gap:18}', 'style:{position:"absolute",left:840,right:96,top:700,display:"grid",gridTemplateColumns:"0.95fr 0.95fr 1.6fr",gap:18,alignItems:"stretch"}', 'fotos-grid');
// 6c) curva S
rep('case"scurve":e=h.jsx(yI,{});', 'case"scurve":e=h.jsx(BTE.SCurve,{});', 'scurve');
// 7) novo slide
rep('function II(){const t=[],e=n=>t.push({...n,note:n.note??aS[n.kind]});e({key:"opening"', 'function II(){const t=[],e=n=>t.push({...n,chapterNo:n.bol?0:n.chapterNo,note:n.note??aS[n.kind]});{const B="Boletim Semanal";e({key:"bol-cover",kind:"bolpage",page:"cover",bol:1,chapter:B,title:"Boletim Semanal · Capa"});e({key:"reportview",kind:"reportview",bol:1,chapter:B,title:"Report Semanal"});e({key:"bol-curve",kind:"bolpage",page:"curve",bol:1,chapter:B,title:"Curva S da carteira"});for(const x of kt){e({key:"bol-div-"+x.tag,kind:"bolpage",page:"div",tag:x.tag,bol:1,chapter:B,title:x.tag+" · Capa"});e({key:"bol-"+x.tag,kind:"bolpage",page:"tank",tag:x.tag,bol:1,chapter:B,title:x.tag+" · Boletim"})}e({key:"report",kind:"report",bol:1,chapter:B,title:"Observações do planejamento"})}e({key:"opening"', 'reg');
rep('case"closing":e=h.jsx(EI,{});break;', 'case"bolpage":e=h.jsx(BTE.BolPage,{page:t.page,tag:t.tag});break;case"reportview":e=h.jsx(BTE.ReportSlide,{});break;case"report":e=h.jsx(BTE.Slide,{});break;case"closing":e=h.jsx(EI,{});break;', 'switch');
rep('{t:"Cronograma Consolidado",key:"consolidated",s:"Todos os tanques em uma linha do tempo"},',
  '{t:"Cronograma Consolidado",key:"consolidated",s:"Todos os tanques em uma linha do tempo"},{t:"Boletim Semanal",key:"bol-cover",s:"Capa · report · curva S · tanques"},{t:"Report Semanal",key:"reportview",s:"Folha do report · exportar PDF"},{t:"Observações do planejamento",key:"report",s:"Textos editáveis do boletim"},', 'menu');
if (js.includes('</script')) throw new Error('</script dentro do JS');
fs.mkdirSync(OUT.split('/').slice(0, -1).join('/') || '.', { recursive: true });
fs.writeFileSync(OUT, html.slice(0, a) + js + html.slice(b));
console.log('ok', OUT, (fs.statSync(OUT).size / 1e6).toFixed(2), 'MB');
