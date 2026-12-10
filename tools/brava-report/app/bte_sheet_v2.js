/* ---------- observações editáveis (salvas no navegador, por data de status) ---------- */
const OBK="bte-obs-v1-"+String(vt.statusDate).slice(0,10);
const sitOf=(f,bf)=>{const v=dd(f,bf);if(v==null)return{k:"na",v,l:"SEM LB",c:C.g500,bg:C.g100};if(v>0)return{k:"late",v,l:`ATRASADO +${v} d`,c:C.crit,bg:"#FDECEA"};if(v<0)return{k:"ahead",v,l:`ADIANTADO ${-v} d`,c:C.ok,bg:"#E3F3EA"};return{k:"ok",v,l:"NO PRAZO",c:C.navy,bg:"#ECEAF6"}};
function autoObs(t){const f=t.fields||{},a=[];
 if(f.faseAtual){const ph=f.faseAtual.split(" · "),n=ph.length-1+((f.faseAtual.match(/\(\+(\d+)\)/)||[0,0])[1]|0);a.push(`Em andamento: ${ph[0].replace(/ \(\+\d+\)$/,"")}${n>0?` (+${n})`:""}`)}
 if(t.holdPoint&&T(t.holdPoint.date)>=T(vt.statusDate))a.push(`Hold Point ${ds(t.holdPoint.date)}${t.holdPoint.critical?" (crítico)":""}`);
 const di=dd(t.start,t.baselineStart);if(di!=null&&Math.abs(di)>90)a.push(`LB do resumo inicia em ${ds(t.baselineStart)} (atividades fora da janela) — conferir`);
 return a.length?a.join(". ")+".":""}
