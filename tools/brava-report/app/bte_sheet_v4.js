/* ---------- observações editáveis (salvas no navegador, por data de status) ---------- */
const OBK="bte-obs-v3-"+String(vt.statusDate).slice(0,10);
const sitOf=(f,bf)=>{const v=dd(f,bf);if(v==null)return{k:"na",v,l:"SEM LB",c:C.g500,bg:C.g100};if(v>0)return{k:"late",v,l:`ATRASADO +${v} d`,c:C.crit,bg:"#FDECEA"};if(v<0)return{k:"ahead",v,l:`ADIANTADO ${-v} d`,c:C.ok,bg:"#E3F3EA"};return{k:"ok",v,l:"NO PRAZO",c:C.navy,bg:"#ECEAF6"}};
const hpTxt=t=>t.holdPoint&&T(t.holdPoint.date)>=T(vt.statusDate)?`Hold Point ${ds(t.holdPoint.date)}${t.holdPoint.critical?" (crítico)":""}`:"";
function avVerdict(p){if(!p||p.realizado==null||p.previsto==null)return null;const d=p.realizado-p.previsto;return d<=-3?{k:"below",l:"abaixo do previsto",c:C.crit}:d>=3?{k:"above",l:"acima do previsto",c:C.ok}:{k:"inline",l:"em linha com o previsto",c:C.g600}}
const CONTRATADA="Norteng";
function nextMk(t){const hp=hpTxt(t);return hp?`Próximo marco: ${hp}.`:`Próximo marco: entrega em ${ds(t.delivery&&t.delivery.date||t.finish)}.`}
function autoObs(t){const s=sitOf(t.finish,t.baselineFinish),v=avVerdict(t.progress),d=s.v==null?null:Math.abs(s.v);
 if(s.k==="late")return `Término ${d} d após a LB. Plano de ação com a ${CONTRATADA}: concentrar o efetivo neste tanque para recuperar o prazo. ${nextMk(t)}`;
 const pz=s.k==="ahead"?`${d} d adiantado`:"no prazo";
 if(v&&v.k==="below")return `Percentual abaixo do previsto, mas ${pz}: críticas antecipadas, atividades de menor impacto em aberto. ${nextMk(t)}`;
 if(v&&v.k==="above")return `Avanço acima do previsto e ${pz} em relação à LB. ${nextMk(t)}`;
 return `Avanço em linha com o previsto e ${pz} em relação à LB. ${nextMk(t)}`}
function autoGeneral(){const S=kt.map(t=>({t,s:sitOf(t.finish,t.baselineFinish)})),late=S.filter(x=>x.s.k==="late"),okn=S.length-late.length,TT=totals();
 let txt=`A carteira está com ${pc(TT.real)} realizado para ${pc(TT.prev)} previsto, mas ${okn} dos ${kt.length} tanques estão no prazo ou adiantados em relação à linha de base. `+
  `A diferença nos percentuais não representa atraso: a execução foi priorizada pelas atividades críticas, que definem o prazo e foram antecipadas, enquanto atividades de menor impacto no cronograma ficaram em aberto e ainda não foram realizadas conforme o previsto. Por isso o percentual medido fica abaixo do previsto, sem afetar a data de término.`;
 if(late.length)txt+=` Para ${late.length>1?"os tanques":"o tanque"} com término após a linha de base (${late.map(x=>`${x.t.tag}, +${x.s.v} d`).join("; ")}), será definido em conjunto com a ${CONTRATADA} um plano de ação, concentrando o efetivo ${late.length>1?"nesses tanques":"nesse tanque"} para recuperar o prazo.`;
 return txt}
function obsDefault(){const d={general:autoGeneral(),tanks:{}};for(const t of kt)d.tanks[t.tag]=autoObs(t);return d}
function obsLoad(){const d=obsDefault();let s=null;try{s=JSON.parse(localStorage.getItem(OBK)||"null")}catch(e){}
 if(s&&typeof s==="object"){if(typeof s.general==="string")d.general=s.general;for(const k in(s.tanks||{}))if(k in d.tanks&&typeof s.tanks[k]==="string")d.tanks[k]=s.tanks[k]}return d}
