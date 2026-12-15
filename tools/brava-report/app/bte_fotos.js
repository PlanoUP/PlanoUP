const stCalc=()=>{const k=Math.min(innerWidth/1920,innerHeight/1080);return{k,x:(innerWidth-1920*k)/2,y:(innerHeight-1080*k)/2}};
function Stage({children}){const[s,setS]=V.useState(stCalc);V.useEffect(()=>{const r=()=>setS(stCalc());window.addEventListener("resize",r);return()=>window.removeEventListener("resize",r)},[]);
 return R8.createPortal(h.jsx("div",{style:{position:"fixed",inset:0,zIndex:10000,background:"#0D0838"},children:h.jsx("div",{style:{position:"absolute",left:s.x,top:s.y,width:1920,height:1080,transform:`scale(${s.k})`,transformOrigin:"0 0"},children})}),document.body)}
/* ---------- Registro fotográfico por tanque ----------
   No link (artefato): fotos compartilhadas — arquivos em `assets`, índice em `db` (coleção "fotos").
   Arquivo HTML aberto no computador: fotos guardadas no navegador (IndexedDB). */
const EMB=/*__FOTOS_EMB__*/[];
const META={};const mkey=(tag,ts)=>`${tag}_${ts}`;const MLK="bte-fotos-meta-v1";
function metaLocalLoad(){try{const o=JSON.parse(localStorage.getItem(MLK)||"{}");for(const k in o)META[k]=o[k]}catch(e){}}
async function metaSave(row,patch){const k=mkey(row.tag,row.ts),v={...(META[k]||{}),...patch};META[k]=v;
 if(FOTO.mode==="shared")await FOTO.db.doc("fotosmeta/"+k).set({tag:row.tag,ts:row.ts,caption:v.caption??row.caption??"",act:v.act??row.act??"",date:v.date??row.date??"",slot:v.slot??0});
 else{try{const o=JSON.parse(localStorage.getItem(MLK)||"{}");o[k]=v;localStorage.setItem(MLK,JSON.stringify(o))}catch(e){}}fotoEmit()}
const FOTO={mode:null,db:null,as:null,canAdd:!1,rows:[],ready:!1,msg:""};const fotoL=new Set();
const fotoEmit=()=>{for(const f of fotoL)try{f()}catch(e){}};
const idbOpen=()=>new Promise((ok,er)=>{const r=indexedDB.open("bte-fotos",1);r.onupgradeneeded=()=>r.result.createObjectStore("fotos",{keyPath:"id"});r.onsuccess=()=>ok(r.result);r.onerror=()=>er(r.error)});
const idbAll=async()=>{const d=await idbOpen();return new Promise((ok,er)=>{const q=d.transaction("fotos").objectStore("fotos").getAll();q.onsuccess=()=>ok(q.result||[]);q.onerror=()=>er(q.error)})};
const idbPut=async v=>{const d=await idbOpen();return new Promise((ok,er)=>{const t=d.transaction("fotos","readwrite");t.objectStore("fotos").put(v);t.oncomplete=ok;t.onerror=()=>er(t.error)})};
const idbDel=async id=>{const d=await idbOpen();return new Promise((ok,er)=>{const t=d.transaction("fotos","readwrite");t.objectStore("fotos").delete(id);t.oncomplete=ok;t.onerror=()=>er(t.error)})};
const urlCache=new Map();const blobUrl=(id,b)=>{if(!urlCache.has(id))urlCache.set(id,URL.createObjectURL(b));return urlCache.get(id)};
async function idbReload(){try{const all=await idbAll();FOTO.rows=all.map(r=>({id:r.id,tag:r.tag,caption:r.caption||"",act:r.act||"",date:r.date||"",ts:r.ts||0,slot:r.slot|0,src:blobUrl(r.id,r.blob)}))}catch(e){FOTO.msg="Não foi possível abrir o armazenamento de fotos deste navegador."}FOTO.ready=!0;fotoEmit()}
let fotoStarted=!1;
async function fotoInit(){if(fotoStarted)return;fotoStarted=!0;const c=window.claude;
 if(!c||typeof c.use!=="function"){FOTO.mode="local";FOTO.canAdd=typeof indexedDB!=="undefined";metaLocalLoad();await idbReload();return}
 const lim=p=>Promise.race([Promise.resolve(p).catch(()=>null),new Promise(r=>setTimeout(()=>r(null),8000))]);
 const[db,as]=await Promise.all([lim(c.use("db")),lim(c.use("assets"))]);
 if(!db){FOTO.mode="none";FOTO.ready=!0;fotoEmit();return}
 FOTO.mode="shared";FOTO.db=db;FOTO.as=as;FOTO.canAdd=!!as;fotoEmit();
 const tm=setTimeout(()=>{if(!FOTO.ready){FOTO.ready=!0;FOTO.msg="As fotos compartilhadas ainda não carregaram.";fotoEmit()}},10000);
 db.collection("fotosmeta").onSnapshot(s=>{for(const d of s.docs){const v=d.data()||{};META[d.id]={caption:String(v.caption||""),act:String(v.act||""),date:String(v.date||""),slot:+v.slot||0}}fotoEmit()},()=>{});
 db.collection("fotos").onSnapshot(s=>{FOTO.rows=s.docs.map(d=>{const v=d.data()||{};return{id:d.id,tag:String(v.tag||""),caption:String(v.caption||""),act:String(v.act||""),date:String(v.date||""),ts:+v.ts||0,slot:+v.slot||0,asset:String(v.asset||""),src:"/_blob/"+encodeURIComponent(String(v.asset||""))}});if(!s.metadata.fromCache){clearTimeout(tm);FOTO.msg=""}FOTO.ready=!0;fotoEmit()},e=>{clearTimeout(tm);FOTO.ready=!0;FOTO.msg="Não foi possível carregar as fotos compartilhadas.";fotoEmit()})}