function autoGeneral(){const late=kt.filter(t=>sitOf(t.finish,t.baselineFinish).k==="late");const a=[];
 a.push(late.length?`${late.length} de ${kt.length} tanques com término agendado após a linha de base: ${late.map(t=>`${t.tag} (+${dd(t.finish,t.baselineFinish)} d)`).join(", ")}.`:`Nenhum tanque com término agendado após a linha de base.`);
 const neg=kt.filter(t=>{const p=t.progress||{};return p.previsto!=null&&p.realizado!=null&&p.realizado-p.previsto<=-10}).map(t=>`${t.tag} (${pp(t.progress.realizado-t.progress.previsto)})`);
 if(neg.length)a.push(`Maiores desvios de avanço: ${neg.join(", ")}.`);
 const tx10=kt.filter(t=>{const p=t.progress||{};return p.texto10!=null&&p.previsto!=null&&Math.abs(p.texto10-p.previsto)>=1}).map(t=>`${t.tag} (${pc(t.progress.texto10)} × ${pc(t.progress.previsto)})`);
 if(tx10.length)a.push(`Campo “% Previsto” do MPP diferente do boletim: ${tx10.join(", ")}.`);
 return a.join(" ")}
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
 const rc=(x,y,w,h,f,a={})=>o.push(`<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${h}" rx="${a.rx??0}" fill="${f}"${a.stroke?` stroke="${a.stroke}" stroke-width="${a.sw||1}"`:""}${a.op?` opacity="${a.op}"`:""}${a.dash?` stroke-dasharray="${a.dash}"`:""}/>`);
 const ln=(x1,y1,x2,y2,s,a={})=>o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${s}" stroke-width="${a.sw||1}"${a.dash?` stroke-dasharray="${a.dash}"`:""}/>`);
 const dia=(cx,cy,r,f,s)=>o.push(`<rect x="${cx-r}" y="${cy-r}" width="${2*r}" height="${2*r}" transform="rotate(45 ${cx} ${cy})" fill="${f}"${s?` stroke="${s}" stroke-width="1.6"`:""}/>`);
 const pill=(cx,cy,s,w)=>{rc(cx-w/2,cy-15,w,30,s.bg,{rx:15});tx(cx,cy+5,s.l,{fs:13,fw:800,fill:s.c,anchor:"middle",ls:0.4})};
 const dcol=v=>v==null?C.g400:v>0?C.crit:v<0?C.ok:C.g500;
 const dtx=v=>v==null?"":v===0?"0 d":`${v>0?"+":"−"}${Math.abs(v)} d`;
 o.push(`<rect width="${W}" height="${H}" fill="#fff"/>`);
 // ---------- cabeçalho ----------
 const nLate=kt.filter(t=>sitOf(t.finish,t.baselineFinish).k==="late").length;
 rc(M,52,40,4,C.lime);tx(M+54,60,`RELATÓRIO SEMANAL DE AVANÇO · TANQUES ATI E TAG · SEMANA ${wk.w}/${wk.y}`,{fs:14.5,fw:800,fill:C.navy,ls:2.6});
 tx(M,108,`Carteira com ${pc(TT.real)} realizado × ${pc(TT.prev)} previsto — ${nLate} de ${kt.length} tanques com término após a linha de base`,{fs:32,fw:800,fill:C.navy,ls:-0.5});
 tx(M,140,`Data de status ${d10(st)} · linha de base salva em ${d10(vt.baselineDate)} · previsto: Boletim 01 – Curva S de cada tanque · realizado: % trabalho concluído do MS Project`,{fs:15.5,fw:600,fill:C.g500});
 o.push(`<image href="${Mt.logo}" x="${W-M-170}" y="40" width="170" height="50" preserveAspectRatio="xMaxYMid meet"/>`);
 // ---------- faixa de prazo × linha de base ----------
 {const ky=164,kh=52;rc(M,ky,W-2*M,kh,C.navy,{rx:12});tx(M+20,ky+32,"PRAZO × LINHA DE BASE",{fs:14,fw:800,fill:C.lime,ls:1.6});
  const grp={late:[],ok:[],ahead:[]};kt.forEach(t=>{const s=sitOf(t.finish,t.baselineFinish);if(s.k in grp)grp[s.k].push(t)});
  let x=M+260;const item=(n,lab,col,list)=>{tx(x,ky+35,String(n),{fs:26,fw:800,fill:col});const w0=n>9?34:20;tx(x+w0,ky+33,lab,{fs:15,fw:800,fill:"#fff"});
   const det=list.map(t=>`${t.tag} (${dtx(dd(t.finish,t.baselineFinish))})`).join(" · ");const lw=lab.length*8.6+w0+12;if(det){tx(x+lw,ky+33,det,{fs:13.5,fw:600,fill:"#D9D5F0"})}x+=lw+(det?det.length*7.1:0)+40};
  item(grp.late.length,grp.late.length===1?"atrasado":"atrasados","#FF6B5E",grp.late);item(grp.ok.length,"no prazo","#fff",grp.ok);item(grp.ahead.length,grp.ahead.length===1?"adiantado":"adiantados",C.lime,[]);}
 // ---------- tabela ----------
 const ty=236,hh=50,gh=48,rh=94;
 const cols={tag:{x:M,w:200},av:{x:M+200,w:250},ia:{x:M+450,w:112},ta:{x:M+562,w:112},il:{x:M+674,w:112},tlb:{x:M+786,w:112},sit:{x:M+898,w:168},tl:{x:M+1066,w:250},obs:{x:M+1316,w:268}};
 const bodyH=G.length*gh+kt.length*rh;
 rc(M,ty,W-2*M,hh,C.navy,{rx:10});
 const hd=(c,a,b,al)=>{const k=cols[c],x=al==="l"?k.x+16:k.x+k.w/2;tx(x,ty+21,a,{fs:13.5,fw:800,fill:"#fff",anchor:al==="l"?void 0:"middle"});if(b)tx(x,ty+38,b,{fs:12,fw:600,fill:"#D9D5F0",anchor:al==="l"?void 0:"middle"})};
 hd("tag","Tanque","área · críticas","l");hd("av","Avanço físico",`real × previsto (sem. ${wk.w})`,"l");hd("ia","Início","agendado");hd("ta","Término","agendado");hd("il","Início","linha de base");hd("tlb","Término","linha de base");hd("sit","Status","término × LB");hd("obs","Observações","","l");
 // eixo da linha do tempo
 const allD=[];for(const t of kt)allD.push(t.start,t.finish,t.baselineStart,t.baselineFinish);const sd=allD.filter(Boolean).sort();
 const mn=new Date(sd[0]),mx=new Date(sd[sd.length-1]);const t0=new Date(mn.getFullYear(),mn.getMonth(),1).getTime(),t1=new Date(mx.getFullYear(),mx.getMonth()+1,1).getTime();
 const tl=cols.tl,X=s=>tl.x+12+(T(s)-t0)/(t1-t0)*(tl.w-24);
 tx(tl.x+tl.w/2,ty+21,"Linha do tempo",{fs:13.5,fw:800,fill:"#fff",anchor:"middle"});
 {let d=new Date(t0);while(d.getTime()<=t1){const x=X(d);if(d.getMonth()===0){ln(x,ty+hh,x,ty+hh+bodyH,C.g300,{sw:1.2});tx(x+4,ty+39,String(d.getFullYear()),{fs:12,fw:800,fill:"#D9D5F0"})}else if(d.getMonth()%3===0){ln(x,ty+hh,x,ty+hh+bodyH,C.g100)}d=new Date(d.getFullYear(),d.getMonth()+1,1)}}
 rc(cols.il.x,ty+hh,cols.il.w,bodyH,"#F4F3F0");rc(cols.tlb.x,ty+hh,cols.tlb.w,bodyH,"#F4F3F0");
 let y=ty+hh;
 const dateCell=(ca,cl,cy,ag,lb)=>{const a=cols[ca],l=cols[cl],v=dd(ag,lb);tx(a.x+a.w/2,cy+5,d10(ag),{fs:15.5,fw:800,fill:C.navy,anchor:"middle"});tx(l.x+l.w/2,cy+5,d10(lb),{fs:15.5,fw:700,fill:C.g600,anchor:"middle"})};
 const avCell=(cy,pv,rv,big)=>{const k=cols.av,x=k.x+14,bw=k.w-34;tx(x,cy-2,pc(rv),{fs:big?24:21,fw:800,fill:C.navy});tx(x+58,cy-2,`prev. ${pc(pv)}`,{fs:13,fw:700,fill:C.g500});
  rc(x,cy+10,bw,8,C.g200,{rx:4});rc(x,cy+10,bw*Math.min(1,(rv||0)/100),8,C.navy,{rx:4});if(pv!=null){const px=x+bw*Math.min(1,pv/100);rc(px-1.5,cy+5,3,18,C.g600,{rx:1.5})}};
 G.forEach(g=>{
  rc(M,y,W-2*M,gh,C.beige);rc(M,y,6,gh,g.unit==="ATI"?C.navy:C.lime);
  const cy=y+gh/2;tx(M+20,cy+6,`${g.unit} · ${g.tanks.length} tanques`,{fs:16,fw:800,fill:C.navy});
  {const k=cols.av,x=k.x+16;tx(x,cy+6,`${pc(g.real)} realizado · ${pc(g.prev)} previsto`,{fs:14,fw:800,fill:C.navy})}
  rc(X(g.bstart),cy-7,X(g.bfinish)-X(g.bstart),4,C.g400,{rx:2});rc(X(g.start),cy-1,X(g.finish)-X(g.start),7,"rgba(26,5,114,.35)",{rx:3.5});
  y+=gh;
  g.tanks.forEach((t,i)=>{
   const cy=y+rh/2;if(i%2===1)rc(M,y,W-2*M,rh,"#FCFBF8");
   o.push(`<clipPath id="ph${esc(t.id)}"><rect x="${M+12}" y="${cy-21}" width="56" height="42" rx="8"/></clipPath><image href="${Mt.tank(t.tag)}" x="${M+12}" y="${cy-21}" width="56" height="42" preserveAspectRatio="xMidYMid slice" clip-path="url(#ph${esc(t.id)})"/>`);
   tx(M+78,cy-3,t.tag,{fs:16.5,fw:700,fill:C.navy,mono:!0});
   {const bw=t.unit==="ATI"?34:36;rc(M+80,cy+7,bw,17,t.unit==="ATI"?C.navy:C.lime,{rx:5});tx(M+80+bw/2,cy+20,t.unit,{fs:11,fw:800,fill:t.unit==="ATI"?"#fff":C.navy,anchor:"middle"});
    tx(M+80+bw+8,cy+20,t.criticalCount?`${t.criticalCount} críticas`:"sem críticas",{fs:11.5,fw:700,fill:t.criticalCount?C.crit:C.g400})}
   const p=t.progress||{};avCell(cy,p.previsto,p.realizado,!0);
   dateCell("ia","il",cy,t.start,t.baselineStart);dateCell("ta","tlb",cy,t.finish,t.baselineFinish);
   pill(cols.sit.x+cols.sit.w/2,cy,sitOf(t.finish,t.baselineFinish),cols.sit.w-18);
   // linha do tempo: LB (cinza) × agendado (azul)
   if(t.baselineStart)rc(X(t.baselineStart),cy-13,X(t.baselineFinish)-X(t.baselineStart),6,C.g400,{rx:3});
   rc(X(t.start),cy-3,Math.max(4,X(t.finish)-X(t.start)),12,C.navy,{rx:4});
   if(t.baselineFinish)ln(X(t.baselineFinish),cy-16,X(t.baselineFinish),cy+12,C.g500,{sw:1.4});
   dia(X(t.delivery.date),cy+3,6.5,C.navy,"#fff");
   {const lab=dm(t.delivery.date),ex=X(t.delivery.date),lw=lab.length*7.2+8;if(ex+12+lw<tl.x+tl.w)tx(ex+11,cy+8,lab,{fs:12.5,fw:800,fill:C.navy});else tx(ex-1,cy+30,lab,{fs:12.5,fw:800,fill:C.navy,anchor:"end"})}
   // observações
   const L=wrap(OB.tanks[t.tag],cols.obs.w-24,12.5,4);const y0=cy-(L.length-1)*8.5+4;
   L.forEach((s,j)=>tx(cols.obs.x+14,y0+j*17,s,{fs:12.5,fw:600,fill:C.g600}));
   if(!L.length)tx(cols.obs.x+14,cy+4,"—",{fs:13,fw:600,fill:C.g300});
   y+=rh})});
 o.push(`<rect x="${M}" y="${ty}" width="${W-2*M}" height="${hh+bodyH}" rx="10" fill="none" stroke="${C.g200}"/>`);
 // grade da tabela: linhas entre tanques e entre colunas
 {let yy=ty+hh;G.forEach(g=>{ln(M,yy,W-M,yy,C.g300,{sw:1.2});yy+=gh;g.tanks.forEach(()=>{ln(M,yy,W-M,yy,C.g300,{sw:1});yy+=rh})});
  ["av","ia","ta","il","tlb","sit","tl","obs"].forEach(k=>ln(cols[k].x,ty+hh,cols[k].x,ty+hh+bodyH,C.g300,{sw:k==="il"?1.8:1}));
  ["av","ia","ta","il","tlb","sit","tl","obs"].forEach(k=>ln(cols[k].x,ty+8,cols[k].x,ty+hh-8,"rgba(255,255,255,.28)",{sw:1}))}ln(cols.tl.x,ty+hh,cols.tl.x,ty+hh+bodyH,C.g200);
 // ---------- legenda ----------
 let ly=ty+hh+bodyH+44,lx=M;
 const lg=(draw,label)=>{draw(lx,ly);tx(lx+34,ly+5,label,{fs:13,fw:700,fill:C.g600});lx+=34+label.length*7.2+28};
 lg((x,y)=>rc(x,y-4,26,8,C.g400,{rx:3}),"Linha de base (LB)");lg((x,y)=>rc(x,y-6,26,12,C.navy,{rx:4}),"Agendado (cronograma atual)");lg((x,y)=>dia(x+13,y,6,C.navy,"#fff"),"Entrega");
 lg((x,y)=>{rc(x,y-3,26,8,C.g200,{rx:4});rc(x,y-3,16,8,C.navy,{rx:4});rc(x+20,y-8,3,18,C.g600,{rx:1.5})},"Realizado (barra) × previsto (traço)");
 lg((x,y)=>{rc(x,y-8,26,16,"#FDECEA",{rx:8});rc(x+9,y-3,8,6,C.crit,{rx:3})},"Status: término agendado × término da LB");
 // ---------- observações gerais + como ler ----------
 const by=ly+22,bh=H-56-by,bw1=(W-2*M)*0.64;
 rc(M,by,bw1,bh,C.g50,{rx:12,stroke:C.g200});tx(M+20,by+28,"OBSERVAÇÕES GERAIS",{fs:13,fw:800,fill:C.navy,ls:1.6});
 {const L=wrap(OB.general,bw1-40,14,Math.max(1,Math.floor((bh-44)/20)));L.forEach((s,j)=>tx(M+20,by+54+j*20,s,{fs:14,fw:600,fill:C.ink}));if(!L.length)tx(M+20,by+54,"—",{fs:14,fw:600,fill:C.g300})}
 const x2=M+bw1+16,bw2=W-M-x2;rc(x2,by,bw2,bh,"#fff",{rx:12,stroke:C.g200});tx(x2+20,by+28,"COMO LER",{fs:13,fw:800,fill:C.g500,ls:1.6});
 ["Previsto: Boletim 01 – Curva S de cada tanque na semana do status.","Realizado: % do trabalho concluído no MS Project.","Status: término agendado − término da LB (dias corridos).","Totais ponderados pelo trabalho (h) de cada tanque."].forEach((s,j)=>tx(x2+20,by+52+j*19,"• "+s,{fs:12.5,fw:600,fill:C.g600}));
 // ---------- rodapé ----------
 ln(M,H-40,W-M,H-40,C.g200);
 tx(M,H-17,"BRAVA ENERGIA · Planejamento de Paradas e Tanques · Polo Guamaré",{fs:12.5,fw:700,fill:C.g500});
 tx(W-M,H-17,`Gerado em ${d10(gen)} ${p2(gen.getHours())}:${p2(gen.getMinutes())} · BRAVA Tank Experience`,{fs:12.5,fw:600,fill:C.g400,anchor:"end"});
 const style=opt.fontCss?`<style>${opt.fontCss}</style>`:"";
 return{svg:`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${opt.w||W}" height="${opt.h||H}" viewBox="0 0 ${W} ${H}">${style}${o.join("")}</svg>`,W,H,week:wk};
}
function notes(){return[]}
