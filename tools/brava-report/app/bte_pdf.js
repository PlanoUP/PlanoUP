/* ---------- Relatório semanal completo (PDF multipágina, A3 paisagem) ---------- */
function svgKit(W,H){const o=[];const k={o,
 tx:(x,y,s,a={})=>o.push(`<text x="${x}" y="${y}" font-family="${a.mono?MONO:SANS}" font-size="${a.fs||14}" font-weight="${a.fw||600}" fill="${a.fill||C.ink}"${a.anchor?` text-anchor="${a.anchor}"`:""}${a.ls?` letter-spacing="${a.ls}"`:""}${a.op?` opacity="${a.op}"`:""}>${esc(s)}</text>`),
 rc:(x,y,w,h,f,a={})=>o.push(`<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}" rx="${a.rx??0}" fill="${f}"${a.stroke?` stroke="${a.stroke}" stroke-width="${a.sw||1}"`:""}${a.op?` opacity="${a.op}"`:""}${a.dash?` stroke-dasharray="${a.dash}"`:""}/>`),
 ln:(x1,y1,x2,y2,s,a={})=>o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${s}" stroke-width="${a.sw||1}"${a.dash?` stroke-dasharray="${a.dash}"`:""}${a.cap?` stroke-linecap="round"`:""}/>`),
 ci:(cx,cy,r,f,a={})=>o.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}"${a.stroke?` stroke="${a.stroke}" stroke-width="${a.sw||1}"`:""}/>`),
 img:(href,x,y,w,h,id,rx=12,fit="slice")=>o.push(`<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/></clipPath><image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid ${fit}" clip-path="url(#${id})"/>`),
 raw:s=>o.push(s),
 out:(css)=>`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${css?`<style>${css}</style>`:""}<rect width="${W}" height="${H}" fill="#fff"/>${o.join("")}</svg>`};return k}
const PW=1680,PH=1188,PM=48;
function pHeader(k,eyebrow,title,sub,pg,tot){const{tx,rc,raw}=k;rc(PM,52,40,4,C.lime);tx(PM+54,60,eyebrow,{fs:14.5,fw:800,fill:C.navy,ls:2.6});
 tx(PM,110,title,{fs:38,fw:800,fill:C.navy,ls:-0.6});if(sub)tx(PM,142,sub,{fs:16,fw:600,fill:C.g500});
 raw(`<image href="${Mt.logo}" x="${PW-PM-170}" y="40" width="170" height="50" preserveAspectRatio="xMaxYMid meet"/>`);
 k.ln(PM,PH-40,PW-PM,PH-40,C.g200);tx(PM,PH-17,"BRAVA ENERGIA · Planejamento de Paradas e Tanques · Polo Guamaré",{fs:12.5,fw:700,fill:C.g500});
 tx(PW-PM,PH-17,`Relatório semanal · status ${d10(vt.statusDate)} · página ${pg} de ${tot}`,{fs:12.5,fw:600,fill:C.g400,anchor:"end"})}
const leaves=tag=>Object.values(so[tag]||{}).filter(n=>!n.summary&&n.active&&n.id>0);
function tankLists(t){const st=T(vt.statusDate),L=leaves(t.tag),d7=7*864e5,d14=14*864e5;
 const doing=L.filter(n=>(n.realizado||0)<100&&(n.actualStart||T(n.start)<=st)&&T(n.start)<=st).sort((a,b)=>T(a.finish)-T(b.finish));
 const done=L.filter(n=>(n.realizado||0)>=100&&n.actualFinish&&T(n.actualFinish)>st-d7&&T(n.actualFinish)<=st+864e5).sort((a,b)=>T(b.actualFinish)-T(a.actualFinish));
 const next=L.filter(n=>(n.realizado||0)<100&&T(n.start)>st&&T(n.start)<=st+d14).sort((a,b)=>T(a.start)-T(b.start));
 const late=doing.filter(n=>T(n.finish)<st);return{doing,done,next,late}}
