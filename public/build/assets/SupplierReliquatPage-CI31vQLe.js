import{u as ee,v as te,g as ae,r as o,a as T,j as e,F as se,X,R as ie}from"./main-CIUeqiN4.js";import{o as re,d as le}from"./printDocument-S3NgClwG.js";import{u as ne,P as oe}from"./PageVisibility-D1cJ4vmb.js";import{P as de}from"./printer-kC2ZfcNA.js";/* empty css            */const H={mois:"",supplier_id:"",client:""},R={count:0,total_montant_bon:0,total_reg:0,total_reliquat:0},k=["ID Fournisseur","Nom Fournisseur","ID Client","Nom Client","Total BA","Total Rég","Total Reliquat"];function y(a){return`${a.supplier_id}-${a.client_id||a.client}`}function n(a){return(Number(a)||0).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})}function ce(a){if(!a)return"";const[i,l]=a.split("-");return new Date(Number(i),Number(l)-1,1).toLocaleDateString("fr-FR",{month:"long",year:"numeric"})}function q({label:a,children:i}){return e.jsxs("div",{className:"min-w-0",children:[e.jsx("label",{className:"field-label field-label-compact",children:a}),i]})}const P="w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-2.5 py-2 text-xs outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy";function d(a){return String(a??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}const pe=`<svg viewBox="0 0 48 48" width="46" height="46" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e3a5f"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs>
<rect width="48" height="48" rx="10" fill="url(#g)"/>
<rect x="8" y="26" width="7" height="14" fill="#fff" opacity=".9"/><rect x="17" y="20" width="6" height="20" fill="#fff" opacity=".9"/>
<rect x="25" y="24" width="6" height="16" fill="#fff" opacity=".9"/><rect x="33" y="28" width="7" height="12" fill="#fff" opacity=".9"/>
<text x="24" y="17" text-anchor="middle" fill="#fff" font-family="Arial Black,Arial" font-size="11" font-weight="900">BX</text>
<circle cx="40" cy="40" r="5" fill="#f97316"/></svg>`;function ue({rows:a,totals:i,filters:l}){const x=new Date,r=x.toLocaleDateString("fr-FR",{day:"2-digit",month:"long",year:"numeric"}),g=x.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}),_=a.map((c,f)=>`<tr>
        <td class="c muted">${f+1}</td>
        <td class="c">${d(c.supplier_id??"—")}</td>
        <td>${d(c.fournisseur||"—")}</td>
        <td class="c">${d(c.client_id??"—")}</td>
        <td>${d(c.client||"—")}</td>
        <td class="num ba">${n(c.total_ba)}</td>
        <td class="num reg">${n(c.total_reg)}</td>
        <td class="num rel">${n(c.reliquat)}</td>
    </tr>`).join("");return`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<title>Etat Reliquat Fournisseur — ${d(r)}</title>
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
    <div class="brand">${pe}
      <div>
        <div class="brand-name">BATI<b>XPERT</b></div>
        <div class="brand-tag">Construisons l'avenir avec une gestion intelligente</div>
      </div>
    </div>
    <div class="doc">
      <div class="doc-title">Etat Reliquat Fournisseur</div>
      <div class="doc-sub">Totaux BA / règlements / reliquat par fournisseur et client</div>
      <dl class="doc-meta">
        <dt>Édité le</dt><dd>${d(r)} à ${d(g)}</dd>
        ${l.editedBy?`<dt>Édité par</dt><dd>${d(l.editedBy)}</dd>`:""}
      </dl>
    </div>
  </div>

  <div class="criteria">
    <div class="criterion"><label>Période</label><div>${d(l.mois?ce(l.mois):"Tous les mois")}</div></div>
    <div class="criterion"><label>Fournisseur</label><div>${d(l.supplierName||"Tous les fournisseurs")}</div></div>
    <div class="criterion"><label>Client</label><div>${d(l.client||"Tous les clients")}</div></div>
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
    <span>Édité le ${d(r)} à ${d(g)}</span>
  </div>
</div>
</body></html>`}function K(a){return{title:"Etat reliquat fournisseur",filename:`etat-reliquat-${a.mois||new Date().toISOString().slice(0,10)}`}}const me="batixpert_supplier_releve_bootstrap";function xe(a,i){const l={supplier_id:a.supplier_id?String(a.supplier_id):"",client_id:a.client_id?String(a.client_id):"",client_livres:a.client&&a.client!=="—"?[a.client]:[],date_from:"",date_to:""};if(i&&/^\d{4}-\d{2}$/.test(i)){const[x,r]=i.split("-").map(Number),g=new Date(x,r,0).getDate();l.date_from=`${i}-01`,l.date_to=`${i}-${String(g).padStart(2,"0")}`}return l}function ge(a){const i=new URLSearchParams;a.supplier_id&&i.set("supplier_id",a.supplier_id),a.client_id&&i.set("client_id",a.client_id),(a.client_livres||[]).forEach(x=>i.append("client_livres",x)),a.date_from&&i.set("date_from",a.date_from),a.date_to&&i.set("date_to",a.date_to);const l=i.toString();return l?`/fournisseurs/releve-compte?${l}`:"/fournisseurs/releve-compte"}function ke(){const a=ne({actions:!0,kpi:!1,filters:!0}),i=ee(),l=te(),{user:x}=ae(),[r,g]=o.useState(H),[_,c]=o.useState([]),[f,C]=o.useState([]),[p,F]=o.useState([]),[h,A]=o.useState(R),[b,z]=o.useState(!0),[E,D]=o.useState(""),[B,I]=o.useState(!1),[w,N]=o.useState(()=>new Set),$=(t,s)=>g(u=>({...u,[t]:s})),S=o.useCallback(()=>{z(!0),D("");const t={};r.mois&&(t.mois=r.mois),r.supplier_id&&(t.supplier_id=r.supplier_id),r.client&&(t.client=r.client),T.get("/supplier-reliquats",{params:t}).then(s=>{F(s.data.data??[]),A({...R,...s.data.meta??{}})}).catch(s=>{F([]),A(R),D(s.response?.data?.message||"Impossible de charger l'état reliquat.")}).finally(()=>z(!1))},[r]);o.useEffect(()=>{Promise.all([T.get("/suppliers",{params:{all:1}}),T.get("/clients",{params:{all:1}})]).then(([t,s])=>{c(t.data.data??[]),C(s.data.data??[])}).catch(()=>{c([]),C([])})},[]),o.useEffect(()=>{S()},[S]),o.useEffect(()=>{N(new Set)},[r]);const m=o.useMemo(()=>p.filter(t=>w.has(y(t))),[p,w]),j=m.length>0,O=p.length>0&&m.length===p.length,M=t=>{N(s=>{const u=new Set(s),v=y(t);return u.has(v)?u.delete(v):u.add(v),u})},G=()=>{N(O?new Set:new Set(p.map(y)))},U=j?m:p,Y=j?{count:m.length,total_montant_bon:m.reduce((t,s)=>t+(Number(s.total_ba)||0),0),total_reg:m.reduce((t,s)=>t+(Number(s.total_reg)||0),0),total_reliquat:m.reduce((t,s)=>t+(Number(s.reliquat)||0),0)}:h,J=j?[...new Set(m.map(t=>t.client).filter(t=>t&&t!=="—"))].join(", "):r.client,W=_.find(t=>String(t.id)===String(r.supplier_id))?.name,L=()=>ue({rows:U,totals:Y,filters:{mois:r.mois,supplierName:W,client:J,editedBy:x?.name}}),Q=()=>re(L(),K(r)),Z=()=>{I(!0),le(L(),K(r)).catch(()=>window.alert("Impossible de générer le PDF.")).finally(()=>I(!1))},V=t=>{const s=xe(t,r.mois);try{sessionStorage.setItem(me,JSON.stringify(s))}catch{}const u=ge(s);l?.openSide?.(u)||i(u)};return e.jsxs("div",{className:"flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-3",children:[e.jsxs("div",{className:"shrink-0 space-y-3",children:[e.jsx(oe,{title:"Etat reliquat fournisseur",subtitle:"Totaux BA / règlements / reliquat par fournisseur et client",visibility:a}),a.showActions&&e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[a.canImprimer&&e.jsxs(e.Fragment,{children:[e.jsxs("button",{type:"button",onClick:Z,disabled:b||B,className:"btn-danger text-xs",children:[e.jsx(se,{className:"w-3.5 h-3.5"})," ",B?"PDF…":"PDF"]}),e.jsxs("button",{type:"button",onClick:Q,disabled:b,className:"btn-primary text-xs",children:[e.jsx(de,{className:"w-3.5 h-3.5"})," Imprimer"]})]}),j&&e.jsxs("span",{className:"text-[11px] font-semibold text-orange-600 dark:text-orange-400 tabular-nums",children:[m.length," cochée(s) · impression limitée à ces lignes"]}),e.jsxs("button",{type:"button",onClick:()=>i("/"),className:"btn-muted text-xs",children:[e.jsx(X,{className:"w-3.5 h-3.5"})," Fermer"]})]}),E&&e.jsx("div",{className:"px-4 py-2.5 rounded-xl text-sm border bg-red-50 text-red-700 border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800",children:E}),a.showFilters&&e.jsx("div",{className:"glass-card p-3 shadow-card border border-slate-200/60 dark:border-slate-700/60",children:e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-[1fr_1.3fr_1.3fr_auto] gap-2.5 items-end",children:[e.jsx(q,{label:"Mois",children:e.jsx("input",{type:"month",value:r.mois,onChange:t=>$("mois",t.target.value),className:P})}),e.jsx(q,{label:"Fournisseur",children:e.jsxs("select",{value:r.supplier_id,onChange:t=>$("supplier_id",t.target.value),className:P,children:[e.jsx("option",{value:"",children:"Tous les fournisseurs"}),_.map(t=>e.jsx("option",{value:t.id,children:t.name},t.id))]})}),e.jsx(q,{label:"Client",children:e.jsxs("select",{value:r.client,onChange:t=>$("client",t.target.value),className:P,children:[e.jsx("option",{value:"",children:"Tous les clients"}),f.map(t=>e.jsx("option",{value:t.name,children:t.name},t.id))]})}),e.jsxs("div",{className:"flex items-center gap-1.5 self-end",children:[e.jsx("button",{type:"button",onClick:S,disabled:b,className:"p-2 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-500 hover:text-brand-navy hover:bg-slate-50 dark:hover:bg-slate-800",title:"Actualiser",children:e.jsx(ie,{className:`w-4 h-4 ${b?"animate-spin":""}`})}),e.jsx("button",{type:"button",onClick:()=>g(H),className:"p-2 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20",title:"Réinitialiser les filtres",children:e.jsx(X,{className:"w-4 h-4"})})]})]})})]}),e.jsxs("div",{className:"flex-1 min-h-0 min-w-0 glass-card max-w-full overflow-hidden shadow-card border border-slate-200/60 dark:border-slate-700/60 flex flex-col",children:[e.jsxs("div",{className:"px-5 py-2.5 bg-gradient-to-r from-amber-500 via-orange-500 to-orange-700 border-b border-white/10 shrink-0 flex items-center justify-between",children:[e.jsx("h3",{className:"text-sm font-bold text-white uppercase tracking-wide",children:"Tableau Etat Reliquat"}),e.jsxs("span",{className:"text-[11px] font-semibold text-white/85 tabular-nums",children:[h.count," ligne(s)"]})]}),e.jsx("div",{className:"flex-1 min-h-0 overflow-auto",children:e.jsxs("table",{className:"w-full text-sm min-w-[900px]",children:[e.jsx("thead",{className:"sticky top-0 z-10",children:e.jsxs("tr",{className:"bg-slate-100 dark:bg-slate-800 border-b-2 border-slate-300 dark:border-slate-600",children:[e.jsx("th",{className:"px-3 py-3 w-10 text-center bg-slate-100 dark:bg-slate-800",children:e.jsx("input",{type:"checkbox",checked:O,disabled:b||p.length===0,onChange:G,title:"Tout cocher / décocher pour l'impression",className:"w-4 h-4 accent-orange-500 cursor-pointer"})}),k.map(t=>e.jsx("th",{className:"px-3 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-300 whitespace-nowrap text-center bg-slate-100 dark:bg-slate-800",children:t},t))]})}),e.jsx("tbody",{className:"divide-y divide-slate-100 dark:divide-slate-800",children:b?[...Array(6)].map((t,s)=>e.jsxs("tr",{children:[e.jsx("td",{className:"px-3 py-3"}),k.map((u,v)=>e.jsx("td",{className:"px-3 py-3 text-center",children:e.jsx("div",{className:"h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mx-auto max-w-[70px]"})},v))]},s)):p.length?p.map(t=>e.jsxs("tr",{onClick:()=>V(t),onKeyDown:s=>{(s.key==="Enter"||s.key===" ")&&(s.preventDefault(),V(t))},tabIndex:0,title:"Ouvrir le relevé de compte fournisseur",className:"cursor-pointer hover:bg-orange-50/60 dark:hover:bg-slate-800/60 focus:outline-none focus:bg-orange-50 dark:focus:bg-slate-800",children:[e.jsx("td",{className:"px-3 py-2.5 text-center",onClick:s=>s.stopPropagation(),onKeyDown:s=>s.stopPropagation(),children:e.jsx("input",{type:"checkbox",checked:w.has(y(t)),onChange:()=>M(t),title:"Cocher pour l'impression",className:"w-4 h-4 accent-orange-500 cursor-pointer"})}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums text-slate-600 dark:text-slate-300",children:t.supplier_id??"—"}),e.jsx("td",{className:"px-3 py-2.5 text-center font-medium text-slate-800 dark:text-white",children:t.fournisseur||"—"}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums text-slate-600 dark:text-slate-300",children:t.client_id??"—"}),e.jsx("td",{className:"px-3 py-2.5 text-center text-slate-700 dark:text-slate-200",children:t.client||"—"}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums font-semibold text-red-600 dark:text-red-400",children:n(t.total_ba)}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums font-semibold text-emerald-600 dark:text-emerald-400",children:n(t.total_reg)}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums font-extrabold text-orange-500 dark:text-orange-400 drop-shadow-[0_0_8px_rgba(249,115,22,0.65)]",children:n(t.reliquat)})]},y(t))):e.jsx("tr",{children:e.jsx("td",{colSpan:k.length+1,className:"px-4 py-12 text-center text-slate-400",children:"Aucun reliquat pour ces critères"})})}),!b&&p.length>0&&e.jsx("tfoot",{className:"sticky bottom-0",children:e.jsxs("tr",{className:"bg-slate-100 dark:bg-slate-800 border-t-2 border-slate-300 dark:border-slate-600 font-bold",children:[e.jsx("td",{colSpan:5,className:"px-3 py-3 text-right text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300",children:"Total"}),e.jsx("td",{className:"px-3 py-3 text-center tabular-nums text-red-600 dark:text-red-400",children:n(h.total_montant_bon)}),e.jsx("td",{className:"px-3 py-3 text-center tabular-nums text-emerald-600 dark:text-emerald-400",children:n(h.total_reg)}),e.jsx("td",{className:"px-3 py-3 text-center tabular-nums font-extrabold text-orange-500 dark:text-orange-400 drop-shadow-[0_0_8px_rgba(249,115,22,0.65)]",children:n(h.total_reliquat)})]})})]})})]})]})}export{me as RELEVE_BOOTSTRAP_KEY,ke as default};