async function shrink(file){const bmp=await createImageBitmap(file);const k=Math.min(1,2200/Math.max(bmp.width,bmp.height));const cv=document.createElement("canvas");cv.width=Math.round(bmp.width*k);cv.height=Math.round(bmp.height*k);cv.getContext("2d").drawImage(bmp,0,0,cv.width,cv.height);bmp.close&&bmp.close();return await new Promise(r=>cv.toBlob(r,"image/jpeg",.86))}
const dISO=t=>{const d=new Date(t);return`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`};
async function fotoAdd(tag,files,slot=0){let last=null;for(const f of files){if(!/^image\//.test(f.type))continue;const blob=await shrink(f);const date=dISO(f.lastModified||Date.now()),ts=Date.now();last=ts;
  if(FOTO.mode==="shared"){const up=await FOTO.as.upload(blob,{type:"image/jpeg"});await FOTO.db.collection("fotos").doc().set({tag,asset:up.id,caption:"",act:"",date,ts,slot})}
  else if(FOTO.mode==="local"){await idbPut({id:"f"+ts+Math.random().toString(36).slice(2,7),tag,blob,caption:"",date,ts,slot})}}
 if(FOTO.mode==="local")await idbReload();return last}
const fdeb={};function saveSoon(row,patch,k){clearTimeout(fdeb[k]);fdeb[k]=setTimeout(()=>{delete fdeb[k];fotoSave(row,patch).catch(()=>{})},500)}
async function fotoSave(row,patch){if(row.emb)return metaSave(row,patch);if(FOTO.mode==="shared")await FOTO.db.doc("fotos/"+row.id).update(patch);
 else if(FOTO.mode==="local"){const all=await idbAll();const r=all.find(x=>x.id===row.id);if(r){await idbPut({...r,...patch});await idbReload()}}}
async function fotoDel(row){if(FOTO.mode==="shared"){await FOTO.db.doc("fotos/"+row.id).delete();if(row.asset&&FOTO.as)try{await FOTO.as.delete(row.asset)}catch(e){}}
 else if(FOTO.mode==="local"){await idbDel(row.id);await idbReload()}}
const toDataURL=b=>new Promise((ok,er)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>er(r.error);r.readAsDataURL(b)});
async function fotoExport(){let rows=[];
 if(FOTO.mode==="local"){const all=await idbAll();for(const r of all)rows.push({tag:r.tag,caption:r.caption||"",act:r.act||"",date:r.date||"",ts:r.ts||0,data:await toDataURL(r.blob)})}
 else if(FOTO.mode==="shared"){for(const r of FOTO.rows){const b=await (await fetch(r.src)).blob();rows.push({tag:r.tag,caption:r.caption,act:r.act||"",date:r.date,ts:r.ts,data:await toDataURL(b)})}}
 const seen=new Set(rows.map(r=>r.tag+"|"+r.ts));for(const e of EMB)if(!seen.has(e.tag+"|"+e.ts)){const o=META[mkey(e.tag,e.ts)]||{};rows.push({...e,caption:o.caption??e.caption??"",act:o.act??e.act??"",date:o.date||e.date||""})}
 else{const r=rows.find(r=>r.tag===e.tag&&r.ts===e.ts),o=META[mkey(e.tag,e.ts)];if(r&&o){if(o.caption!=null)r.caption=o.caption;if(o.act!=null)r.act=o.act;if(o.date)r.date=o.date}}
 if(!rows.length)throw new Error("nenhuma foto para exportar");
 const pkg={tipo:"BRAVA Tank Experience · fotos",versao:1,exportado:new Date().toISOString(),total:rows.length,fotos:rows.sort((a,b)=>a.tag.localeCompare(b.tag)||a.ts-b.ts)};
 const d=new Date();await save(new Blob([JSON.stringify(pkg)],{type:"application/json"}),`BRAVA_fotos_tanques_${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}.json`);return rows.length}