let OBS=null;const getObs=()=>OBS||(OBS=obsLoad());
function obsSet(n){OBS=n;try{localStorage.setItem(OBK,JSON.stringify(n))}catch(e){}}
function obsReset(){OBS=obsDefault();try{localStorage.removeItem(OBK)}catch(e){}return OBS}
const wrap=(s,maxw,fs,maxl)=>{const n=Math.max(6,Math.floor(maxw/(fs*0.53)));const L=[];
 for(const para of String(s||"").split(/\n/)){const words=para.replace(/\s+/g," ").trim().split(" ").filter(Boolean);let cur="";
  for(const w of words){const nx=cur?cur+" "+w:w;if(nx.length<=n)cur=nx;else{if(cur)L.push(cur);cur=w.length>n?w.slice(0,n-1)+"…":w}}if(cur)L.push(cur)}
 if(L.length>maxl){L.length=maxl;L[maxl-1]=L[maxl-1].replace(/\s*\S{0,3}$/,"")+" …"}return L};

/* ---------- folha A3 ---------- */
function sheet(opt={}){
 const W=1680,H=1188,M=48,st=vt.statusDate,wk=isoWeek(st),G=groups(),TT=totals(),OB=opt.obs||getObs();
 const gen=opt.generated||new Date();
 const o=[];const tx=(x,y,s,a={})=>o.push(`<text x="${x}" y="${y}" font-family="${a.mono?MONO:SANS}" font-size="${a.fs||14}" font-weight="${a.fw||600}" fill="${a.fill||C.ink}"${a.anchor?` text-anchor="${a.anchor}"`:""}${a.ls?` letter-spacing="${a.ls}"`:""}${a.op?` opacity="${a.op}"`:""}>${esc(s)}</text>`);
 const rc=(x,y,w,h,f,a={})=>o.push(`<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${h}" rx="${a.rx??0}" fill="${f}"${a.stroke?` stroke="${a.stroke}" stroke-width="${a.sw||1}"`:""}${a.op?` opacity="${a.op}"`:""}/>`);
 const ln=(x1,y1,x2,y2,s,a={})=>o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${s}" stroke-width="${a.sw||1}"/>`);
 const rich=(x,y,s,fs,fill)=>{const m=/^([^:]{2,22}):\s(.*)$/.exec(s);if(m)o.push(`<text x="${x}" y="${y}" font-family="${SANS}" font-size="${fs}" fill="${fill||C.ink}"><tspan font-weight="800" fill="${C.navy}">${esc(m[1])}:</tspan><tspan font-weight="600"> ${esc(m[2])}</tspan></text>`);else tx(x,y,s,{fs,fw:600,fill:fill||C.ink})};
 const dtx=v=>v==null?"":v===0?"0 d":`${v>0?"+":"−"}${Math.abs(v)} d`;
 o.push(`<rect width="${W}" height="${H}" fill="#fff"/>`);
 // ---------- cabeçalho ----------
 const nLate=kt.filter(t=>sitOf(t.finish,t.baselineFinish).k==="late").length;
 rc(M,52,40,4,C.lime);tx(M+54,60,`RELATÓRIO SEMANAL DE AVANÇO · TANQUES ATI E TAG · SEMANA ${wk.w}/${wk.y}`,{fs:14.5,fw:800,fill:C.navy,ls:2.6});
 tx(M,108,`Carteira com ${pc(TT.real)} realizado × ${pc(TT.prev)} previsto — ${nLate} de ${kt.length} tanques com término após a linha de base`,{fs:32,fw:800,fill:C.navy,ls:-0.5});
 tx(M,140,`Data de status ${d10(st)} · linha de base salva em ${d10(vt.baselineDate)}`,{fs:16,fw:600,fill:C.g500});
 o.push(`<image href="${Mt.logo}" x="${W-M-170}" y="40" width="170" height="50" preserveAspectRatio="xMaxYMid meet"/>`);
 // ---------- faixa de prazo × linha de base ----------
 {const ky=164,kh=52;rc(M,ky,W-2*M,kh,C.navy,{rx:12});tx(M+20,ky+32,"PRAZO × LINHA DE BASE",{fs:14,fw:800,fill:C.lime,ls:1.6});
  const grp={late:[],ok:[],ahead:[]};kt.forEach(t=>{const s=sitOf(t.finish,t.baselineFinish);if(s.k in grp)grp[s.k].push(t)});
  let x=M+260;const item=(n,lab,col,list)=>{tx(x,ky+35,String(n),{fs:26,fw:800,fill:col});const w0=n>9?34:20;tx(x+w0,ky+33,lab,{fs:15,fw:800,fill:"#fff"});
   const det=list.map(t=>`${t.tag} (${dtx(dd(t.finish,t.baselineFinish))})`).join(" · ");const lw=lab.length*8.6+w0+12;if(det){tx(x+lw,ky+33,det,{fs:13.5,fw:600,fill:"#D9D5F0"})}x+=lw+(det?det.length*7.1:0)+40};
  item(grp.late.length,grp.late.length===1?"atrasado":"atrasados","#FF6B5E",grp.late);item(grp.ok.length,"no prazo","#fff",grp.ok);item(grp.ahead.length,grp.ahead.length===1?"adiantado":"adiantados",C.lime,[]);}
 // ---------- tabela ----------
 const ty=236,hh=52,gh=58;
 const cols={tag:{x:M,w:214},av:{x:M+214,w:268},ia:{x:M+482,w:122},ta:{x:M+604,w:122},il:{x:M+726,w:122},tlb:{x:M+848,w:122},sit:{x:M+970,w:176},obs:{x:M+1146,w:W-2*M-1146}};
 const bw1=(W-2*M)*0.7,genItems=(OB.general||"").split(/\n/).map(x=>x.trim()).filter(Boolean),genOne=genItems.length===1,genL=genItems.reduce((a,it)=>a+wrap(it,bw1-(genOne?52:70),15,6).length,0),obH=Math.min(214,62+Math.max(2,genL)*22);
 const rh=Math.floor((H-58-obH-20-ty-hh-G.length*gh)/kt.length),bodyH=G.length*gh+kt.length*rh;
 rc(M,ty,W-2*M,hh,C.navy,{rx:10});
 const hd=(c,a,b,al)=>{const k=cols[c],x=al==="l"?k.x+16:k.x+k.w/2;tx(x,ty+22,a,{fs:14.5,fw:800,fill:"#fff",anchor:al==="l"?void 0:"middle"});if(b)tx(x,ty+40,b,{fs:12.5,fw:600,fill:"#D9D5F0",anchor:al==="l"?void 0:"middle"})};
 hd("tag","Tanque","área · críticas","l");hd("av","Avanço físico",`real × previsto (sem. ${wk.w})`,"l");hd("ia","Início","agendado");hd("ta","Término","agendado");hd("il","Início","linha de base");hd("tlb","Término","linha de base");hd("sit","Status","término × LB");hd("obs","Observações",null,"l");
 let y=ty+hh;const rowsY=[];
 const dateCell=(ca,cl,cy,ag,lb)=>{const a=cols[ca],l=cols[cl];tx(a.x+a.w/2,cy+6,d10(ag),{fs:17,fw:800,fill:C.navy,anchor:"middle"});tx(l.x+l.w/2,cy+6,d10(lb),{fs:17,fw:700,fill:C.g600,anchor:"middle"})};
 const avCell=(cy,pv,rv)=>{const k=cols.av,x=k.x+16,bw=k.w-36;tx(x,cy-3,pc(rv),{fs:27,fw:800,fill:C.navy});tx(x+[...String(pc(rv))].reduce((a,ch)=>a+(ch==="%"?24:16.5),0)+12,cy-3,`prev. ${pc(pv)}`,{fs:14.5,fw:700,fill:C.g500});
  rc(x,cy+10,bw,10,C.g200,{rx:5});rc(x,cy+10,bw*Math.min(1,(rv||0)/100),10,C.navy,{rx:5});if(pv!=null){const px=x+bw*Math.min(1,pv/100);rc(px-1.5,cy+4,3,22,C.g600,{rx:1.5})}};
 G.forEach(g=>{
  // ---- visão geral do grupo (faixa-resumo, sem colunas) ----
  const cy=y+gh/2,isA=g.unit==="ATI",S=g.tanks.map(t=>sitOf(t.finish,t.baselineFinish)),cnt=k=>S.filter(s=>s.k===k).length,vd=avVerdict({realizado:g.real,previsto:g.prev});
  rc(M,y,W-2*M,gh,"#EFEDF8");rc(M,y,7,gh,isA?C.navy:C.lime);
  {const bw=60;rc(M+22,cy-15,bw,30,isA?C.navy:C.lime,{rx:8});tx(M+22+bw/2,cy+6,g.unit,{fs:16,fw:800,fill:isA?"#fff":C.navy,anchor:"middle"});tx(M+22+bw+12,cy+6,`${g.tanks.length} tanques`,{fs:17,fw:800,fill:C.navy})}
  let x=cols.av.x+16;
  const kv=(lab,val,col)=>{tx(x,cy+6,lab,{fs:13,fw:800,fill:C.g500,ls:1.2});const lw=lab.length*9.4+10;tx(x+lw,cy+8,val,{fs:24,fw:800,fill:col});x+=lw+String(val).length*15+30};
  kv("REALIZADO",pc(g.real),C.navy);kv("PREVISTO",pc(g.prev),C.g500);
  if(vd){const w=vd.l.length*7.6+36;rc(x,cy-14,w,28,vd.k==="below"?"#FDECEA":vd.k==="above"?"#E3F3EA":C.g100,{rx:14});tx(x+w/2,cy+5,(vd.k==="below"?"▼ ":vd.k==="above"?"▲ ":"● ")+vd.l,{fs:13.5,fw:800,fill:vd.c,anchor:"middle"});x+=w+28}
  ln(x,cy-16,x,cy+16,C.g300,{sw:1.4});x+=24;
  tx(x,cy+6,"PRAZO",{fs:13,fw:800,fill:C.g500,ls:1.2});x+=66;
  [["late","atrasado","atrasados",C.crit],["ok","no prazo","no prazo",C.navy],["ahead","adiantado","adiantados",C.ok]].forEach(([k,s1,sn,col])=>{const n=cnt(k);if(!n)return;tx(x,cy+8,String(n),{fs:22,fw:800,fill:col});tx(x+18,cy+6,n===1?s1:sn,{fs:15,fw:700,fill:col});x+=18+(n===1?s1:sn).length*8.4+22});
  y+=gh;
  g.tanks.forEach((t,i)=>{
   const cy=y+rh/2;rowsY.push([y,y+rh]);if(i%2===1)rc(M,y,W-2*M,rh,"#FCFBF8");
   rc(cols.il.x,y,cols.il.w+cols.tlb.w,rh,i%2===1?"#F1F0EC":"#F4F3F0");
   o.push(`<clipPath id="ph${esc(t.id)}"><rect x="${M+12}" y="${cy-23}" width="60" height="46" rx="8"/></clipPath><image href="${Mt.tank(t.tag)}" x="${M+12}" y="${cy-23}" width="60" height="46" preserveAspectRatio="xMidYMid slice" clip-path="url(#ph${esc(t.id)})"/>`);
   tx(M+82,cy-3,t.tag,{fs:t.tag.length>10?16:17.5,fw:700,fill:C.navy,mono:!0});
   {const bw=t.unit==="ATI"?34:36;rc(M+84,cy+8,bw,18,t.unit==="ATI"?C.navy:C.lime,{rx:5});tx(M+84+bw/2,cy+21,t.unit,{fs:11.5,fw:800,fill:t.unit==="ATI"?"#fff":C.navy,anchor:"middle"});
    tx(M+84+bw+8,cy+21,t.criticalCount?`${t.criticalCount} críticas`:"sem críticas",{fs:12,fw:700,fill:t.criticalCount?C.crit:C.g400})}
   const p=t.progress||{};avCell(cy,p.previsto,p.realizado);
   dateCell("ia","il",cy,t.start,t.baselineStart);dateCell("ta","tlb",cy,t.finish,t.baselineFinish);
   {const s=sitOf(t.finish,t.baselineFinish),k=cols.sit,w=k.w-22,cx=k.x+k.w/2;rc(cx-w/2,cy-17,w,34,s.bg,{rx:17});tx(cx,cy+6,s.l,{fs:14.5,fw:800,fill:s.c,anchor:"middle",ls:0.3})}
   // observações em tópicos
   {const k=cols.obs,fs=14,lh=18,maxL=Math.max(2,Math.floor((rh-14)/lh)),items=String(OB.tanks[t.tag]||"").split(/\n/).map(x=>x.trim()).filter(Boolean),L=[];
    for(const it of items){wrap(it,k.w-(items.length===1?32:46),fs,maxL).forEach((s_,j)=>L.push({s:s_,b:j===0}));if(L.length>=maxL)break}
    if(L.length>maxL){L.length=maxL;L[maxL-1].s=L[maxL-1].s.replace(/\s*\S{0,3}$/,"")+" …"}
    const one=items.length===1,ox=one?k.x+16:k.x+30,y0=cy-(L.length-1)*lh/2+5;L.forEach((l,j)=>{if(l.b&&!one)o.push(`<circle cx="${k.x+20}" cy="${y0+j*lh-5}" r="3" fill="${C.navy}"/>`);l.b?rich(ox,y0+j*lh,l.s,fs):tx(ox,y0+j*lh,l.s,{fs,fw:600,fill:C.ink})});
    if(!L.length)tx(k.x+16,cy+5,"—",{fs:14,fw:600,fill:C.g300})}
   y+=rh})});
 o.push(`<rect x="${M}" y="${ty}" width="${W-2*M}" height="${hh+bodyH}" rx="10" fill="none" stroke="${C.g300}"/>`);
 // grade: linhas entre tanques e colunas (as faixas de grupo ficam sem colunas)
 {let yy=ty+hh;G.forEach(g=>{ln(M,yy,W-M,yy,C.g300,{sw:1.2});yy+=gh;ln(M,yy,W-M,yy,C.g300,{sw:1.2});g.tanks.forEach(()=>{yy+=rh;ln(M,yy,W-M,yy,C.g300,{sw:1})})});
  for(const [a,b] of rowsY)["av","ia","ta","il","tlb","sit","obs"].forEach(k=>ln(cols[k].x,a,cols[k].x,b,C.g300,{sw:k==="il"?1.8:1}));
  ["av","ia","ta","il","tlb","sit","obs"].forEach(k=>ln(cols[k].x,ty+8,cols[k].x,ty+hh-8,"rgba(255,255,255,.28)",{sw:1}))}
 // ---------- observações gerais + como ler ----------
 const by=ty+hh+bodyH+20,bh=obH;
 rc(M,by,bw1,bh,C.g50,{rx:12,stroke:C.g200});rc(M,by,6,bh,C.lime);tx(M+24,by+30,"OBSERVAÇÕES GERAIS · COMENTÁRIO DA EQUIPE DE PLANEJAMENTO",{fs:13.5,fw:800,fill:C.navy,ls:1.6});
 {const items=genItems,fs=15,lh=22,maxL=Math.floor((bh-46)/lh),gx=genOne?M+24:M+42;let j=0;
  for(const it of items){for(const [q,s_] of wrap(it,bw1-(genOne?52:70),fs,6).entries()){if(j>=maxL)break;const yy=by+58+j*lh;if(q===0&&!genOne)o.push(`<circle cx="${M+30}" cy="${yy-5}" r="3.5" fill="${C.navy}"/>`);(q===0&&!genOne)?rich(gx,yy,s_,fs):tx(gx,yy,s_,{fs,fw:600,fill:C.ink});j++}}
  if(!items.length)tx(M+24,by+58,"—",{fs:14,fw:600,fill:C.g300})}
 const x2=M+bw1+16,bw2=W-M-x2;rc(x2,by,bw2,bh,"#fff",{rx:12,stroke:C.g200});tx(x2+20,by+30,"COMO LER",{fs:13,fw:800,fill:C.g500,ls:1.6});
 ["Previsto: Boletim 01 – Curva S de cada tanque na semana do status.","Realizado: % do trabalho concluído no MS Project.","Barra = realizado · traço = previsto.","Status: término agendado − término da LB (dias corridos).","Totais ponderados pelo trabalho (h) de cada tanque."].slice(0,Math.floor((bh-40)/20)).forEach((s,j)=>tx(x2+20,by+56+j*20,"• "+s,{fs:12.5,fw:600,fill:C.g600}));
 // ---------- rodapé ----------
 ln(M,H-40,W-M,H-40,C.g200);
 tx(M,H-17,"BRAVA ENERGIA · Planejamento de Paradas e Tanques · Polo Guamaré",{fs:12.5,fw:700,fill:C.g500});
 tx(W-M,H-17,`Gerado em ${d10(gen)} ${p2(gen.getHours())}:${p2(gen.getMinutes())} · BRAVA Tank Experience`,{fs:12.5,fw:600,fill:C.g400,anchor:"end"});
 const style=opt.fontCss?`<style>${opt.fontCss}</style>`:"";
 return{svg:`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${opt.w||W}" height="${opt.h||H}" viewBox="0 0 ${W} ${H}">${style}${o.join("")}</svg>`,W,H,week:wk};
}
function notes(){return[]}
