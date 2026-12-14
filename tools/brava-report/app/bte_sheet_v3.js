/* ---------- observações editáveis (salvas no navegador, por data de status) ---------- */
const OBK="bte-obs-v2-"+String(vt.statusDate).slice(0,10);
const sitOf=(f,bf)=>{const v=dd(f,bf);if(v==null)return{k:"na",v,l:"SEM LB",c:C.g500,bg:C.g100};if(v>0)return{k:"late",v,l:`ATRASADO +${v} d`,c:C.crit,bg:"#FDECEA"};if(v<0)return{k:"ahead",v,l:`ADIANTADO ${-v} d`,c:C.ok,bg:"#E3F3EA"};return{k:"ok",v,l:"NO PRAZO",c:C.navy,bg:"#ECEAF6"}};
const hpTxt=t=>t.holdPoint&&T(t.holdPoint.date)>=T(vt.statusDate)?`Hold Point ${ds(t.holdPoint.date)}${t.holdPoint.critical?" (caminho crítico)":""}`:"";
function avVerdict(p){if(!p||p.realizado==null||p.previsto==null)return null;const d=p.realizado-p.previsto;return d<=-3?{k:"below",l:"abaixo do previsto",c:C.crit}:d>=3?{k:"above",l:"acima do previsto",c:C.ok}:{k:"inline",l:"em linha com o previsto",c:C.g600}}
function autoObs(t){const f=t.fields||{},a=[];
 if(f.faseAtual){const ph=f.faseAtual.split(" · ").map(x=>x.replace(/ \(\+\d+\)$/,"")),extra=ph.length-1+((f.faseAtual.match(/\(\+(\d+)\)/)||[0,0])[1]|0);a.push(`Fase atual: ${ph[0]}${extra>0?` e mais ${extra} frente${extra>1?"s":""}`:""}.`)}
 const hp=hpTxt(t);a.push(hp?`Próximo marco: ${hp}.`:`Próximo marco: entrega em ${ds(t.delivery&&t.delivery.date||t.finish)}.`);
 return a.join("\n")}