function stepsOf(t){const keys=["lib","plano","hold","atend","rri","endpar","entrega"];const lab={lib:"Liberação operacional",plano:"Plano de inspeção",hold:"Hold Point",atend:"Atendimento ao plano",rri:"Recomendações (RRI)",endpar:"Término da parada",entrega:"Entrega operacional"};
 const N=so[t.tag]||{};return keys.map(k=>(t.macro||[]).find(m=>m.key===k)).filter(Boolean).map(m=>{const segs=(m.segments||[]).map(s=>N[String(s.uid)]).filter(Boolean);
  const pct=segs.length?segs.reduce((a,s)=>a+(s.realizado||0),0)/segs.length:0;return{key:m.key,label:lab[m.key]||m.label,ms:m.kind==="milestone",s:m.start,f:m.finish,bs:m.baselineStart,bf:m.baselineFinish,pct}})}
const dr=(a,b,ms)=>ms||!b||ds(a)===ds(b)?ds(a):`${dm(a)} – ${ds(b)}`;
async function photosOf(tag){const F={all:[]};const own=FOTO.rows.filter(r=>r.tag===tag);const emb=EMB.filter(e=>e.tag===tag);const embTs=new Set(emb.map(e=>e.ts));const out=[];
 for(const e of emb){const o=META[mkey(e.tag,e.ts)]||{};out.push({src:e.data,caption:o.caption??e.caption??"",act:o.act??e.act??"",date:o.date||e.date||"",ts:e.ts})}
 for(const r of own){if(embTs.has(r.ts))continue;let src=r.src;try{if(!/^data:/.test(src))src=await toDataURL(await (await fetch(src)).blob())}catch(e){continue}out.push({src,caption:r.caption,act:r.act||"",date:r.date,ts:r.ts})}
 const has=p=>(p.act||p.caption)?1:0;return out.sort((a,b)=>has(b)-has(a)||(b.date||"").localeCompare(a.date||"")||b.ts-a.ts)}
function photoBox(k,p,x,y,w,h,id,big){const capH=big?86:74;k.rc(x,y,w,h,C.g50,{rx:14,stroke:C.g200});
 if(!p){k.tx(x+w/2,y+h/2,"Sem foto",{fs:16,fw:700,fill:C.g300,anchor:"middle"});return}
 k.img(p.src,x+8,y+8,w-16,h-16-capH,id,10);
 const act=(p.act||"").replace(/^\d+\s·\s/,"");const L1=wrap(act||"Atividade não informada",w-40,15,1),L2=wrap(p.caption||"",w-40,13.5,big?2:2);
 k.tx(x+18,y+h-capH+18,L1[0]||"",{fs:15,fw:800,fill:act?C.navy:C.g400});L2.forEach((s,i)=>k.tx(x+18,y+h-capH+40+i*18,s,{fs:13.5,fw:600,fill:C.g600}));
 if(p.date)k.tx(x+w-18,y+h-capH+18,dBR(p.date),{fs:12.5,fw:700,fill:C.g400,anchor:"end"})}