function useFotos(tag){const[,f]=V.useState(0);V.useEffect(()=>{const h_=()=>f(x=>x+1);fotoL.add(h_);fotoInit();return()=>{fotoL.delete(h_)}},[]);
 const embT=EMB.filter(e=>e.tag===tag),embTs=new Set(embT.map(e=>e.ts));
 const own=FOTO.rows.filter(r=>r.tag===tag&&!embTs.has(r.ts)).sort((a,b)=>(b.date||"").localeCompare(a.date||"")||b.ts-a.ts).map(r=>({...r,own:!0}));
 const emb=embT.slice().sort((a,b)=>(b.date||"").localeCompare(a.date||"")||b.ts-a.ts).map(e=>{const o=META[mkey(e.tag,e.ts)]||{};return{id:"e"+e.ts,tag:e.tag,src:e.data,caption:o.caption??e.caption??"",act:o.act??e.act??"",date:o.date||e.date||"",ts:e.ts,fixed:!0,emb:!0}});
 const base=[{id:"main",src:Mt.tank(tag),caption:"Fotografia principal do equipamento",fixed:!0}];
 const gen=Mt.process.map((src,i)=>({id:"g"+i,src,caption:"Registro geral do processo (relatório semanal) — não específico deste tanque",fixed:!0,general:!0}));
 return{all:[...own,...emb,...base,...gen],own,emb,n:own.length+emb.length,mode:FOTO.mode,canAdd:FOTO.canAdd,ready:FOTO.ready,msg:FOTO.msg}}
const dBR=s=>{if(!s)return"";const[y,m,d]=s.split("-");return`${d}/${m}/${y}`};
function actsOf(tag){const nodes=Object.values(so[tag]||{}).filter(n=>!n.summary&&n.active&&n.id>0);const st=T(vt.statusDate),win=45*864e5;
 const score=n=>{const a=T(n.start),b=T(n.finish);return(a<=st&&b>=st-win)?0:Math.abs(a-st)};return nodes.sort((x,y)=>score(x)-score(y)).map(n=>`${n.id} · ${n.name}`)}
