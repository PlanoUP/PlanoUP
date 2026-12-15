function StatusPill({t,big}){const s=sitOf(t.finish,t.baselineFinish);return h.jsx("span",{style:{display:"inline-block",padding:big?"7px 14px":"4px 10px",borderRadius:999,background:s.bg,color:s.c,fontSize:big?16:13,fontWeight:800,letterSpacing:".03em",whiteSpace:"nowrap"},children:s.l})}
function Phase({t}){const f=(t.fields||{}).faseAtual;return f?h.jsx("div",{style:{fontSize:16,fontWeight:700,color:"var(--navy)",lineHeight:1.3},children:f}):h.jsx("span",{className:"pending",children:"Aguardando dados"})}
function SheetStatus({t}){const v=dd(t.finish,t.baselineFinish);return h.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:6,alignItems:"flex-start"},children:[h.jsx(StatusPill,{t}),h.jsx("span",{style:{fontSize:13,fontWeight:600,color:"var(--g500)"},children:v==null?"sem linha de base":`término ${d10(t.finish)} × LB ${d10(t.baselineFinish)}`})]})}
const stopK=e=>e.stopPropagation();
function Editor({obs,setObs}){const up=(k,v)=>{const n={general:obs.general,tanks:{...obs.tanks}};if(k==="general")n.general=v;else n.tanks[k]=v;obsSet(n);setObs(n)};
 const ta={width:"100%",boxSizing:"border-box",resize:"none",border:"1.5px solid var(--g200)",borderRadius:10,padding:"8px 10px",fontFamily:"var(--sans)",fontSize:14.5,lineHeight:1.35,color:"var(--ink, #1B1712)",background:"#fff",outline:"none"};
 return h.jsxs("div",{onKeyDown:stopK,onKeyUp:stopK,onMouseDown:stopK,onClick:stopK,onWheel:stopK,onPointerDown:stopK,style:{position:"absolute",left:1279,right:96,top:205,bottom:96,display:"flex",flexDirection:"column",gap:10},children:[
  h.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"baseline"},children:[h.jsx("div",{style:{fontSize:14,fontWeight:800,letterSpacing:".12em",color:"var(--g500)"},children:"OBSERVAÇÕES · EDITÁVEIS"}),
   h.jsx("button",{onClick:()=>{const n=obsReset();setObs({...n,tanks:{...n.tanks}})},style:{border:"none",background:"none",color:"var(--navy)",fontWeight:800,fontSize:13.5,cursor:"pointer",textDecoration:"underline",padding:0},children:"restaurar texto automático"})]}),
  h.jsxs("div",{style:{flex:1,overflowY:"auto",display:"flex",flexDirection:"column",gap:10,paddingRight:4},children:[
   ...kt.map(t=>h.jsxs("label",{style:{display:"block"},children:[h.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4},children:[h.jsx("span",{style:{fontFamily:"var(--mono)",fontSize:16,fontWeight:700,color:"var(--navy)"},children:t.tag}),h.jsx(StatusPill,{t})]}),
    h.jsx("textarea",{rows:2,value:obs.tanks[t.tag]||"",placeholder:"Observação deste tanque (sai no report)",onChange:e=>up(t.tag,e.target.value),style:ta})]},t.tag)),
   h.jsxs("label",{style:{display:"block"},children:[h.jsx("div",{style:{fontSize:14,fontWeight:800,color:"var(--navy)",margin:"4px 0"},children:"Observações gerais"}),
    h.jsx("textarea",{rows:4,value:obs.general||"",placeholder:"Pontos de atenção, decisões, pendências…",onChange:e=>up("general",e.target.value),style:ta})]})]}),
  h.jsx("div",{style:{fontSize:12.5,fontWeight:600,color:"var(--g500)",lineHeight:1.35},children:"O texto fica salvo neste navegador e entra no PNG/PDF exportado. Para outra pessoa ver o texto, envie o arquivo exportado."})]})}