function autoGeneral(){const S=kt.map(t=>({t,s:sitOf(t.finish,t.baselineFinish)})),late=S.filter(x=>x.s.k==="late"),ahead=S.filter(x=>x.s.k==="ahead"),ok=S.filter(x=>x.s.k==="ok"),TT=totals(),a=[];
 a.push(`Prazo: ${late.length?`${late.length} tanque${late.length>1?"s":""} com término após a linha de base — ${late.map(x=>`${x.t.tag} (+${x.s.v} d)`).join(", ")}`:"nenhum tanque com término após a linha de base"}; ${ahead.length} adiantado${ahead.length===1?"":"s"} e ${ok.length} no prazo.`);
 const below=kt.filter(t=>{const v=avVerdict(t.progress);return v&&v.k==="below"}).sort((x,y)=>(x.progress.realizado-x.progress.previsto)-(y.progress.realizado-y.progress.previsto));
 a.push(`Avanço: carteira com ${pc(TT.real)} realizado para ${pc(TT.prev)} previsto${below.length?`; abaixo do previsto: ${below.map(t=>`${t.tag} (${pc(t.progress.realizado)} × ${pc(t.progress.previsto)})`).join(", ")}`:""}.`);
 const st=T(vt.statusDate),hz=st+30*864e5,mk=kt.filter(t=>t.holdPoint&&T(t.holdPoint.date)>=st&&T(t.holdPoint.date)<=hz).sort((x,y)=>T(x.holdPoint.date)-T(y.holdPoint.date));
 if(mk.length)a.push(`Próximos 30 dias: ${mk.map(t=>`Hold Point ${t.tag} em ${ds(t.holdPoint.date)}${t.holdPoint.critical?" (caminho crítico)":""}`).join("; ")}.`);
 return a.join("\n")}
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
 o.push(`<rect width="${W}" height="${H}" fill="#fff"/>`);
 // ---------- cabeçalho ----------
 rc(M,50,40,4,C.lime);tx(M+54,58,`BOLETIM SEMANAL · TANQUES ATI E TAG`,{fs:15,fw:800,fill:C.navy,ls:2.6});
 tx(M,108,`Semana ${wk.w}/${wk.y}`,{fs:40,fw:800,fill:C.navy,ls:-0.8});
 tx(M+372,106,`·  data de status ${d10(st)}`,{fs:20,fw:700,fill:C.g500});
 o.push(`<image href="${Mt.logo}" x="${W-M-180}" y="40" width="180" height="54" preserveAspectRatio="xMaxYMid meet"/>`);
 // ---------- faixa resumo ----------
 {const ky=132,kh=64,S=kt.map(t=>sitOf(t.finish,t.baselineFinish)),n=k=>S.filter(s=>s.k===k).length;rc(M,ky,W-2*M,kh,C.navy,{rx:14});
  tx(M+24,ky+27,"CARTEIRA",{fs:13,fw:800,fill:C.lime,ls:1.8});tx(M+24,ky+50,"6 tanques",{fs:15,fw:700,fill:"#D9D5F0"});
  let x=M+170;const big=(v,l,col)=>{tx(x,ky+44,v,{fs:32,fw:800,fill:col});const w=[...v].reduce((a,ch)=>a+(ch==="%"?27:20),0)+12;tx(x+w,ky+42,l,{fs:16,fw:700,fill:"#fff"});x+=w+l.length*8.6+44};
  big(pc(TT.real),"realizado","#fff");big(pc(TT.prev),"previsto",C.pre);
  ln(x-18,ky+14,x-18,ky+kh-14,"rgba(255,255,255,.25)");x+=8;
  tx(x,ky+27,"PRAZO × LINHA DE BASE",{fs:13,fw:800,fill:C.lime,ls:1.8});tx(x,ky+50,"término agendado",{fs:15,fw:700,fill:"#D9D5F0"});x+=250;
  big(String(n("late")),n("late")===1?"atrasado":"atrasados","#FF8A80");big(String(n("ok")),"no prazo","#fff");big(String(n("ahead")),n("ahead")===1?"adiantado":"adiantados",C.lime)}
 // ---------- tabela ----------
 const ty=216,hh=54,gh=50;
 const cols={tag:{x:M,w:226},av:{x:M+226,w:318},ia:{x:M+544,w:124},ta:{x:M+668,w:124},il:{x:M+792,w:124},tlb:{x:M+916,w:124},sit:{x:M+1040,w:176},obs:{x:M+1216,w:W-2*M-1216}};
 const nObs=Math.max(0,(OB.general||"").split(/\n/).filter(x=>x.trim()).length),obH=Math.min(196,64+Math.max(2,nObs)*26);
 const rh=Math.floor((H-58-obH-18-ty-hh-G.length*gh)/kt.length);
 const bodyH=G.length*gh+kt.length*rh;
 rc(M,ty,W-2*M,hh,C.navy,{rx:12});
 const hd=(c,a,b,al)=>{const k=cols[c],x=al==="l"?k.x+18:k.x+k.w/2;tx(x,ty+23,a,{fs:15,fw:800,fill:"#fff",anchor:al==="l"?void 0:"middle"});if(b)tx(x,ty+42,b,{fs:12.5,fw:600,fill:"#D9D5F0",anchor:al==="l"?void 0:"middle"})};
 hd("tag","Tanque",null,"l");hd("av","Avanço físico","realizado × previsto","l");hd("ia","Início","agendado");hd("ta","Término","agendado");hd("il","Início","linha de base");hd("tlb","Término","linha de base");hd("sit","Prazo","término × LB");hd("obs","Observações",null,"l");
 rc(cols.il.x,ty+hh,cols.il.w+cols.tlb.w,bodyH,"#F4F3F0");
 let y=ty+hh;
 const dateCell=(c,cy,v,lb)=>{const k=cols[c];tx(k.x+k.w/2,cy+7,d10(v),{fs:18,fw:lb?700:800,fill:lb?C.g600:C.navy,anchor:"middle"})};
 const bars=(cy,rv,pv,g)=>{const k=cols.av,x0=k.x+18,lw=86,bx=x0+lw,bw=k.w-lw-18-74,vx=k.x+k.w-18,row=(yy,lab,v,col,bg)=>{tx(x0,yy+5,lab,{fs:13,fw:700,fill:C.g600});rc(bx,yy-6,bw,12,bg,{rx:6});rc(bx,yy-6,bw*Math.max(0,Math.min(1,(v||0)/100)),12,col,{rx:6});tx(vx,yy+8,pc(v),{fs:g?20:23,fw:800,fill:col===C.navy?C.navy:C.g600,anchor:"end"})};
  const vd=avVerdict({realizado:rv,previsto:pv}),off=g?11:20;row(cy-off,"Realizado",rv,C.navy,C.g100);row(cy+(g?11:8),"Previsto",pv,C.pre,C.g100);
  if(!g&&vd)tx(bx,cy+40,(vd.k==="below"?"▼ ":vd.k==="above"?"▲ ":"● ")+vd.l,{fs:13.5,fw:800,fill:vd.c})};
 G.forEach(g=>{
  rc(M,y,W-2*M,gh,C.beige);rc(M,y,6,gh,g.unit==="ATI"?C.navy:C.lime);
  const cy=y+gh/2;tx(M+22,cy+7,`${g.unit} · ${g.tanks.length} tanques`,{fs:18,fw:800,fill:C.navy});
  bars(cy,g.real,g.prev,!0);
  y+=gh;
  g.tanks.forEach((t,i)=>{
   const cy=y+rh/2,s=sitOf(t.finish,t.baselineFinish);
   if(s.k==="late")rc(M,y,6,rh,C.crit);
   o.push(`<clipPath id="ph${esc(t.id)}"><rect x="${M+16}" y="${cy-28}" width="70" height="56" rx="10"/></clipPath><image href="${Mt.tank(t.tag)}" x="${M+16}" y="${cy-28}" width="70" height="56" preserveAspectRatio="xMidYMid slice" clip-path="url(#ph${esc(t.id)})"/>`);
   tx(M+98,cy-2,t.tag,{fs:t.tag.length>10?17.5:19.5,fw:700,fill:C.navy,mono:!0});
   {const bw=t.unit==="ATI"?36:38;rc(M+99,cy+9,bw,19,t.unit==="ATI"?C.navy:C.lime,{rx:5});tx(M+99+bw/2,cy+23,t.unit,{fs:12,fw:800,fill:t.unit==="ATI"?"#fff":C.navy,anchor:"middle"})}
   const p=t.progress||{};bars(cy-6,p.realizado,p.previsto,!1);
   dateCell("ia",cy,t.start);dateCell("ta",cy,t.finish);dateCell("il",cy,t.baselineStart,!0);dateCell("tlb",cy,t.baselineFinish,!0);
   {const k=cols.sit,w=k.w-24,cx=k.x+k.w/2;rc(cx-w/2,cy-20,w,40,s.bg,{rx:20});tx(cx,cy+6,s.l,{fs:15.5,fw:800,fill:s.c,anchor:"middle",ls:0.3})}
   // observações (uma linha por tópico)
   {const k=cols.obs,fs=14.5,lh=19,maxL=Math.max(2,Math.floor((rh-16)/lh)),items=String(OB.tanks[t.tag]||"").split(/\n/).map(x=>x.trim()).filter(Boolean),L=[];
    for(const it of items){const w=wrap(it,k.w-42,fs,maxL);w.forEach((s_,j)=>L.push({s:s_,b:j===0}));if(L.length>=maxL)break}
    if(L.length>maxL){L.length=maxL;L[maxL-1].s=L[maxL-1].s.replace(/\s*\S{0,3}$/,"")+" …"}
    const y0=cy-(L.length-1)*lh/2+5;L.forEach((l,j)=>{if(l.b)o.push(`<circle cx="${k.x+22}" cy="${y0+j*lh-5}" r="3" fill="${C.navy}"/>`);
     const m=/^([^:]{2,22}):\s(.*)$/.exec(l.s);if(l.b&&m){o.push(`<text x="${k.x+32}" y="${y0+j*lh}" font-family="${SANS}" font-size="${fs}" fill="${C.ink}"><tspan font-weight="800" fill="${C.navy}">${esc(m[1])}:</tspan><tspan font-weight="600"> ${esc(m[2])}</tspan></text>`)}else tx(k.x+32,y0+j*lh,l.s,{fs,fw:600,fill:C.ink})});
    if(!L.length)tx(k.x+18,cy+5,"—",{fs:15,fw:600,fill:C.g300})}
   y+=rh})});
 o.push(`<rect x="${M}" y="${ty}" width="${W-2*M}" height="${hh+bodyH}" rx="12" fill="none" stroke="${C.g300}"/>`);
 {let yy=ty+hh;G.forEach(g=>{ln(M,yy,W-M,yy,C.g300,{sw:1.2});yy+=gh;g.tanks.forEach(()=>{ln(M,yy,W-M,yy,C.g300,{sw:1});yy+=rh})});
  ["av","ia","ta","il","tlb","sit","obs"].forEach(k=>ln(cols[k].x,ty+hh,cols[k].x,ty+hh+bodyH,C.g300,{sw:k==="il"||k==="sit"?1.8:1}));
  ["av","ia","ta","il","tlb","sit","obs"].forEach(k=>ln(cols[k].x,ty+10,cols[k].x,ty+hh-10,"rgba(255,255,255,.28)"))}
 // ---------- observações gerais ----------
 {const by=ty+hh+bodyH+18,bh=obH;rc(M,by,W-2*M,bh,C.g50,{rx:14,stroke:C.g200});rc(M,by,6,bh,C.lime);
  tx(M+26,by+32,"OBSERVAÇÕES GERAIS",{fs:14,fw:800,fill:C.navy,ls:1.8});
  const items=(OB.general||"").split(/\n/).map(x=>x.trim()).filter(Boolean),fs=15.5,lh=24,maxL=Math.floor((bh-48)/lh);let j=0;
  for(const it of items){for(const [q,s_] of wrap(it,W-2*M-80,fs,3).entries()){if(j>=maxL)break;const yy=by+62+j*lh;if(q===0)o.push(`<circle cx="${M+32}" cy="${yy-5}" r="3.5" fill="${C.navy}"/>`);
    const m=/^([^:]{2,22}):\s(.*)$/.exec(s_);if(q===0&&m)o.push(`<text x="${M+46}" y="${yy}" font-family="${SANS}" font-size="${fs}" fill="${C.ink}"><tspan font-weight="800" fill="${C.navy}">${esc(m[1])}:</tspan><tspan font-weight="600"> ${esc(m[2])}</tspan></text>`);else tx(M+46,yy,s_,{fs,fw:600,fill:C.ink});j++}}
  if(!items.length)tx(M+26,by+62,"—",{fs:15,fw:600,fill:C.g300})}
 // ---------- rodapé ----------
 ln(M,H-40,W-M,H-40,C.g200);
 tx(M,H-17,"Previsto: Boletim 01 – Curva S (LB0) na semana do status · Realizado: % do trabalho concluído no MS Project · Prazo: término agendado × término da linha de base · Totais ponderados pelo Hh",{fs:12.5,fw:600,fill:C.g500});
 tx(W-M,H-17,`BRAVA Energia · gerado em ${d10(gen)} ${p2(gen.getHours())}:${p2(gen.getMinutes())}`,{fs:12.5,fw:600,fill:C.g400,anchor:"end"});
 const style=opt.fontCss?`<style>${opt.fontCss}</style>`:"";
 return{svg:`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${opt.w||W}" height="${opt.h||H}" viewBox="0 0 ${W} ${H}">${style}${o.join("")}</svg>`,W,H,week:wk};
}
function notes(){return[]}