function Gallery({tag,onClose,start=0}){const F=useFotos(tag);const[i,setI]=V.useState(start);const[busy,setBusy]=V.useState("");const inp=V.useRef(null);
 const n=F.all.length,cur=F.all[Math.min(i,n-1)]||F.all[0];const editable=cur&&(cur.own||cur.emb)&&(F.mode==="local"||F.canAdd);const deletable=cur&&cur.own&&(F.mode==="local"||F.canAdd);
 V.useEffect(()=>{const kd=e=>{const tg=e.target&&e.target.tagName;if(tg==="TEXTAREA"||tg==="INPUT")return;e.stopPropagation();if(e.key==="Escape"){e.preventDefault();onClose()}else if(e.key==="ArrowRight"){e.preventDefault();setI(x=>(x+1)%Math.max(1,F.all.length))}else if(e.key==="ArrowLeft"){e.preventDefault();setI(x=>(x-1+Math.max(1,F.all.length))%Math.max(1,F.all.length))}};
  window.addEventListener("keydown",kd,!0);return()=>window.removeEventListener("keydown",kd,!0)},[onClose,F.all.length]);
 const add=async e=>{const fs=Array.from(e.target.files||[]);e.target.value="";if(!fs.length)return;setBusy(`Enviando ${fs.length} foto(s)…`);try{await fotoAdd(tag,fs);setI(0);setBusy("")}catch(err){console.error(err);setBusy("Falha ao adicionar: "+(err&&(err.message||err.code)||"erro"))}};
 const del=async()=>{if(!cur||!cur.own)return;setBusy("Excluindo…");try{await fotoDel(cur);setI(0);setBusy("")}catch(err){setBusy("Falha ao excluir: "+(err&&(err.message||err.code)||"erro"))}};
 const btn={border:"1.5px solid rgba(255,255,255,.5)",background:"rgba(255,255,255,.08)",color:"#fff",borderRadius:12,padding:"10px 16px",fontFamily:"var(--sans)",fontSize:15,fontWeight:800,cursor:"pointer"};
 const arrow=d=>({position:"absolute",top:"50%",[d<0?"left":"right"]:14,transform:"translateY(-50%)",width:56,height:56,borderRadius:28,border:"none",background:"rgba(255,255,255,.9)",color:"var(--navy)",fontSize:28,fontWeight:800,cursor:"pointer"});
 const note=F.mode==="shared"?(F.canAdd?"Fotos compartilhadas: quem abrir o link vê o que você adicionar.":"Fotos compartilhadas pela equipe de planejamento."):F.mode==="local"?"Arquivo local: as fotos ficam salvas neste navegador/computador. Para todos verem, adicione pelo link da apresentação.":F.mode==="none"?"Entre na sua conta Claude para ver as fotos compartilhadas.":"Carregando…";
 return h.jsx(Stage,{children:h.jsxs("div",{onClick:stopK,onMouseDown:stopK,onPointerDown:stopK,onWheel:stopK,onKeyDown:stopK,style:{position:"absolute",left:0,top:0,width:1920,height:1080,color:"#fff",fontFamily:"var(--sans)"},children:[
  h.jsxs("div",{style:{position:"absolute",left:96,right:96,top:30,display:"flex",alignItems:"center",justifyContent:"space-between"},children:[
   h.jsxs("div",{style:{display:"flex",alignItems:"baseline",gap:18},children:[h.jsx("span",{style:{fontFamily:"var(--mono)",fontSize:40,fontWeight:700},children:tag}),h.jsx("span",{style:{fontSize:22,fontWeight:800,color:"var(--lime)"},children:"Registro fotográfico"}),h.jsx("span",{style:{fontSize:17,fontWeight:600,color:"#C9C4EE"},children:`${F.n} foto${F.n===1?"":"s"} do tanque · ${n} no total`})]}),
   h.jsxs("div",{style:{display:"flex",gap:12,alignItems:"center"},children:[busy&&h.jsx("span",{style:{fontSize:15,fontWeight:700,color:"#FFD7D2"},children:busy}),
    (FOTO.rows.length>0||EMB.length>0)&&h.jsx("button",{onClick:async()=>{setBusy("Preparando o pacote de fotos…");try{const k=await fotoExport();setBusy(`Pacote com ${k} foto(s) exportado.`)}catch(err){setBusy("Falha ao exportar: "+(err&&(err.message||err.code)||"erro"))}},style:btn,title:"Gera um arquivo .json com as fotos, legendas e datas de todos os tanques",children:"⤓ Exportar fotos"},"exp"),
    (F.canAdd)&&h.jsx("button",{onClick:()=>inp.current&&inp.current.click(),style:{...btn,background:"var(--lime)",color:"var(--navy)",border:"none"},children:"+ Adicionar fotos"}),
    h.jsx("input",{ref:inp,type:"file",accept:"image/*",multiple:!0,onChange:add,style:{display:"none"}}),
    h.jsx("button",{onClick:onClose,style:{...btn,width:48,padding:0,height:46,fontSize:24},children:"×"})]})]}),
  h.jsxs("div",{style:{position:"absolute",left:96,top:110,width:1300,height:740,borderRadius:18,background:"#0B0730",overflow:"hidden",display:"grid",placeItems:"center"},children:[
   cur&&h.jsx("img",{src:cur.src,alt:cur.caption||tag,style:{maxWidth:"100%",maxHeight:"100%",objectFit:"contain"}},cur.id),
   n>1&&h.jsx("button",{onClick:()=>setI((i-1+n)%n),style:arrow(-1),children:"‹"}),n>1&&h.jsx("button",{onClick:()=>setI((i+1)%n),style:arrow(1),children:"›"}),
   h.jsx("span",{style:{position:"absolute",left:16,bottom:14,background:"rgba(0,0,0,.55)",borderRadius:8,padding:"4px 10px",fontSize:14,fontWeight:700},children:`${Math.min(i,n-1)+1} / ${n}`})]}),
  h.jsxs("div",{style:{position:"absolute",left:1430,right:96,top:110,height:740,display:"flex",flexDirection:"column",gap:14},children:[
   h.jsx("div",{style:{fontSize:13,fontWeight:800,letterSpacing:".12em",color:"#C9C4EE"},children:cur&&(cur.own||cur.emb)?"FOTO DO TANQUE":cur&&cur.general?"REGISTRO GERAL":"FOTO PRINCIPAL"}),
   editable&&h.jsxs("label",{style:{display:"flex",flexDirection:"column",gap:6,fontSize:14,fontWeight:800,color:"#C9C4EE"},children:["ATIVIDADE (cronograma)",h.jsx("input",{list:"acts-"+tag.replace(/\W/g,""),defaultValue:cur.act,onChange:e=>saveSoon(cur,{act:e.target.value},"a"+cur.tag+cur.ts),placeholder:"Digite para buscar a atividade do MPP",onBlur:e=>{const v=e.target.value;if(v!==cur.act)fotoSave(cur,{act:v}).catch(()=>setBusy("Falha ao salvar a atividade"))},style:{fontSize:16,padding:"9px 10px",borderRadius:10,border:"1.5px solid rgba(255,255,255,.35)",background:"rgba(255,255,255,.06)",color:"#fff",fontFamily:"var(--sans)",outline:"none"}},cur.id+"a"),
    h.jsx("datalist",{id:"acts-"+tag.replace(/\W/g,""),children:actsOf(tag).map(a=>h.jsx("option",{value:a},a))})]}),
   !editable&&cur&&cur.act&&h.jsx("div",{style:{fontSize:17,fontWeight:800,color:"var(--lime)",lineHeight:1.35},children:cur.act}),
   editable?h.jsx("textarea",{defaultValue:cur.caption,onChange:e=>saveSoon(cur,{caption:e.target.value},"c"+cur.tag+cur.ts),placeholder:"Descritivo da foto (ex.: andaime montado no costado — lado norte)",rows:4,onBlur:e=>{const v=e.target.value;if(v!==cur.caption)fotoSave(cur,{caption:v}).catch(()=>setBusy("Falha ao salvar a legenda"))},style:{width:"100%",boxSizing:"border-box",resize:"none",borderRadius:12,border:"1.5px solid rgba(255,255,255,.35)",background:"rgba(255,255,255,.06)",color:"#fff",padding:"10px 12px",fontFamily:"var(--sans)",fontSize:17,lineHeight:1.4,outline:"none"}},cur.id+"c")
    :h.jsx("div",{style:{fontSize:18,fontWeight:600,lineHeight:1.45},children:cur?(cur.caption||"Sem legenda"):""}),
   editable?h.jsxs("label",{style:{fontSize:15,fontWeight:700,color:"#C9C4EE",display:"flex",gap:10,alignItems:"center"},children:["Data",h.jsx("input",{type:"date",defaultValue:cur.date,onChange:e=>fotoSave(cur,{date:e.target.value}).catch(()=>setBusy("Falha ao salvar a data")),style:{fontSize:16,padding:"6px 8px",borderRadius:8,border:"none",fontFamily:"var(--sans)"}},cur.id+"d")]})
    :(cur&&cur.date?h.jsx("div",{style:{fontSize:16,fontWeight:700,color:"#C9C4EE"},children:"Data: "+dBR(cur.date)}):null),
   deletable&&h.jsx("button",{onClick:del,style:{...btn,alignSelf:"flex-start",borderColor:"#FF8A80",color:"#FFB4AC"},children:"Excluir esta foto"}),
   h.jsx("div",{style:{flex:1}}),
   F.n===0&&F.canAdd&&h.jsx("div",{style:{fontSize:16,fontWeight:600,lineHeight:1.45,color:"#E4E0FA",background:"rgba(210,245,30,.12)",borderRadius:12,padding:"12px 14px"},children:"Este tanque ainda não tem fotos próprias. Use “+ Adicionar fotos” para montar o registro fotográfico (as fotos são reduzidas para ~2200 px)."}),
   h.jsx("div",{style:{fontSize:14,fontWeight:600,lineHeight:1.45,color:"#C9C4EE"},children:note}),F.msg&&h.jsx("div",{style:{fontSize:14,fontWeight:700,color:"#FFD7D2"},children:F.msg})]}),
  h.jsx("div",{style:{position:"absolute",left:96,right:96,top:876,height:120,display:"flex",gap:10,overflowX:"auto",paddingBottom:6},children:F.all.map((p,k)=>h.jsx("button",{onClick:()=>setI(k),title:p.caption,style:{flex:"none",width:160,height:108,padding:0,borderRadius:10,overflow:"hidden",cursor:"pointer",border:k===i?"3px solid var(--lime)":"2px solid rgba(255,255,255,.18)",background:"#000",opacity:p.general&&k!==i?.6:1},children:h.jsx("img",{src:p.src,alt:"",loading:"lazy",style:{width:"100%",height:"100%",objectFit:"cover"}})},p.id))})]})})}