function pageCover(n,tot,thumbs){const k=svgKit(PW,PH),{tx,rc,raw,ci}=k;const wk=isoWeek(vt.statusDate);
 raw(`<defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1A0572"/><stop offset="1" stop-color="#0B0335"/></linearGradient></defs>`);rc(0,0,PW,PH,"url(#cg)");
 if(Mt.haze)raw(`<image href="${Mt.haze}" x="0" y="0" width="${PW}" height="${PH}" preserveAspectRatio="xMidYMid slice" opacity="0.16"/>`);
 rc(PM+40,90,250,74,"#fff",{rx:14});raw(`<image href="${Mt.logo}" x="${PM+60}" y="100" width="210" height="54" preserveAspectRatio="xMidYMid meet"/>`);
 rc(PM+40,250,70,6,C.lime);tx(PM+40,300,"RELATÓRIO SEMANAL DE ACOMPANHAMENTO",{fs:22,fw:800,fill:C.lime,ls:3});
 tx(PM+40,382,"Revitalização de tanques",{fs:72,fw:800,fill:"#fff",ls:-1.5});tx(PM+40,462,"ATI e TAG · Polo Guamaré",{fs:72,fw:800,fill:"#fff",ls:-1.5});
 tx(PM+40,530,`Semana ${wk.w}/${wk.y}  ·  data de status ${d10(vt.statusDate)}  ·  linha de base de ${d10(vt.baselineDate)}`,{fs:24,fw:600,fill:"#D9D5F0"});
 const TT=totals();[["Realizado",pc(TT.real)],["Previsto",pc(TT.prev)],["Tanques",String(kt.length)],["Atrasados × LB",String(kt.filter(t=>sitOf(t.finish,t.baselineFinish).k==="late").length)]].forEach(([l,v],i)=>{const x=PM+40+i*250;tx(x,640,v,{fs:56,fw:800,fill:i===3?"#FF8A80":C.lime});tx(x,672,l,{fs:18,fw:700,fill:"#D9D5F0"})});
 const tw=(PW-2*PM-80-5*16)/6;kt.forEach((t,i)=>{const x=PM+40+i*(tw+16),y=760;k.img(thumbs[t.tag]||Mt.tank(t.tag),x,y,tw,250,"cv"+i,14);rc(x,y+250-44,tw,44,"rgba(11,3,53,.78)",{rx:0});tx(x+14,y+250-15,t.tag,{fs:18,fw:700,fill:"#fff",mono:!0});tx(x+tw-14,y+250-15,t.unit,{fs:14,fw:800,fill:C.lime,anchor:"end"})});
 tx(PM+40,PH-60,"BRAVA ENERGIA · Planejamento de Paradas e Tanques",{fs:17,fw:700,fill:"#D9D5F0"});tx(PW-PM-40,PH-60,`Gerado em ${d10(new Date())}`,{fs:16,fw:600,fill:"#A9A3D8",anchor:"end"});
 return k}
function pageCurve(n,tot){const k=svgKit(PW,PH),{tx,rc,ln,ci,raw}=k;pHeader(k,"PANORAMA DA CARTEIRA","Curva S — previsto × realizado",`Previsto acumulado dos Boletins 01 – Curva S (LB0), ponderado pelo Hh de cada tanque · realizado na data de status ${d10(vt.statusDate)}`,n,tot);
 if(!SC)return k;const X0=PM+70,X1=1180,Y0=200,Y1=1020,pts=SC.points,t0=T(pts[0].d),t1=T(pts[pts.length-1].d),X=s=>X0+(T(s)-t0)/(t1-t0)*(X1-X0),Y=v=>Y1-(v/100)*(Y1-Y0);
 [0,25,50,75,100].forEach(v=>{ln(X0,Y(v),X1,Y(v),C.g200);tx(X0-12,Y(v)+5,v+"%",{fs:14,fw:700,fill:C.g500,anchor:"end"})});
 {let d=new Date(t0);d=new Date(d.getFullYear(),d.getMonth()+1,1);while(d.getTime()<=t1){if(d.getMonth()%3===0){const x=X(d);ln(x,Y0,x,Y1,d.getMonth()===0?C.g300:C.g100);tx(x,Y1+26,d.getMonth()===0?String(d.getFullYear()):MES[d.getMonth()],{fs:13.5,fw:d.getMonth()===0?800:600,fill:d.getMonth()===0?C.navy:C.g500,anchor:"middle"})}d=new Date(d.getFullYear(),d.getMonth()+1,1)}}
 const path=key=>pts.map((p,i)=>`${i?"L":"M"}${X(p.d).toFixed(1)},${Y(p[key]).toFixed(1)}`).join("");
 raw(`<path d="${path("ATI")}" fill="none" stroke="#7B6FD0" stroke-width="2.5"/><path d="${path("TAG")}" fill="none" stroke="#A4C400" stroke-width="2.5"/><path d="${path("all")}" fill="none" stroke="${C.navy}" stroke-width="5" stroke-linejoin="round"/>`);
 const sx=X(SC.status);ln(sx,Y0,sx,Y1,C.crit,{sw:2,dash:"6 5"});tx(sx,Y0-10,"status "+ds(SC.status),{fs:13,fw:800,fill:C.crit,anchor:"middle"});
 ci(sx,Y(SC.prev.all),8,"#fff",{stroke:C.g600,sw:3});ci(sx,Y(SC.real.all),10,C.navy,{stroke:"#fff",sw:3});
 tx(sx-16,Y(SC.prev.all)-12,`previsto ${pc(SC.prev.all)}`,{fs:16,fw:800,fill:C.g600,anchor:"end"});tx(sx+16,Y(SC.real.all)+22,`realizado ${pc(SC.real.all)}`,{fs:16,fw:800,fill:C.navy});
 [["all","Carteira",C.navy],["ATI","ATI","#7B6FD0"],["TAG","TAG","#A4C400"]].forEach(([key,l,c],i)=>{const y=220+i*150,x=1240;rc(x,y,392,130,C.g50,{rx:14,stroke:C.g200});rc(x+20,y+26,28,6,c,{rx:3});tx(x+58,y+33,l,{fs:17,fw:800,fill:C.navy});
  const r=SC.real[key],p=SC.prev[key],d=r-p;tx(x+20,y+92,pc(r),{fs:44,fw:800,fill:C.navy});tx(x+130,y+82,`previsto ${pc(p)}`,{fs:16,fw:700,fill:C.g500});tx(x+130,y+104,pp(d),{fs:16,fw:800,fill:d<0?C.crit:C.ok})});
 tx(1240,700,"Realizado = % do trabalho concluído nos MPPs,",{fs:14,fw:600,fill:C.g500});tx(1240,720,"com os mesmos pesos (Hh dos boletins).",{fs:14,fw:600,fill:C.g500});
 return k}
