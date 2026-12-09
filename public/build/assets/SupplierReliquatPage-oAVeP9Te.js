import{u as tt,v as et,g as at,r as o,a as T,j as t,R as st,X as V,F as it}from"./main-Do-qfy-F.js";import{o as lt,d as rt}from"./printDocument-rLCLATYk.js";import{u as nt,a as ot}from"./PageVisibility-CUByBNtn.js";import{T as dt,t as F,d as R,c as ct,b as pt}from"./TableChrome-BPY5ryJ3.js";import{P as ut}from"./printer-BseeA0dQ.js";/* empty css            */const X={mois:"",supplier_id:"",client:""},q={count:0,total_montant_bon:0,total_reg:0,total_reliquat:0},k=["ID Fournisseur","Nom Fournisseur","ID Client","Nom Client","Total BA","Total Rég","Total Reliquat"];function y(a){return`${a.supplier_id}-${a.client_id||a.client}`}function n(a){return(Number(a)||0).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})}function mt(a){if(!a)return"";const[i,r]=a.split("-");return new Date(Number(i),Number(r)-1,1).toLocaleDateString("fr-FR",{month:"long",year:"numeric"})}function d(a){return String(a??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}const gt=`<svg viewBox="0 0 48 48" width="46" height="46" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e3a5f"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs>
<rect width="48" height="48" rx="10" fill="url(#g)"/>
<rect x="8" y="26" width="7" height="14" fill="#fff" opacity=".9"/><rect x="17" y="20" width="6" height="20" fill="#fff" opacity=".9"/>
<rect x="25" y="24" width="6" height="16" fill="#fff" opacity=".9"/><rect x="33" y="28" width="7" height="12" fill="#fff" opacity=".9"/>
<text x="24" y="17" text-anchor="middle" fill="#fff" font-family="Arial Black,Arial" font-size="11" font-weight="900">BX</text>
<circle cx="40" cy="40" r="5" fill="#f97316"/></svg>`;function xt({rows:a,totals:i,filters:r}){const g=new Date,l=g.toLocaleDateString("fr-FR",{day:"2-digit",month:"long",year:"numeric"}),x=g.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}),_=a.map((c,f)=>`<tr>
        <td class="c muted">${f+1}</td>
        <td class="c">${d(c.supplier_id??"—")}</td>
        <td>${d(c.fournisseur||"—")}</td>
        <td class="c">${d(c.client_id??"—")}</td>
        <td>${d(c.client||"—")}</td>
        <td class="num ba">${n(c.total_ba)}</td>
        <td class="num reg">${n(c.total_reg)}</td>
        <td class="num rel">${n(c.reliquat)}</td>
    </tr>`).join("");return`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<title>Etat Reliquat Fournisseur — ${d(l)}</title>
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
    <div class="brand">${gt}
      <div>
        <div class="brand-name">BATI<b>XPERT</b></div>
        <div class="brand-tag">Construisons l'avenir avec une gestion intelligente</div>
      </div>
    </div>
    <div class="doc">
      <div class="doc-title">Etat Reliquat Fournisseur</div>
      <div class="doc-sub">Totaux BA / règlements / reliquat par fournisseur et client</div>
      <dl class="doc-meta">
        <dt>Édité le</dt><dd>${d(l)} à ${d(x)}</dd>
        ${r.editedBy?`<dt>Édité par</dt><dd>${d(r.editedBy)}</dd>`:""}
      </dl>
    </div>
  </div>

  <div class="criteria">
    <div class="criterion"><label>Période</label><div>${d(r.mois?mt(r.mois):"Tous les mois")}</div></div>
    <div class="criterion"><label>Fournisseur</label><div>${d(r.supplierName||"Tous les fournisseurs")}</div></div>
    <div class="criterion"><label>Client</label><div>${d(r.client||"Tous les clients")}</div></div>
  </div>

  <div class="kpis">
    <div class="kpi k1"><label>Lignes</label><div>${i.count}</div></div>
    <div class="kpi k2"><label>Total BA</label><div>${n(i.total_montant_bon)}</div></div>
    <div class="kpi k3"><label>Total Rég</label><div>${n(i.total_reg)}</div></div>
    <div class="kpi k4"><label>Total Reliquat</label><div>${n(i.total_reliquat)}</div></div>
  </div>

  <table>
    <thead><tr>
      <th class="c" style="width:26px">#</th>
      ${k.map((c,f)=>`<th class="${f>=4?"num":f===0||f===2?"c":""}">${c}</th>`).join("")}
    </tr></thead>
    <tbody>${_||`<tr><td colspan="${k.length+1}" class="empty">Aucun reliquat pour ces critères</td></tr>`}</tbody>
    ${a.length?`<tfoot><tr>
      <td colspan="5" class="label">Total — ${i.count} ligne(s)</td>
      <td class="num ba">${n(i.total_montant_bon)}</td>
      <td class="num reg">${n(i.total_reg)}</td>
      <td class="num hl">${n(i.total_reliquat)}</td>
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
    <span>Édité le ${d(l)} à ${d(x)}</span>
  </div>