function PhotoCard({tag}){const F=useFotos(tag);const[open,setOpen]=V.useState(null);const pics=F.all.filter(p=>!p.general);const cover=pics[0],side=[pics[1],pics[2]];const extra=Math.max(0,F.n-2);
 const cell=(p,st)=>h.jsx("div",{style:{minHeight:0,minWidth:0,...st,borderRadius:10,overflow:"hidden",background:"var(--g100)",position:st.position||"relative"},children:p?h.jsx("img",{src:p.src,alt:"",style:{width:"100%",height:"100%",objectFit:"cover"}}):h.jsx("div",{style:{width:"100%",height:"100%",display:"grid",placeItems:"center",color:"var(--g400)",fontSize:22,fontWeight:800},children:"+"})});
 return h.jsxs("div",{className:"panel",onMouseDown:stopK,onClick:e=>{e.stopPropagation();setOpen(0)},title:"Abrir o registro fotográfico",style:{padding:10,display:"grid",gridTemplateColumns:"1.55fr 1fr",gridTemplateRows:"repeat(2,minmax(0,1fr))",gap:8,cursor:"zoom-in",position:"relative",height:162,boxSizing:"border-box"},children:[
  cell(cover,{gridRow:"1 / span 2"}),cell(side[0],{}),
  h.jsxs("div",{style:{position:"relative",borderRadius:10,overflow:"hidden"},children:[cell(side[1],{position:"absolute",inset:0}),extra>0&&h.jsx("div",{style:{position:"absolute",inset:0,background:"rgba(26,5,114,.62)",display:"grid",placeItems:"center",color:"#fff",fontSize:20,fontWeight:800},children:`+${extra}`})]}),
  h.jsxs("div",{style:{position:"absolute",left:18,bottom:18,background:"rgba(26,5,114,.88)",color:"#fff",borderRadius:9,padding:"5px 10px",fontSize:13.5,fontWeight:800,pointerEvents:"none"},children:[F.n?`${F.n} foto${F.n===1?"":"s"} · abrir galeria`:"Registro fotográfico"]}),
  open!=null&&h.jsx(Gallery,{tag,start:open,onClose:()=>setOpen(null)})]})}