function pageTank(t,ph,n,tot){const k=svgKit(PW,PH),{tx,rc,ln,ci,raw}=k;const p=t.progress||{},s=sitOf(t.finish,t.baselineFinish),f=t.fields||{},OB=getObs();
 pHeader(k,`DETALHAMENTO DO TANQUE · ${t.unit}`,"",(wrap(`Revitalização · ${f.faseAtual?"em andamento: "+f.faseAtual:"fase não identificada"}`,1000,16,1)[0]||""),n,tot);
 tx(PM,110,t.tag,{fs:46,fw:700,fill:C.navy,mono:!0});
 // indicadores
 const ky=170,kh=104,cards=[["REALIZADO",pc(p.realizado),`previsto ${pc(p.previsto)}`,C.navy],["DESVIO",pp(p.realizado-p.previsto),"realizado − previsto",(p.realizado-p.previsto)<0?C.crit:C.ok],["INÍCIO",ds(t.start),`LB ${ds(t.baselineStart)}`,C.navy],["TÉRMINO",ds(t.finish),`LB ${ds(t.baselineFinish)}`,C.navy],["STATUS",s.l,"término × linha de base",s.c]];
 const cw=(PW-2*PM-4*14)/5;cards.forEach(([l,v,sub,col],i)=>{const x=PM+i*(cw+14);rc(x,ky,cw,kh,i===4?s.bg:C.g50,{rx:14,stroke:C.g200});tx(x+18,ky+28,l,{fs:13,fw:800,fill:C.g500,ls:1.6});tx(x+18,ky+70,v,{fs:i===4?26:34,fw:800,fill:col});tx(x+18,ky+92,sub,{fs:13,fw:600,fill:C.g500})});
 // etapas LB × atual
 const L=stepsOf(t),cx1=930,gy1=392,gy2=470,st=T(vt.statusDate);tx(PM,318,"ETAPAS · LINHA DE BASE × ATUAL",{fs:13.5,fw:800,fill:C.navy,ls:1.6});
 rc(PM,gy1-12,92,24,C.g200,{rx:12});tx(PM+46,gy1+5,"LB",{fs:12.5,fw:800,fill:C.g600,anchor:"middle"});rc(PM,gy2-12,92,24,C.navy,{rx:12});tx(PM+46,gy2+5,"ATUAL",{fs:12.5,fw:800,fill:"#fff",anchor:"middle"});
 const x0=PM+190,sxp=i=>x0+i*((cx1-x0)/Math.max(1,L.length-1)),lw=(cx1-x0)/Math.max(1,L.length-1);
 ln(sxp(0),gy1,sxp(L.length-1),gy1,C.g300,{sw:6,cap:1});ln(sxp(0),gy2,sxp(L.length-1),gy2,C.g200,{sw:6,cap:1});
 L.forEach((e,i)=>{const x=sxp(i);ci(x,gy1,13,C.g400,{stroke:"#fff",sw:3});
  const done=e.pct>=99.5,doing=!done&&T(e.s)<=st;ci(x,gy2,18,done?C.lime:doing?C.navy:"#fff",{stroke:C.navy,sw:3});
  if(done)raw(`<path d="M${x-7},${gy2} l5,5 l9,-10" fill="none" stroke="${C.navy}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`);else if(doing)tx(x,gy2+5,Math.round(e.pct)+"%",{fs:10.5,fw:800,fill:"#fff",anchor:"middle"});
  wrap(e.label,lw-4,12.5,2).forEach((s_,j)=>tx(x,346+j*15,s_,{fs:12.5,fw:800,fill:C.navy,anchor:"middle"}));
  tx(x,gy1+34,dr(e.bs,e.bf,e.ms),{fs:12,fw:600,fill:C.g500,anchor:"middle"});tx(x,gy2+40,dr(e.s,e.f,e.ms),{fs:12.5,fw:800,fill:C.navy,anchor:"middle"});
  const dv=dd(e.ms?e.s:e.f,e.ms?e.bs:e.bf);if(dv)tx(x,gy2+57,(dv>0?"+":"−")+Math.abs(dv)+" d vs LB",{fs:11.5,fw:800,fill:dv>0?C.crit:C.ok,anchor:"middle"})});
 // listas
 const Ls=tankLists(t);const lx=PM,ly=566,lw2=(1000-PM-20)/2;
 const list=(x,y,w,title,arr,fmt,max,empty)=>{rc(x,y,w,418,C.g50,{rx:14,stroke:C.g200});tx(x+18,y+30,title,{fs:13.5,fw:800,fill:C.navy,ls:1.4});tx(x+w-18,y+30,String(arr.length),{fs:13.5,fw:800,fill:C.g400,anchor:"end"});
  let yy=y+60;if(!arr.length){tx(x+18,yy,empty,{fs:14,fw:600,fill:C.g400});return}
  for(const n_ of arr.slice(0,max)){const W_=wrap(n_.name,w-200,14,2);ci(x+24,yy-5,4,C.navy);W_.forEach((s_,j)=>tx(x+36,yy+j*18,s_,{fs:14,fw:600,fill:C.ink}));tx(x+w-18,yy,fmt(n_),{fs:12.5,fw:800,fill:C.g500,anchor:"end"});yy+=W_.length*18+12;if(yy>y+396)break}
  if(arr.length>max)tx(x+18,y+404,`+ ${arr.length-max} atividade(s)`,{fs:12.5,fw:700,fill:C.g400})};
 list(lx,ly,lw2,"EM ANDAMENTO",Ls.doing,n_=>`${Math.round(n_.realizado||0)}% · até ${dm(n_.finish)}`,10,"Nenhuma atividade em andamento no MPP.");
 list(lx+lw2+20,ly,lw2,"PRÓXIMAS 2 SEMANAS",Ls.next,n_=>`início ${dm(n_.start)}`,10,"Nenhuma atividade programada para iniciar.");
 // pontos de atenção
 const ay=1004;rc(PM,ay,1000-PM,128,"#FFF6F4",{rx:14,stroke:"#F5C6BF"});tx(PM+18,ay+30,"PONTOS DE ATENÇÃO / OBSERVAÇÕES",{fs:13.5,fw:800,fill:C.crit,ls:1.4});
 {const extra=[];if(Ls.late.length)extra.push(`${Ls.late.length} atividade(s) em andamento com término programado vencido.`);if(Ls.done.length)extra.push(`${Ls.done.length} atividade(s) concluída(s) nos últimos 7 dias.`);
  const W_=wrap([OB.tanks[t.tag]||"",...extra].filter(Boolean).join(" "),1000-PM-40,14.5,4);W_.forEach((s_,j)=>tx(PM+18,ay+56+j*19,s_,{fs:14.5,fw:600,fill:C.ink}))}
 // fotos em destaque
 const px=1040,pw=PW-PM-px;tx(px,320,"REGISTRO FOTOGRÁFICO",{fs:13.5,fw:800,fill:C.navy,ls:1.6});tx(PW-PM,320,ph.length?`${ph.length} foto(s)`:"",{fs:13.5,fw:800,fill:C.g400,anchor:"end"});
 if(ph.length>=2){photoBox(k,ph[0],px,338,pw,420,"tp0",!0);photoBox(k,ph[1],px,772,pw,360,"tp1",!0)}
 else if(ph.length===1)photoBox(k,ph[0],px,338,pw,794,"tp0",!0);
 else{rc(px,338,pw,794,C.g50,{rx:14,stroke:C.g200,dash:"8 6"});tx(px+pw/2,730,"Sem fotos nesta semana",{fs:20,fw:800,fill:C.g400,anchor:"middle"});tx(px+pw/2,760,"Adicione pela galeria do tanque na apresentação",{fs:15,fw:600,fill:C.g400,anchor:"middle"})}
 return k}
