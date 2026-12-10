/* ===== BTE · Relatório de avanço semanal (folha exportável PNG / PDF) ===== */
const BTE=(()=>{
const MES=["JAN","FEV","MAR","ABR","MAI","JUN","JUL","AGO","SET","OUT","NOV","DEZ"];
const mesL=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
const p2=n=>String(n).padStart(2,"0");
const T=s=>new Date(s).getTime();
const d10=s=>{if(!s)return"—";const e=new Date(s);return`${p2(e.getDate())}/${p2(e.getMonth()+1)}/${e.getFullYear()}`};
const ds=s=>{if(!s)return"—";const e=new Date(s);return`${p2(e.getDate())}/${p2(e.getMonth()+1)}/${String(e.getFullYear()).slice(2)}`};
const dm=s=>{const e=new Date(s);return`${p2(e.getDate())} ${mesL[e.getMonth()]}`};
const pc=v=>v==null?"—":`${Math.round(v)}%`;
const sgn=v=>v>0?"+":v<0?"−":"±";
const pp=v=>v==null?"—":`${sgn(Math.round(v))}${Math.abs(Math.round(v))} p.p.`;
const dd=(a,b)=>(!a||!b)?null:Math.round((T(a)-T(b))/864e5);
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const isoWeek=s=>{const d=new Date(s);const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const n=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-n);const y=new Date(Date.UTC(t.getUTCFullYear(),0,1));return{w:Math.ceil(((t-y)/864e5+1)/7),y:t.getUTCFullYear()}};
const rsum=list=>{let W=0,A=0;for(const t of list){const p=t.progress||{};if(!p.work)continue;W+=p.work;A+=p.actualWork!=null?p.actualWork:(p.realizado||0)*p.work/100}return W?100*A/W:null};
const wavg=(list,vk,wk)=>{let W=0,S=0;for(const t of list){const v=t.progress&&t.progress[vk],w=t.progress&&t.progress[wk];if(v==null||!w)continue;W+=w;S+=v*w}return W?S/W:null};
function groups(){const out=[];for(const u of["TAG","ATI"]){const tanks=kt.filter(t=>t.unit===u);if(!tanks.length)continue;out.push({unit:u,label:`${u} · ${tanks.length} tanques`,tanks,prev:wavg(tanks,"previsto","baselineWork"),real:rsum(tanks),start:tanks.map(t=>t.start).sort()[0],finish:tanks.map(t=>t.finish).sort().slice(-1)[0],bstart:tanks.map(t=>t.baselineStart).filter(Boolean).sort()[0],bfinish:tanks.map(t=>t.baselineFinish).filter(Boolean).sort().slice(-1)[0]})}return out}
function totals(){return{prev:wavg(kt,"previsto","baselineWork"),real:rsum(kt)}}
const C={navy:"#1A0572",lime:"#D2F51E",beige:"#F6F1E6",g50:"#F8F8F6",g100:"#EFEEEA",g200:"#E2E0DA",g300:"#C9C6BE",g400:"#A19D93",g500:"#77736A",g600:"#57534B",crit:"#D92D20",pre:"#A7A2CC",ink:"#1B1712",ok:"#0F7B4B"};
const SANS="Manrope, 'Segoe UI', Arial, sans-serif",MONO="'JetBrains Mono', Consolas, monospace";
