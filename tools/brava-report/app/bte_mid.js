function fontCss(){const out=[];for(const ss of Array.from(document.styleSheets)){let rules;try{rules=ss.cssRules}catch(e){continue}for(const r of Array.from(rules||[])){if(r.type===5&&/Manrope|JetBrains/.test(r.cssText))out.push(r.cssText)}}return out.join("\n")}
async function raster(scale){const{svg,W,H,week}=sheet({fontCss:fontCss(),notes:notes(),w:W0,h:H0});const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml;charset=utf-8"}));
 try{const img=new Image();img.decoding="sync";await new Promise((ok,err)=>{img.onload=ok;img.onerror=()=>err(new Error("Falha ao montar a imagem"));img.src=url});
  if(document.fonts&&document.fonts.ready)await document.fonts.ready;await new Promise(r=>setTimeout(r,60));
  const cv=document.createElement("canvas");cv.width=Math.round(W*scale);cv.height=Math.round(H*scale);const cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,cv.width,cv.height);cx.imageSmoothingQuality="high";cx.drawImage(img,0,0,cv.width,cv.height);return{cv,week}}finally{URL.revokeObjectURL(url)}}
const W0=1680,H0=1188;
const fname=(wk,ext)=>`BRAVA_Tanques_Avanco_Semana${p2(wk.w)}-${wk.y}_status_${String(vt.statusDate).slice(0,10)}.${ext}`;
async function dlCap(){try{const c=window.claude;if(!c||typeof c.use!=="function")return null;return await Promise.race([c.use("downloads"),new Promise(r=>setTimeout(()=>r(null),5000))])}catch(e){return null}}
async function save(blob,name){const d=await dlCap();if(d){try{await d.save({filename:name,data:blob});return"ok"}catch(e){const c=e&&e.code;if(c==="declined")return"declined";if(c==="rate_limited")throw new Error("já existe um download aguardando confirmação");if(c==="host_unavailable")throw new Error("este app não salva arquivos; abra no navegador");if(c&&!["unavailable","not_granted","capability_disabled","capability_removed"].includes(c))throw new Error(e.message||c)}}
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);return"ok"}
async function png(){const{cv,week}=await raster(3);const b=await new Promise(r=>cv.toBlob(r,"image/png"));await save(b,fname(week,"png"));return b}
function pdfBytes(jpeg,iw,ih,title){const pw=1190.55,ph=841.89;const enc=new TextEncoder();const parts=[];let len=0;const offs=[];
 const push=x=>{const b=typeof x==="string"?enc.encode(x):x;parts.push(b);len+=b.length};
 push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
 const obj=(n,body,stream)=>{offs[n]=len;push(`${n} 0 obj\n${body}\n`);if(stream){push("stream\n");push(stream);push("\nendstream\n")}push("endobj\n")};
 const content=`q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
 obj(1,"<< /Type /Catalog /Pages 2 0 R >>");obj(2,"<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
 obj(3,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
 obj(4,`<< /Type /XObject /Subtype /Image /Width ${iw} /Height ${ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`,jpeg);
 obj(5,`<< /Length ${content.length} >>`,enc.encode(content));
 let hx="FEFF";for(const ch of title){const c=ch.charCodeAt(0);hx+=c.toString(16).padStart(4,"0").toUpperCase()}obj(6,`<< /Title <${hx}> /Producer (BRAVA Tank Experience) >>`);
 const xo=len;let x=`xref\n0 7\n0000000000 65535 f \n`;for(let i=1;i<=6;i++)x+=String(offs[i]).padStart(10,"0")+" 00000 n \n";
 push(x);push(`trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xo}\n%%EOF\n`);
 const out=new Uint8Array(len);let p=0;for(const b of parts){out.set(b,p);p+=b.length}return out}
async function pdf(){const{cv,week}=await raster(3.2);const b=await new Promise(r=>cv.toBlob(r,"image/jpeg",.95));const jpeg=new Uint8Array(await b.arrayBuffer());
 const bytes=pdfBytes(jpeg,cv.width,cv.height,`Avanço semanal ${week.w}/${week.y} - Tanques ATI e TAG`);const blob=new Blob([bytes],{type:"application/pdf"});await save(blob,fname(week,"pdf"));return blob}
function Buttons({dark:dk,inModal,col}){const[busy,setBusy]=V.useState(null);const[msg,setMsg]=V.useState("");const[view,setView]=V.useState(!1);const run=k=>async e=>{e.stopPropagation();if(busy)return;setBusy(k);setMsg("");try{await(k==="png"?png():pdf())}catch(err){console.error(err);setMsg("Não foi possível exportar: "+err.message)}finally{setBusy(null)}};
 const bs={display:"inline-flex",alignItems:"center",gap:6,padding:"9px 13px",borderRadius:12,border:"1.5px solid var(--navy)",fontFamily:"var(--sans)",fontSize:14.5,fontWeight:800,cursor:"pointer",whiteSpace:"nowrap"};
 return h.jsxs("div",{onMouseDown:e=>e.stopPropagation(),onClick:e=>e.stopPropagation(),style:col?{display:"flex",flexDirection:"column",gap:12,alignItems:"stretch"}:{display:"flex",gap:10,alignItems:"center"},children:[h.jsx("span",{style:{fontSize:13,fontWeight:800,letterSpacing:".12em",color:"var(--g500)"},children:inModal?"EXPORTAR":"REPORT"}),
  !inModal&&h.jsx("button",{onClick:e=>{e.stopPropagation();setView(!0)},style:{...bs,background:"var(--lime)",borderColor:"var(--navy)",color:"var(--navy)"},children:"◉ Ver report"}),
  h.jsx("button",{onClick:run("png"),style:{...bs,background:"#fff",color:"var(--navy)"},children:busy==="png"?"Gerando…":"⤓ PNG"}),
  h.jsx("button",{onClick:run("pdf"),style:{...bs,background:"var(--navy)",color:"#fff"},children:busy==="pdf"?"Gerando…":"⤓ PDF A3"}),msg&&h.jsx("span",{style:{fontSize:13,fontWeight:700,color:"var(--crit)",maxWidth:260},children:msg}),view&&h.jsx(ReportView,{onClose:()=>setView(!1)})]})}
function Chip({t}){const p=t.progress||{},dv=(p.realizado==null||p.previsto==null)?null:p.realizado-p.previsto;
 return h.jsxs("div",{style:{display:"flex",gap:10,alignItems:"center",fontSize:13.5,fontWeight:800,marginTop:2},children:[h.jsxs("span",{style:{color:"var(--g500)"},children:["Prev. ",pc(p.previsto)]}),h.jsxs("span",{style:{color:"var(--navy)"},children:["Real. ",pc(p.realizado)]}),
  h.jsx("span",{style:{color:dv==null?"var(--g400)":dv<0?"var(--crit)":"#0F7B4B"},children:pp(dv)}),t.criticalCount>0&&h.jsxs("span",{style:{color:"var(--crit)"},children:["● ",t.criticalCount," críticas"]})]})}
function Ring({v,pv,size:s=70}){const r=s/2-6,c=2*Math.PI*r;return h.jsxs("svg",{width:s,height:s,viewBox:`0 0 ${s} ${s}`,children:[h.jsx("circle",{cx:s/2,cy:s/2,r,fill:"none",stroke:"var(--g200)",strokeWidth:8}),
  pv!=null&&h.jsx("circle",{cx:s/2,cy:s/2,r,fill:"none",stroke:"var(--g400)",strokeWidth:3,strokeDasharray:`${c*pv/100} ${c}`,transform:`rotate(-90 ${s/2} ${s/2})`}),
  v!=null&&h.jsx("circle",{cx:s/2,cy:s/2,r,fill:"none",stroke:"var(--navy)",strokeWidth:8,strokeLinecap:"round",strokeDasharray:`${c*v/100} ${c}`,transform:`rotate(-90 ${s/2} ${s/2})`}),
  h.jsx("text",{x:s/2,y:s/2+5,textAnchor:"middle",fontSize:15,fontWeight:800,fill:"var(--navy)",fontFamily:"var(--sans)",children:pc(v)})]})}
function SheetPanel({t}){const p=t.progress||{},dv=(p.realizado==null||p.previsto==null)?null:p.realizado-p.previsto;
 return h.jsxs("div",{className:"panel",style:{padding:"18px 22px",display:"flex",gap:18,alignItems:"center"},children:[h.jsx(Ring,{v:p.realizado,pv:p.previsto}),h.jsxs("div",{children:[h.jsx("div",{style:{fontSize:20,fontWeight:800,color:"var(--navy)"},children:"Avanço físico"}),
  h.jsxs("div",{style:{fontSize:16,fontWeight:700,color:"var(--g600)",marginTop:2},children:["Previsto ",pc(p.previsto)," · Realizado ",pc(p.realizado)]}),
  h.jsxs("div",{style:{fontSize:14,fontWeight:800,marginTop:2,color:dv==null?"var(--g400)":dv<0?"var(--crit)":"#0F7B4B"},children:[pp(dv)," · status ",d10(p.statusDate)]})]})]})}