function pagePhotos(t,ph,part,parts,n,tot){const k=svgKit(PW,PH);pHeader(k,`REGISTRO FOTOGRÁFICO · ${t.unit}${parts>1?` · ${part}/${parts}`:""}`,`${t.tag} — fotos da semana`,"Cada foto com a atividade do cronograma e o descritivo do que foi executado",n,tot);
 const gx=PM,gy=172,gw=PW-2*PM,gh=PH-60-gy,c=ph.length<=2?ph.length||1:2,r=ph.length<=2?1:2,w=(gw-(c-1)*20)/c,h=(gh-(r-1)*20)/r;
 ph.forEach((p,i)=>photoBox(k,p,gx+(i%c)*(w+20),gy+Math.floor(i/c)*(h+20),w,h,`pp${part}_${i}`,!0));return k}
function pagePDFReport(){return sheet({obs:getObs()}).svg}
async function rasterSvg(svg,scale){const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml;charset=utf-8"}));try{const img=new Image();img.decoding="sync";await new Promise((ok,er)=>{img.onload=ok;img.onerror=()=>er(new Error("Falha ao montar a página"));img.src=url});
 if(document.fonts&&document.fonts.ready)await document.fonts.ready;await new Promise(r=>setTimeout(r,40));const cv=document.createElement("canvas");cv.width=Math.round(PW*scale);cv.height=Math.round(PH*scale);const cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,cv.width,cv.height);cx.imageSmoothingQuality="high";cx.drawImage(img,0,0,cv.width,cv.height);
 const b=await new Promise(r=>cv.toBlob(r,"image/jpeg",.84));return{jpeg:new Uint8Array(await b.arrayBuffer()),w:cv.width,h:cv.height}}finally{URL.revokeObjectURL(url)}}