function ReportView({onClose}){const svg=V.useMemo(()=>sheet({obs:getObs()}).svg,[]);
 V.useEffect(()=>{const kd=e=>{e.stopPropagation();if(e.key==="Escape"){e.preventDefault();onClose()}};window.addEventListener("keydown",kd,!0);window.addEventListener("keyup",stopK,!0);return()=>{window.removeEventListener("keydown",kd,!0);window.removeEventListener("keyup",stopK,!0)}},[onClose]);
 const sc=Math.min(1780/W0,900/H0),w=W0*sc,hh=H0*sc;
 return h.jsxs("div",{onClick:e=>{e.stopPropagation();onClose()},onMouseDown:stopK,onPointerDown:stopK,onWheel:stopK,style:{position:"fixed",left:0,top:0,width:1920,height:1080,zIndex:9999,background:"rgba(16,8,60,.78)",backdropFilter:"blur(3px)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"flex-start",paddingTop:22,boxSizing:"border-box",gap:12,cursor:"zoom-out"},children:[
  h.jsxs("div",{onClick:stopK,style:{width:w,display:"flex",justifyContent:"space-between",alignItems:"center",cursor:"default"},children:[
   h.jsxs("div",{style:{color:"#fff",fontSize:20,fontWeight:800},children:["Report semanal · status ",d10(vt.statusDate),h.jsx("span",{style:{fontSize:14,fontWeight:600,color:"#D9D5F0",marginLeft:14},children:"observações editáveis no slide Avanço Semanal · Esc para fechar"})]}),
   h.jsxs("div",{style:{display:"flex",gap:10,alignItems:"center",background:"#fff",borderRadius:14,padding:"6px 8px 6px 14px"},children:[h.jsx(Buttons,{inModal:!0}),h.jsx("button",{onClick:e=>{e.stopPropagation();onClose()},style:{border:"none",background:"var(--g100)",borderRadius:10,width:42,height:42,fontSize:22,fontWeight:800,color:"var(--navy)",cursor:"pointer"},children:"×"})]})]}),
  h.jsx("div",{onClick:stopK,style:{width:w,height:hh,borderRadius:14,overflow:"hidden",background:"#fff",boxShadow:"0 30px 80px rgba(0,0,0,.45)",cursor:"default"},dangerouslySetInnerHTML:{__html:svg.replace(/width="1680" height="1188"/,`width="${w}" height="${hh}"`)}})]})}
function ReportSlide(){const svg=V.useMemo(()=>sheet({obs:getObs()}).svg,[]);const sc=960/H0,w=W0*sc,hh=H0*sc;const wk=isoWeek(vt.statusDate);
 return h.jsxs("div",{style:{position:"absolute",inset:0,background:"linear-gradient(180deg,#fff 0%, var(--beige) 100%)"},children:[
  h.jsx("div",{style:{position:"absolute",left:60,top:30,width:w,height:hh,borderRadius:14,overflow:"hidden",boxShadow:"0 24px 60px rgba(26,5,114,.18)",background:"#fff"},dangerouslySetInnerHTML:{__html:svg.replace(/width="1680" height="1188"/,`width="${w}" height="${hh}"`)}}),
  h.jsxs("div",{style:{position:"absolute",left:60+w+36,right:48,top:48,display:"flex",flexDirection:"column",gap:18},children:[
   h.jsx("div",{style:{fontSize:13,fontWeight:800,letterSpacing:".14em",color:"var(--g500)"},children:`BOLETIM SEMANAL · PÁGINA 2 DE ${3+2*kt.length}`}),
   h.jsx("div",{style:{fontSize:30,fontWeight:800,color:"var(--navy)",lineHeight:1.1},children:"Report semanal"}),
   h.jsx("div",{style:{fontSize:15,fontWeight:600,color:"var(--g600)",lineHeight:1.4},children:`Semana ${wk.w}/${wk.y} · status ${d10(vt.statusDate)}`}),
   h.jsx(Buttons,{col:!0}),
   h.jsx("div",{style:{height:1,background:"var(--g200)",margin:"4px 0"}}),
   h.jsx("div",{style:{fontSize:13,fontWeight:800,letterSpacing:".14em",color:"var(--g500)"},children:"PARA ENVIO POR E-MAIL"}),
   h.jsx(FullButton,{}),
   h.jsx("div",{style:{fontSize:13.5,fontWeight:600,color:"var(--g500)",lineHeight:1.45},children:"Capa, report, curva S e, para cada tanque, a página de detalhe e o registro fotográfico com a atividade e o descritivo de cada foto. Observações editáveis no slide “Observações do planejamento”."})]})]})}