</div>
</body></html>`}function G(a){return{title:"Etat reliquat fournisseur",filename:`etat-reliquat-${a.mois||new Date().toISOString().slice(0,10)}`}}const ft="batixpert_supplier_releve_bootstrap";function ht(a,i){const r={supplier_id:a.supplier_id?String(a.supplier_id):"",client_id:a.client_id?String(a.client_id):"",client_livres:a.client&&a.client!=="—"?[a.client]:[],date_from:"",date_to:""};if(i&&/^\d{4}-\d{2}$/.test(i)){const[g,l]=i.split("-").map(Number),x=new Date(g,l,0).getDate();r.date_from=`${i}-01`,r.date_to=`${i}-${String(x).padStart(2,"0")}`}return r}function bt(a){const i=new URLSearchParams;a.supplier_id&&i.set("supplier_id",a.supplier_id),a.client_id&&i.set("client_id",a.client_id),(a.client_livres||[]).forEach(g=>i.append("client_livres",g)),a.date_from&&i.set("date_from",a.date_from),a.date_to&&i.set("date_to",a.date_to);const r=i.toString();return r?`/fournisseurs/releve-compte?${r}`:"/fournisseurs/releve-compte"}function Nt(){const a=nt({actions:!0,kpi:!1,filters:!0}),i=tt(),r=et(),{user:g}=at(),[l,x]=o.useState(X),[_,c]=o.useState([]),[f,P]=o.useState([]),[p,A]=o.useState([]),[b,C]=o.useState(q),[h,z]=o.useState(!0),[B,D]=o.useState(""),[E,I]=o.useState(!1),[j,N]=o.useState(()=>new Set),$=(e,s)=>x(u=>({...u,[e]:s})),S=o.useCallback(()=>{z(!0),D("");const e={};l.mois&&(e.mois=l.mois),l.supplier_id&&(e.supplier_id=l.supplier_id),l.client&&(e.client=l.client),T.get("/supplier-reliquats",{params:e}).then(s=>{A(s.data.data??[]),C({...q,...s.data.meta??{}})}).catch(s=>{A([]),C(q),D(s.response?.data?.message||"Impossible de charger l'état reliquat.")}).finally(()=>z(!1))},[l]);o.useEffect(()=>{Promise.all([T.get("/suppliers",{params:{all:1}}),T.get("/clients",{params:{all:1}})]).then(([e,s])=>{c(e.data.data??[]),P(s.data.data??[])}).catch(()=>{c([]),P([])})},[]),o.useEffect(()=>{S()},[S]),o.useEffect(()=>{N(new Set)},[l]);const m=o.useMemo(()=>p.filter(e=>j.has(y(e))),[p,j]),w=m.length>0,O=p.length>0&&m.length===p.length,M=e=>{N(s=>{const u=new Set(s),v=y(e);return u.has(v)?u.delete(v):u.add(v),u})},H=()=>{N(O?new Set:new Set(p.map(y)))},U=w?m:p,Y=w?{count:m.length,total_montant_bon:m.reduce((e,s)=>e+(Number(s.total_ba)||0),0),total_reg:m.reduce((e,s)=>e+(Number(s.total_reg)||0),0),total_reliquat:m.reduce((e,s)=>e+(Number(s.reliquat)||0),0)}:b,J=w?[...new Set(m.map(e=>e.client).filter(e=>e&&e!=="—"))].join(", "):l.client,W=_.find(e=>String(e.id)===String(l.supplier_id))?.name,K=()=>xt({rows:U,totals:Y,filters:{mois:l.mois,supplierName:W,client:J,editedBy:g?.name}}),Q=()=>lt(K(),G(l)),Z=()=>{I(!0),rt(K(),G(l)).catch(()=>window.alert("Impossible de générer le PDF.")).finally(()=>I(!1))},L=e=>{const s=ht(e,l.mois);try{sessionStorage.setItem(ft,JSON.stringify(s))}catch{}const u=bt(s);r?.openSide?.(u)||i(u)};return t.jsxs("div",{className:"flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-3",children:[t.jsx("div",{className:"flex items-center justify-end shrink-0",children:t.jsx(ot,{hasActions:a.hasActions,hasKpi:a.hasKpi,hasFilters:a.hasFilters,showActions:a.showActions,showKpi:a.showKpi,showFilters:a.showFilters,onToggleActions:a.toggleActions,onToggleKpi:a.toggleKpi,onToggleFilters:a.toggleFilters})}),B&&t.jsx("div",{className:"shrink-0 px-4 py-2.5 rounded-xl text-sm border bg-red-50 text-red-700 border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800",children:B}),t.jsx(dt,{title:"Tableau Etat Reliquat",count:b.count,tone:"orange",visibility:a,className:"flex-1 min-h-0 min-w-0",actions:t.jsxs(t.Fragment,{children:[a.canImprimer&&t.jsxs(t.Fragment,{children:[t.jsxs("button",{type:"button",onClick:Z,disabled:h||E,className:ct,children:[t.jsx(it,{className:"w-3.5 h-3.5"})," ",E?"PDF…":"PDF"]}),t.jsxs("button",{type:"button",onClick:Q,disabled:h,className:pt,children:[t.jsx(ut,{className:"w-3.5 h-3.5"})," Imprimer"]})]}),w&&t.jsxs("span",{className:"text-[11px] font-semibold text-amber-100 tabular-nums",children:[m.length," cochée(s)"]}),t.jsxs("button",{type:"button",onClick:()=>i("/"),className:R,children:[t.jsx(V,{className:"w-3.5 h-3.5"})," Fermer"]})]}),filters:t.jsxs(t.Fragment,{children:[t.jsx("input",{type:"month",value:l.mois,onChange:e=>$("mois",e.target.value),className:`${F} w-32`,title:"Mois"}),t.jsxs("select",{value:l.supplier_id,onChange:e=>$("supplier_id",e.target.value),className:`${F} w-40`,title:"Fournisseur",children:[t.jsx("option",{value:"",className:"text-slate-900",children:"Tous les fournisseurs"}),_.map(e=>t.jsx("option",{value:e.id,className:"text-slate-900",children:e.name},e.id))]}),t.jsxs("select",{value:l.client,onChange:e=>$("client",e.target.value),className:`${F} w-36`,title:"Client",children:[t.jsx("option",{value:"",className:"text-slate-900",children:"Tous les clients"}),f.map(e=>t.jsx("option",{value:e.name,className:"text-slate-900",children:e.name},e.id))]}),t.jsx("button",{type:"button",onClick:S,disabled:h,className:R,title:"Actualiser",children:t.jsx(st,{className:`w-3.5 h-3.5 ${h?"animate-spin":""}`})}),t.jsx("button",{type:"button",onClick:()=>x(X),className:R,title:"Réinitialiser",children:t.jsx(V,{className:"w-3.5 h-3.5"})})]}),children:t.jsx("div",{className:"flex-1 min-h-0 overflow-auto",children:t.jsxs("table",{className:"w-full text-sm min-w-[900px]",children:[t.jsx("thead",{className:"sticky top-0 z-10",children:t.jsxs("tr",{className:"bg-slate-100 dark:bg-slate-800 border-b-2 border-slate-300 dark:border-slate-600",children:[t.jsx("th",{className:"px-3 py-3 w-10 text-center bg-slate-100 dark:bg-slate-800",children:t.jsx("input",{type:"checkbox",checked:O,disabled:h||p.length===0,onChange:H,title:"Tout cocher / décocher pour l'impression",className:"w-4 h-4 accent-orange-500 cursor-pointer"})}),k.map(e=>t.jsx("th",{className:"px-3 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-300 whitespace-nowrap text-center bg-slate-100 dark:bg-slate-800",children:e},e))]})}),t.jsx("tbody",{className:"divide-y divide-slate-100 dark:divide-slate-800",children:h?[...Array(6)].map((e,s)=>t.jsxs("tr",{children:[t.jsx("td",{className:"px-3 py-3"}),k.map((u,v)=>t.jsx("td",{className:"px-3 py-3 text-center",children:t.jsx("div",{className:"h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mx-auto max-w-[70px]"})},v))]},s)):p.length?p.map(e=>t.jsxs("tr",{onClick:()=>L(e),onKeyDown:s=>{(s.key==="Enter"||s.key===" ")&&(s.preventDefault(),L(e))},tabIndex:0,title:"Ouvrir le relevé de compte fournisseur",className:"cursor-pointer hover:bg-orange-50/60 dark:hover:bg-slate-800/60 focus:outline-none focus:bg-orange-50 dark:focus:bg-slate-800",children:[t.jsx("td",{className:"px-3 py-2.5 text-center",onClick:s=>s.stopPropagation(),onKeyDown:s=>s.stopPropagation(),children:t.jsx("input",{type:"checkbox",checked:j.has(y(e)),onChange:()=>M(e),title:"Cocher pour l'impression",className:"w-4 h-4 accent-orange-500 cursor-pointer"})}),t.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums text-slate-600 dark:text-slate-300",children:e.supplier_id??"—"}),t.jsx("td",{className:"px-3 py-2.5 text-center font-medium text-slate-800 dark:text-white",children:e.fournisseur||"—"}),t.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums text-slate-600 dark:text-slate-300",children:e.client_id??"—"}),t.jsx("td",{className:"px-3 py-2.5 text-center text-slate-700 dark:text-slate-200",children:e.client||"—"}),t.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums font-semibold text-red-600 dark:text-red-400",children:n(e.total_ba)}),t.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums font-semibold text-emerald-600 dark:text-emerald-400",children:n(e.total_reg)}),t.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums font-extrabold text-orange-500 dark:text-orange-400 drop-shadow-[0_0_8px_rgba(249,115,22,0.65)]",children:n(e.reliquat)})]},y(e))):t.jsx("tr",{children:t.jsx("td",{colSpan:k.length+1,className:"px-4 py-12 text-center text-slate-400",children:"Aucun reliquat pour ces critères"})})}),!h&&p.length>0&&t.jsx("tfoot",{className:"sticky bottom-0",children:t.jsxs("tr",{className:"bg-slate-100 dark:bg-slate-800 border-t-2 border-slate-300 dark:border-slate-600 font-bold",children:[t.jsx("td",{colSpan:5,className:"px-3 py-3 text-right text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300",children:"Total"}),t.jsx("td",{className:"px-3 py-3 text-center tabular-nums text-red-600 dark:text-red-400",children:n(b.total_montant_bon)}),t.jsx("td",{className:"px-3 py-3 text-center tabular-nums text-emerald-600 dark:text-emerald-400",children:n(b.total_reg)}),t.jsx("td",{className:"px-3 py-3 text-center tabular-nums font-extrabold text-orange-500 dark:text-orange-400 drop-shadow-[0_0_8px_rgba(249,115,22,0.65)]",children:n(b.total_reliquat)})]})})]})})})]})}export{ft as RELEVE_BOOTSTRAP_KEY,Nt as default};