/* ---------- 8 espaços de foto por tanque ---------- */
const NSLOT=8;
function tankPhotos(tag){const embT=EMB.filter(e=>e.tag===tag),embTs=new Set(embT.map(e=>e.ts));
 const own=FOTO.rows.filter(r=>r.tag===tag&&!embTs.has(r.ts)).map(r=>({...r,own:!0}));
 const emb=embT.map(e=>{const o=META[mkey(e.tag,e.ts)]||{};return{id:"e"+e.ts,tag:e.tag,src:e.data,caption:o.caption??e.caption??"",act:o.act??e.act??"",date:o.date||e.date||"",ts:e.ts,slot:o.slot??e.slot??0,emb:!0}});
 return[...own,...emb]}
function slotsOf(list){const S=Array(NSLOT).fill(null),has=p=>(p.act||p.caption)?1:0;
 const fixed=list.filter(p=>p.slot>=1&&p.slot<=NSLOT).sort((a,b)=>a.ts-b.ts);for(const p of fixed)S[p.slot-1]=p;
 const placed=new Set(S.filter(Boolean).map(p=>p.id||p.ts));
 const free=list.filter(p=>!(p.slot>=1&&p.slot<=NSLOT)&&p.slot!==-1&&!placed.has(p.id||p.ts)).sort((a,b)=>has(b)-has(a)||(b.date||"").localeCompare(a.date||"")||b.ts-a.ts);
 for(const p of free){const i=S.indexOf(null);if(i<0)break;S[i]=p}return S}
const slotSet=(row,slot)=>fotoSave(row,{slot});