function Slide(){const[obs,setObs]=V.useState(()=>{const o=getObs();return{general:o.general,tanks:{...o.tanks}}});const s=V.useMemo(()=>sheet({obs}).svg,[obs]);const sc=1135/W0;const[view,setView]=V.useState(!1);
 return h.jsxs("div",{style:{position:"absolute",inset:0,background:"linear-gradient(180deg,#fff 0%, var(--beige) 100%)"},children:[h.jsx(Ln,{eyebrow:"Boletim semanal · Observações",title:"Observações do planejamento",right:h.jsx(Buttons,{})}),
  h.jsx("div",{title:"Clique para ampliar",onMouseDown:stopK,onClick:e=>{e.stopPropagation();setView(!0)},style:{position:"absolute",left:96,top:205,width:W0*sc,height:H0*sc,borderRadius:14,overflow:"hidden",boxShadow:"0 24px 60px rgba(26,5,114,.18)",background:"#fff",cursor:"zoom-in"},dangerouslySetInnerHTML:{__html:s.replace(/width="1680" height="1188"/,`width="${W0*sc}" height="${H0*sc}"`)}}),
  h.jsx(Editor,{obs,setObs}),view&&h.jsx(ReportView,{onClose:()=>setView(!1)}),
  h.jsx(jc,{})]})}