function pdfMulti(pages,title){const pw=1190.55,ph=841.89,enc=new TextEncoder(),parts=[];let len=0;const offs=[];const push=x=>{const b=typeof x==="string"?enc.encode(x):x;parts.push(b);len+=b.length};
 push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");const obj=(n,body,stream)=>{offs[n]=len;push(`${n} 0 obj\n${body}\n`);if(stream){push("stream\n");push(stream);push("\nendstream\n")}push("endobj\n")};
 const N=pages.length,kids=pages.map((_,i)=>`${3+i*3} 0 R`).join(" ");obj(1,"<< /Type /Catalog /Pages 2 0 R >>");obj(2,`<< /Type /Pages /Kids [${kids}] /Count ${N} >>`);
 pages.forEach((p,i)=>{const pn=3+i*3,im=pn+1,ct=pn+2,c=`q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
  obj(pn,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>`);
  obj(im,`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>`,p.jpeg);obj(ct,`<< /Length ${c.length} >>`,enc.encode(c))});
 const info=3+N*3;let hx="FEFF";for(const ch of title){hx+=ch.charCodeAt(0).toString(16).padStart(4,"0").toUpperCase()}obj(info,`<< /Title <${hx}> /Producer (BRAVA Tank Experience) >>`);
 const xo=len;let x=`xref\n0 ${info+1}\n0000000000 65535 f \n`;for(let i=1;i<=info;i++)x+=String(offs[i]).padStart(10,"0")+" 00000 n \n";push(x);push(`trailer\n<< /Size ${info+1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xo}\n%%EOF\n`);
 const out=new Uint8Array(len);let q=0;for(const b of parts){out.set(b,q);q+=b.length}return out}
