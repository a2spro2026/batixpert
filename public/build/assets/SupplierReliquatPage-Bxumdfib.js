import{u as ee,v as te,g as ae,r as o,a as q,j as e,R as se,X,F as le}from"./main-Z-v8sNAT.js";import{o as ie,d as re}from"./printDocument-DmhshNrg.js";import{u as ne,a as oe}from"./PageVisibility-CU99Otj3.js";import{M as de,a as ce}from"./MobileRecordCard-rZ4997WN.js";import{T as pe,t as C,d as F,c as ue,b as xe}from"./TableChrome-CKRmOhCn.js";import{P as me}from"./printer-Cln_NbYU.js";/* empty css            */const G={mois:"",supplier_id:"",client:""},A={count:0,total_montant_bon:0,total_reg:0,total_reliquat:0},k=["ID Fournisseur","Nom Fournisseur","ID Client","Nom Client","Total BA","Total Rég","Total Reliquat"];function v(a){return`${a.supplier_id}-${a.client_id||a.client}`}function r(a){return(Number(a)||0).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})}function ge(a){if(!a)return"";const[l,n]=a.split("-");return new Date(Number(l),Number(n)-1,1).toLocaleDateString("fr-FR",{month:"long",year:"numeric"})}function c(a){return String(a??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}const fe=`<svg viewBox="0 0 48 48" width="46" height="46" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e3a5f"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs>
<rect width="48" height="48" rx="10" fill="url(#g)"/>
<rect x="8" y="26" width="7" height="14" fill="#fff" opacity=".9"/><rect x="17" y="20" width="6" height="20" fill="#fff" opacity=".9"/>
<rect x="25" y="24" width="6" height="16" fill="#fff" opacity=".9"/><rect x="33" y="28" width="7" height="12" fill="#fff" opacity=".9"/>
<text x="24" y="17" text-anchor="middle" fill="#fff" font-family="Arial Black,Arial" font-size="11" font-weight="900">BX</text>
<circle cx="40" cy="40" r="5" fill="#f97316"/></svg>`;function be({rows:a,totals:l,filters:n}){const g=new Date,i=g.toLocaleDateString("fr-FR",{day:"2-digit",month:"long",year:"numeric"}),b=g.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}),j=a.map((p,h)=>`<tr>
        <td class="c muted">${h+1}</td>
        <td class="c">${c(p.supplier_id??"—")}</td>
        <td>${c(p.fournisseur||"—")}</td>
        <td class="c">${c(p.client_id??"—")}</td>
        <td>${c(p.client||"—")}</td>
        <td class="num ba">${r(p.total_ba)}</td>
        <td class="num reg">${r(p.total_reg)}</td>
        <td class="num rel">${r(p.reliquat)}</td>
    </tr>`).join("");return`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<title>Etat Reliquat Fournisseur — ${c(i)}</title>
<style>
@page{size:A4 landscape;margin:12mm 10mm 14mm;
  @bottom-left{content:"BatiXpert — Etat reliquat fournisseur";font:8px Arial,sans-serif;color:#94a3b8}
  @bottom-right{content:"Page " counter(page) " / " counter(pages);font:8px Arial,sans-serif;color:#94a3b8}}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html,body{margin:0;padding:0}
body{font-family:"Segoe UI",Arial,sans-serif;color:#1e293b;font-size:10.5px;background:#e2e8f0}
.sheet{width:297mm;min-height:210mm;margin:0 auto;padding:12mm 10mm 14mm;background:#fff;box-shadow:0 10px 40px rgba(15,23,42,.18)}
.header{display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:12px;border-bottom:3px solid #1e3a5f;position:relative}
.header:after{content:"";position:absolute;left:0;bottom:-3px;width:90px;height:3px;background:#f97316}
.brand{display:flex;align-items:center;gap:10px}
.brand-name{font-size:22px;font-weight:900;letter-spacing:.06em;color:#1e3a5f;line-height:1}
.brand-name b{color:#f97316}
.brand-tag{font-size:8.5px;color:#64748b;margin-top:4px;letter-spacing:.02em}
.doc{text-align:right}
.doc-title{font-size:15px;font-weight:800;color:#1e3a5f;text-transform:uppercase;letter-spacing:.08em}
.doc-sub{font-size:9px;color:#64748b;margin-top:3px}
.doc-meta{margin-top:8px;display:inline-grid;grid-template-columns:auto auto;gap:2px 10px;font-size:9px;text-align:left}
.doc-meta dt{color:#94a3b8;text-transform:uppercase;letter-spacing:.06em;font-size:8px;padding-top:1px}
.doc-meta dd{margin:0;font-weight:600;color:#334155}
.criteria{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0 12px}
.criterion{border:1px solid #e2e8f0;border-left:3px solid #1e3a5f;border-radius:6px;padding:6px 9px;background:#f8fafc}
.criterion label{display:block;font-size:7.5px;text-transform:uppercase;letter-spacing:.1em;color:#94a3b8;font-weight:700}
.criterion div{font-size:10.5px;font-weight:700;color:#1e293b;margin-top:2px}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px}
.kpi{border-radius:8px;padding:9px 10px;color:#fff}
.kpi label{display:block;font-size:7.5px;text-transform:uppercase;letter-spacing:.1em;opacity:.85;font-weight:700}
.kpi div{font-size:13px;font-weight:800;margin-top:3px;font-variant-numeric:tabular-nums}
.k1{background:#475569}.k2{background:#dc2626}.k3{background:#059669}.k4{background:#f97316}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
thead th{background:#1e3a5f;color:#fff;font-size:8px;text-transform:uppercase;letter-spacing:.08em;font-weight:700;padding:7px 6px;text-align:left;border:1px solid #1e3a5f}
thead th.num,thead th.c{text-align:center}
tbody td{padding:6px;border-bottom:1px solid #e2e8f0;border-left:1px solid #f1f5f9;border-right:1px solid #f1f5f9}
tbody tr:nth-child(even) td{background:#f8fafc}
tbody tr{page-break-inside:avoid}
td.c{text-align:center}td.num{text-align:right;white-space:nowrap;font-weight:700}
td.ba{color:#dc2626}td.reg{color:#059669}
td.rel{color:#f97316;font-weight:900;text-shadow:0 0 8px rgba(249,115,22,.45)}
td.muted{color:#94a3b8}
tfoot td{background:#0f172a;color:#fff;font-weight:800;padding:8px 6px;font-size:10.5px}
tfoot td.label{text-align:right;text-transform:uppercase;letter-spacing:.08em;font-size:8.5px}
tfoot td.ba{color:#fecaca;background:#7f1d1d}
tfoot td.reg{color:#a7f3d0;background:#064e3b}
tfoot td.hl{background:#ea580c;color:#fff}
.empty{text-align:center;padding:28px;color:#94a3b8;font-style:italic}
.note{margin-top:10px;font-size:8.5px;color:#64748b;line-height:1.5}
.signatures{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:28px;page-break-inside:avoid}
.sign{border:1px dashed #cbd5e1;border-radius:6px;height:70px;padding:6px 9px}
.sign label{font-size:8px;text-transform:uppercase;letter-spacing:.1em;color:#64748b;font-weight:700}
.footer{margin-top:18px;padding-top:8px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;font-size:8px;color:#94a3b8}
@media print{
  body{background:#fff}
  .sheet{width:auto;min-height:0;margin:0;padding:0;box-shadow:none}
  .footer{display:none}
}
</style></head><body>
<div class="sheet">
  <div class="header">
    <div class="brand">${fe}
      <div>
        <div class="brand-name">BATI<b>XPERT</b></div>
        <div class="brand-tag">Construisons l'avenir avec une gestion intelligente</div>
      </div>
    </div>
    <div class="doc">
      <div class="doc-title">Etat Reliquat Fournisseur</div>
      <div class="doc-sub">Totaux BA / règlements / reliquat par fournisseur et client</div>
      <dl class="doc-meta">
        <dt>Édité le</dt><dd>${c(i)} à ${c(b)}</dd>
        ${n.editedBy?`<dt>Édité par</dt><dd>${c(n.editedBy)}</dd>`:""}
      </dl>
    </div>
  </div>

  <div class="criteria">
    <div class="criterion"><label>Période</label><div>${c(n.mois?ge(n.mois):"Tous les mois")}</div></div>
    <div class="criterion"><label>Fournisseur</label><div>${c(n.supplierName||"Tous les fournisseurs")}</div></div>
    <div class="criterion"><label>Client</label><div>${c(n.client||"Tous les clients")}</div></div>
  </div>

  <div class="kpis">
    <div class="kpi k1"><label>Lignes</label><div>${l.count}</div></div>
    <div class="kpi k2"><label>Total BA</label><div>${r(l.total_montant_bon)}</div></div>
    <div class="kpi k3"><label>Total Rég</label><div>${r(l.total_reg)}</div></div>
    <div class="kpi k4"><label>Total Reliquat</label><div>${r(l.total_reliquat)}</div></div>
  </div>

  <table>
    <thead><tr>
      <th class="c" style="width:26px">#</th>
      ${k.map((p,h)=>`<th class="${h>=4?"num":h===0||h===2?"c":""}">${p}</th>`).join("")}
    </tr></thead>
    <tbody>${j||`<tr><td colspan="${k.length+1}" class="empty">Aucun reliquat pour ces critères</td></tr>`}</tbody>
    ${a.length?`<tfoot><tr>
      <td colspan="5" class="label">Total — ${l.count} ligne(s)</td>
      <td class="num ba">${r(l.total_montant_bon)}</td>
      <td class="num reg">${r(l.total_reg)}</td>
      <td class="num hl">${r(l.total_reliquat)}</td>
    </tr></tfoot>`:""}
  </table>

  <p class="note">Total BA : somme des bons d'achat avec reliquat. Total Rég : règlements effectifs (hors impayés / dévalidés / reportés). Total Reliquat : Total Rég − Total BA.</p>

  <div class="signatures">
    <div class="sign"><label>Établi par</label></div>
    <div class="sign"><label>Visa comptabilité</label></div>
    <div class="sign"><label>Visa direction</label></div>
  </div>

  <div class="footer">
    <span>BatiXpert — Etat reliquat fournisseur</span>
    <span>Édité le ${c(i)} à ${c(b)}</span>
  </div>
</div>
</body></html>`}function H(a){return{title:"Etat reliquat fournisseur",filename:`etat-reliquat-${a.mois||new Date().toISOString().slice(0,10)}`}}const he="batixpert_supplier_releve_bootstrap";function ve(a,l){const n={supplier_id:a.supplier_id?String(a.supplier_id):"",client_id:a.client_id?String(a.client_id):"",client_livres:a.client&&a.client!=="—"?[a.client]:[],date_from:"",date_to:""};if(l&&/^\d{4}-\d{2}$/.test(l)){const[g,i]=l.split("-").map(Number),b=new Date(g,i,0).getDate();n.date_from=`${l}-01`,n.date_to=`${l}-${String(b).padStart(2,"0")}`}return n}function ye(a){const l=new URLSearchParams;a.supplier_id&&l.set("supplier_id",a.supplier_id),a.client_id&&l.set("client_id",a.client_id),(a.client_livres||[]).forEach(g=>l.append("client_livres",g)),a.date_from&&l.set("date_from",a.date_from),a.date_to&&l.set("date_to",a.date_to);const n=l.toString();return n?`/fournisseurs/releve-compte?${n}`:"/fournisseurs/releve-compte"}function Te(){const a=ne({actions:!0,kpi:!1,filters:!0}),l=ee(),n=te(),{user:g}=ae(),[i,b]=o.useState(G),[j,p]=o.useState([]),[h,P]=o.useState([]),[d,B]=o.useState([]),[f,D]=o.useState(A),[u,z]=o.useState(!0),[E,I]=o.useState(""),[O,K]=o.useState(!1),[_,w]=o.useState(()=>new Set),$=(t,s)=>b(x=>({...x,[t]:s})),S=o.useCallback(()=>{z(!0),I("");const t={};i.mois&&(t.mois=i.mois),i.supplier_id&&(t.supplier_id=i.supplier_id),i.client&&(t.client=i.client),q.get("/supplier-reliquats",{params:t}).then(s=>{B(s.data.data??[]),D({...A,...s.data.meta??{}})}).catch(s=>{B([]),D(A),I(s.response?.data?.message||"Impossible de charger l'état reliquat.")}).finally(()=>z(!1))},[i]);o.useEffect(()=>{Promise.all([q.get("/suppliers",{params:{all:1}}),q.get("/clients",{params:{all:1}})]).then(([t,s])=>{p(t.data.data??[]),P(s.data.data??[])}).catch(()=>{p([]),P([])})},[]),o.useEffect(()=>{S()},[S]),o.useEffect(()=>{w(new Set)},[i]);const m=o.useMemo(()=>d.filter(t=>_.has(v(t))),[d,_]),N=m.length>0,T=d.length>0&&m.length===d.length,L=t=>{w(s=>{const x=new Set(s),y=v(t);return x.has(y)?x.delete(y):x.add(y),x})},M=()=>{w(T?new Set:new Set(d.map(v)))},U=N?m:d,Y=N?{count:m.length,total_montant_bon:m.reduce((t,s)=>t+(Number(s.total_ba)||0),0),total_reg:m.reduce((t,s)=>t+(Number(s.total_reg)||0),0),total_reliquat:m.reduce((t,s)=>t+(Number(s.reliquat)||0),0)}:f,J=N?[...new Set(m.map(t=>t.client).filter(t=>t&&t!=="—"))].join(", "):i.client,W=j.find(t=>String(t.id)===String(i.supplier_id))?.name,V=()=>be({rows:U,totals:Y,filters:{mois:i.mois,supplierName:W,client:J,editedBy:g?.name}}),Q=()=>ie(V(),H(i)),Z=()=>{K(!0),re(V(),H(i)).catch(()=>window.alert("Impossible de générer le PDF.")).finally(()=>K(!1))},R=t=>{const s=ve(t,i.mois);try{sessionStorage.setItem(he,JSON.stringify(s))}catch{}const x=ye(s);n?.openSide?.(x)||l(x)};return e.jsxs("div",{className:"flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-3",children:[e.jsx("div",{className:"flex items-center justify-end shrink-0",children:e.jsx(oe,{hasActions:a.hasActions,hasKpi:a.hasKpi,hasFilters:a.hasFilters,showActions:a.showActions,showKpi:a.showKpi,showFilters:a.showFilters,onToggleActions:a.toggleActions,onToggleKpi:a.toggleKpi,onToggleFilters:a.toggleFilters})}),E&&e.jsx("div",{className:"shrink-0 px-4 py-2.5 rounded-xl text-sm border bg-red-50 text-red-700 border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800",children:E}),e.jsxs(pe,{title:"Tableau Etat Reliquat",count:f.count,tone:"orange",visibility:a,className:"flex-1 min-h-0 min-w-0",actions:e.jsxs(e.Fragment,{children:[a.canImprimer&&e.jsxs(e.Fragment,{children:[e.jsxs("button",{type:"button",onClick:Z,disabled:u||O,className:ue,children:[e.jsx(le,{className:"w-3.5 h-3.5"})," ",O?"PDF…":"PDF"]}),e.jsxs("button",{type:"button",onClick:Q,disabled:u,className:xe,children:[e.jsx(me,{className:"w-3.5 h-3.5"})," Imprimer"]})]}),N&&e.jsxs("span",{className:"text-[11px] font-semibold text-amber-100 tabular-nums",children:[m.length," cochée(s)"]}),e.jsxs("button",{type:"button",onClick:()=>l("/"),className:F,children:[e.jsx(X,{className:"w-3.5 h-3.5"})," Fermer"]})]}),filters:e.jsxs(e.Fragment,{children:[e.jsx("input",{type:"month",value:i.mois,onChange:t=>$("mois",t.target.value),className:`${C} w-32`,title:"Mois"}),e.jsxs("select",{value:i.supplier_id,onChange:t=>$("supplier_id",t.target.value),className:`${C} w-40`,title:"Fournisseur",children:[e.jsx("option",{value:"",className:"text-slate-900",children:"Tous les fournisseurs"}),j.map(t=>e.jsx("option",{value:t.id,className:"text-slate-900",children:t.name},t.id))]}),e.jsxs("select",{value:i.client,onChange:t=>$("client",t.target.value),className:`${C} w-36`,title:"Client",children:[e.jsx("option",{value:"",className:"text-slate-900",children:"Tous les clients"}),h.map(t=>e.jsx("option",{value:t.name,className:"text-slate-900",children:t.name},t.id))]}),e.jsx("button",{type:"button",onClick:S,disabled:u,className:F,title:"Actualiser",children:e.jsx(se,{className:`w-3.5 h-3.5 ${u?"animate-spin":""}`})}),e.jsx("button",{type:"button",onClick:()=>b(G),className:F,title:"Réinitialiser",children:e.jsx(X,{className:"w-3.5 h-3.5"})})]}),children:[e.jsxs("div",{className:"lg:hidden flex-1 min-h-0 overflow-y-auto overscroll-contain",children:[!u&&d.length>0&&e.jsxs("div",{className:"mx-2.5 mt-2.5 mb-1 rounded-2xl border border-orange-200/70 dark:border-orange-800/50 bg-orange-50/80 dark:bg-orange-950/20 px-3 py-2.5",children:[e.jsxs("div",{className:"flex items-center justify-between gap-2 mb-2",children:[e.jsx("p",{className:"text-[10px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-300",children:"Totaux"}),e.jsxs("label",{className:"inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300",children:["Tout",e.jsx("input",{type:"checkbox",checked:T,disabled:u||d.length===0,onChange:M,className:"w-4 h-4 accent-orange-500 cursor-pointer"})]})]}),e.jsxs("div",{className:"grid grid-cols-3 gap-1.5",children:[e.jsxs("div",{className:"rounded-xl bg-white/80 dark:bg-slate-900/60 px-2 py-1.5 text-center",children:[e.jsx("p",{className:"text-[9px] font-bold uppercase text-slate-400",children:"BA"}),e.jsx("p",{className:"text-[12px] font-bold tabular-nums text-red-600 dark:text-red-400",children:r(f.total_montant_bon)})]}),e.jsxs("div",{className:"rounded-xl bg-white/80 dark:bg-slate-900/60 px-2 py-1.5 text-center",children:[e.jsx("p",{className:"text-[9px] font-bold uppercase text-slate-400",children:"Rég"}),e.jsx("p",{className:"text-[12px] font-bold tabular-nums text-emerald-600 dark:text-emerald-400",children:r(f.total_reg)})]}),e.jsxs("div",{className:"rounded-xl bg-white/80 dark:bg-slate-900/60 px-2 py-1.5 text-center",children:[e.jsx("p",{className:"text-[9px] font-bold uppercase text-slate-400",children:"Reliquat"}),e.jsx("p",{className:"text-[12px] font-extrabold tabular-nums text-orange-500 dark:text-orange-400",children:r(f.total_reliquat)})]})]})]}),e.jsx(de,{loading:u,empty:"Aucun reliquat pour ces critères",children:d.map(t=>e.jsx(ce,{title:t.fournisseur||"—",subtitle:t.client||"—",onOpen:()=>R(t),metrics:[{label:"Total BA",value:r(t.total_ba),className:"text-red-600 dark:text-red-400"},{label:"Total Rég",value:r(t.total_reg),className:"text-emerald-600 dark:text-emerald-400"},{label:"Reliquat",value:r(t.reliquat),className:"text-orange-500 dark:text-orange-400"}],fields:[{label:"ID Frns",value:t.supplier_id??"—"},{label:"ID Client",value:t.client_id??"—",full:!0}],footer:e.jsxs("label",{className:"flex items-center justify-between gap-3",onClick:s=>s.stopPropagation(),children:[e.jsx("span",{className:"text-[10px] font-semibold uppercase tracking-wider text-slate-400",children:"Impression"}),e.jsx("input",{type:"checkbox",checked:_.has(v(t)),onChange:()=>L(t),className:"w-5 h-5 accent-orange-500 cursor-pointer"})]})},v(t)))})]}),e.jsx("div",{className:"hidden lg:block flex-1 min-h-0 overflow-auto",children:e.jsxs("table",{className:"w-full text-sm min-w-[900px]",children:[e.jsx("thead",{className:"sticky top-0 z-10",children:e.jsxs("tr",{className:"bg-slate-100 dark:bg-slate-800 border-b-2 border-slate-300 dark:border-slate-600",children:[e.jsx("th",{className:"px-3 py-3 w-10 text-center bg-slate-100 dark:bg-slate-800",children:e.jsx("input",{type:"checkbox",checked:T,disabled:u||d.length===0,onChange:M,title:"Tout cocher / décocher pour l'impression",className:"w-4 h-4 accent-orange-500 cursor-pointer"})}),k.map(t=>e.jsx("th",{className:"px-3 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-300 whitespace-nowrap text-center bg-slate-100 dark:bg-slate-800",children:t},t))]})}),e.jsx("tbody",{className:"divide-y divide-slate-100 dark:divide-slate-800",children:u?[...Array(6)].map((t,s)=>e.jsxs("tr",{children:[e.jsx("td",{className:"px-3 py-3"}),k.map((x,y)=>e.jsx("td",{className:"px-3 py-3 text-center",children:e.jsx("div",{className:"h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mx-auto max-w-[70px]"})},y))]},s)):d.length?d.map(t=>e.jsxs("tr",{onClick:()=>R(t),onKeyDown:s=>{(s.key==="Enter"||s.key===" ")&&(s.preventDefault(),R(t))},tabIndex:0,title:"Ouvrir le relevé de compte fournisseur",className:"cursor-pointer hover:bg-orange-50/60 dark:hover:bg-slate-800/60 focus:outline-none focus:bg-orange-50 dark:focus:bg-slate-800",children:[e.jsx("td",{className:"px-3 py-2.5 text-center",onClick:s=>s.stopPropagation(),onKeyDown:s=>s.stopPropagation(),children:e.jsx("input",{type:"checkbox",checked:_.has(v(t)),onChange:()=>L(t),title:"Cocher pour l'impression",className:"w-4 h-4 accent-orange-500 cursor-pointer"})}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums text-slate-600 dark:text-slate-300",children:t.supplier_id??"—"}),e.jsx("td",{className:"px-3 py-2.5 text-center font-medium text-slate-800 dark:text-white",children:t.fournisseur||"—"}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums text-slate-600 dark:text-slate-300",children:t.client_id??"—"}),e.jsx("td",{className:"px-3 py-2.5 text-center text-slate-700 dark:text-slate-200",children:t.client||"—"}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums font-semibold text-red-600 dark:text-red-400",children:r(t.total_ba)}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums font-semibold text-emerald-600 dark:text-emerald-400",children:r(t.total_reg)}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums font-extrabold text-orange-500 dark:text-orange-400 drop-shadow-[0_0_8px_rgba(249,115,22,0.65)]",children:r(t.reliquat)})]},v(t))):e.jsx("tr",{children:e.jsx("td",{colSpan:k.length+1,className:"px-4 py-12 text-center text-slate-400",children:"Aucun reliquat pour ces critères"})})}),!u&&d.length>0&&e.jsx("tfoot",{className:"sticky bottom-0",children:e.jsxs("tr",{className:"bg-slate-100 dark:bg-slate-800 border-t-2 border-slate-300 dark:border-slate-600 font-bold",children:[e.jsx("td",{colSpan:5,className:"px-3 py-3 text-right text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300",children:"Total"}),e.jsx("td",{className:"px-3 py-3 text-center tabular-nums text-red-600 dark:text-red-400",children:r(f.total_montant_bon)}),e.jsx("td",{className:"px-3 py-3 text-center tabular-nums text-emerald-600 dark:text-emerald-400",children:r(f.total_reg)}),e.jsx("td",{className:"px-3 py-3 text-center tabular-nums font-extrabold text-orange-500 dark:text-orange-400 drop-shadow-[0_0_8px_rgba(249,115,22,0.65)]",children:r(f.total_reliquat)})]})})]})})]})]})}export{he as RELEVE_BOOTSTRAP_KEY,Te as default};