/* ---------- Curva S da carteira ---------- */
const SC=/*__SCURVE__*/null;
function SCurve(){const[sel,setSel]=V.useState("all");if(!SC)return null;
 const W=1240,H=560,L=70,R=20,Tp=20,B=46,pts=SC.points,t0=T(pts[0].d),t1=T(pts[pts.length-1].d);
 const X=s=>L+(T(s)-t0)/(t1-t0)*(W-L-R),Y=v=>Tp+(1-v/100)*(H-Tp-B);
 const path=k=>pts.map((p,i)=>`${i?"L":"M"}${X(p.d).toFixed(1)},${Y(p[k]).toFixed(1)}`).join("");
 const st=SC.status,sx=X(st),months=[];{let d=new Date(t0);d=new Date(d.getFullYear(),d.getMonth()+1,1);while(d.getTime()<=t1){months.push(d);d=new Date(d.getFullYear(),d.getMonth()+1,1)}}
 const ser=[["all","Carteira","var(--navy)",5],["ATI","ATI","#5B4BB7",2.5],["TAG","TAG","#9AB800",2.5]];
 const pv=SC.prev[sel],rv=SC.real[sel],dv=rv-pv;
 return h.jsxs("div",{style:{position:"absolute",inset:0},children:[h.jsx(Ln,{eyebrow:"Capítulo 05 · Gestão",title:"Curva S — previsto × realizado",sub:`Previsto acumulado dos Boletins 01 – Curva S (LB0) ponderado pelo Hh de cada tanque · realizado na data de status ${d10(st)}.`}),
  h.jsx("svg",{style:{position:"absolute",left:96,top:250},width:W,height:H,viewBox:`0 0 ${W} ${H}`,children:h.jsxs("g",{children:[
   ...[0,25,50,75,100].map(v=>h.jsxs("g",{children:[h.jsx("line",{x1:L,x2:W-R,y1:Y(v),y2:Y(v),stroke:"var(--g200)"}),h.jsx("text",{x:L-12,y:Y(v)+5,textAnchor:"end",fontSize:14,fontWeight:700,fill:"var(--g500)",children:v+"%"})]},v)),
   ...months.map((d,i)=>h.jsxs("g",{children:[d.getMonth()===0&&h.jsx("line",{x1:X(d),x2:X(d),y1:Tp,y2:H-B,stroke:"var(--g300)"}),(d.getMonth()%3===0)&&h.jsx("text",{x:X(d),y:H-B+22,textAnchor:"middle",fontSize:13,fontWeight:d.getMonth()===0?800:600,fill:d.getMonth()===0?"var(--navy)":"var(--g500)",children:d.getMonth()===0?String(d.getFullYear()):MES[d.getMonth()]})]},i)),
   ...ser.map(([k,l,c,w])=>h.jsx("path",{d:path(k),fill:"none",stroke:c,strokeWidth:k===sel?w+1.5:w,opacity:sel===k||k==="all"?1:.45,strokeLinejoin:"round"},k)),
   h.jsx("line",{x1:sx,x2:sx,y1:Tp,y2:H-B,stroke:"var(--crit)",strokeWidth:2,strokeDasharray:"6 5"}),
   h.jsx("text",{x:sx,y:Tp-4,textAnchor:"middle",fontSize:13,fontWeight:800,fill:"var(--crit)",children:"status "+ds(st)}),
   h.jsx("circle",{cx:sx,cy:Y(pv),r:8,fill:"#fff",stroke:"var(--g600)",strokeWidth:3}),
   h.jsx("circle",{cx:sx,cy:Y(rv),r:10,fill:"var(--navy)",stroke:"#fff",strokeWidth:3}),
   h.jsx("text",{x:sx-16,y:Y(pv)-12,textAnchor:"end",fontSize:15,fontWeight:800,fill:"var(--g600)",children:`previsto ${pc(pv)}`}),
   h.jsx("text",{x:sx+16,y:Y(rv)+(rv<pv?22:-10),fontSize:15,fontWeight:800,fill:"var(--navy)",children:`realizado ${pc(rv)}`})]})}),
  h.jsxs("div",{onClick:stopK,onMouseDown:stopK,style:{position:"absolute",right:96,top:250,width:330,display:"flex",flexDirection:"column",gap:12},children:[
   ...ser.map(([k,l,c])=>{const p=SC.prev[k],r=SC.real[k],d=r-p;return h.jsxs("button",{onClick:()=>setSel(k),style:{textAlign:"left",cursor:"pointer",border:sel===k?"2px solid var(--navy)":"1.5px solid var(--g200)",borderRadius:14,background:"#fff",padding:"14px 18px",fontFamily:"var(--sans)"},children:[
    h.jsxs("div",{style:{display:"flex",alignItems:"center",gap:10},children:[h.jsx("i",{style:{width:28,height:6,borderRadius:3,background:c}}),h.jsx("span",{style:{fontSize:16,fontWeight:800,color:"var(--navy)"},children:l})]}),
    h.jsxs("div",{style:{display:"flex",alignItems:"baseline",gap:10,marginTop:6},children:[h.jsx("span",{style:{fontSize:32,fontWeight:800,color:"var(--navy)"},children:pc(r)}),h.jsxs("span",{style:{fontSize:15,fontWeight:700,color:"var(--g500)"},children:["prev. ",pc(p)]}),h.jsx("span",{style:{fontSize:15,fontWeight:800,color:d<0?"var(--crit)":"#0F7B4B"},children:pp(d)})]})]},k)}),
   h.jsx("div",{style:{fontSize:13.5,fontWeight:600,color:"var(--g500)",lineHeight:1.4},children:"Clique para destacar a curva. Realizado = % do trabalho concluído nos MPPs, com os mesmos pesos (Hh dos boletins)."})]}),
  h.jsx(jc,{})]})}
return{BolPage,pagesSvg,meta:()=>({statusDate:vt.statusDate,baselineDate:vt.baselineDate,week:isoWeek(vt.statusDate),tanks:kt.length}),sheet,notes,png,pdf,fullReport,FullButton,Buttons,Chip,SheetPanel,Slide,SCurve,StatusPill,Phase,SheetStatus,PhotoCard,Gallery,ReportSlide,ds,d10,groups,totals}})();
try{window.BTE=BTE;window.dispatchEvent(new Event('bte-ready'))}catch(e){}