async function fullReport(onStep){await fotoInit();const css=fontCss(),wk=isoWeek(vt.statusDate);const PH_={};for(const t of kt)PH_[t.tag]=await photosOf(t.tag);
 const plan=[{k:"cover"},{k:"report"},{k:"curve"}];for(const t of kt){plan.push({k:"tank",t});const ph=PH_[t.tag];const per=4,parts=Math.ceil(ph.length/per);for(let i=0;i<parts;i++)plan.push({k:"photos",t,ph:ph.slice(i*per,i*per+per),part:i+1,parts})}
 const tot=plan.length,thumbs={};for(const t of kt)if(PH_[t.tag][0])thumbs[t.tag]=PH_[t.tag][0].src;const out=[];
 for(let i=0;i<tot;i++){const p=plan[i];onStep&&onStep(i+1,tot);let svg;
  if(p.k==="cover")svg=pageCover(i+1,tot,thumbs).out(css);else if(p.k==="report"){svg=sheet({obs:getObs(),fontCss:css}).svg}else if(p.k==="curve")svg=pageCurve(i+1,tot).out(css);
  else if(p.k==="tank")svg=pageTank(p.t,PH_[p.t.tag],i+1,tot).out(css);else svg=pagePhotos(p.t,p.ph,p.part,p.parts,i+1,tot).out(css);
  out.push(await rasterSvg(svg,1.6))}
 const bytes=pdfMulti(out,`Relatório semanal ${wk.w}/${wk.y} - Tanques ATI e TAG`);const name=`BRAVA_Relatorio_Semanal_Tanques_Sem${p2(wk.w)}-${wk.y}_status_${String(vt.statusDate).slice(0,10)}.pdf`;
 await save(new Blob([bytes],{type:"application/pdf"}),name);return{pages:tot,bytes:bytes.length}}
function FullButton({big}){const[st,setSt]=V.useState("");const run=async e=>{e.stopPropagation();if(st&&!/^PDF|Falha/.test(st))return;setSt("Preparando…");try{const r=await fullReport((i,n)=>setSt(`Gerando página ${i} de ${n}…`));setSt(`PDF gerado · ${r.pages} páginas · ${(r.bytes/1e6).toFixed(1)} MB`)}catch(err){console.error(err);setSt("Falha: "+(err&&err.message||"erro"))}};
 return h.jsxs("div",{onMouseDown:stopK,onClick:stopK,style:{display:"flex",flexDirection:"column",gap:8},children:[h.jsx("button",{onClick:run,style:{display:"inline-flex",alignItems:"center",justifyContent:"center",gap:8,padding:big?"14px 18px":"9px 13px",borderRadius:12,border:"none",background:"var(--crit)",color:"#fff",fontFamily:"var(--sans)",fontSize:big?17:14.5,fontWeight:800,cursor:"pointer",whiteSpace:"normal",textAlign:"left",lineHeight:1.25},children:"⤓ Relatório semanal completo (PDF)"}),
  st&&h.jsx("span",{style:{fontSize:13.5,fontWeight:700,color:/^Falha/.test(st)?"var(--crit)":"var(--g600)"},children:st})]})}
