import{r as x,a as y,j as t,F as _,S as w,R as C}from"./main-1WRYmUN4.js";import{f as $,a as h}from"./devisUtils-Z6FCtQiW.js";import{o as A}from"./printDocument-BJ9v7cTe.js";import{S as F}from"./clientAmountUtils-BwS0uUQ0.js";import{u as D,a as P}from"./PageVisibility-BnD-ZM0D.js";import{T as S,t as g,d as j}from"./TableChrome-DP1GvurC.js";import{P as z}from"./printer-PULrdtrB.js";/* empty css            */const E={date_from:"",date_to:"",client_name:"",city:""};function l(a){return String(a??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function o(a){return(Number(a)||0).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})}function R(a){const d=(a.items||[]).map(s=>{const r=s.type_travaux?.trim();return`
<tr>
<td class="left">${r?`<span class="type-travaux-box">${l(r)}</span>`:"—"}</td>
<td class="left designation">${l(s.designation||"—")}</td>
<td>${l(s.consistance||"—")}</td>
<td>${l(s.unit||"—")}</td>
<td class="num">${s.quantity??1}</td>
<td class="num">${o(s.unit_price)}</td>
<td class="num strong"><span class="subtotal-box">${o(s.subtotal)}</span></td>
</tr>`}).join("");return`<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>Bon D'Execution ${l(a.reference)}</title>
<style>
@page { size: A4 portrait; margin: 10mm 12mm; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10px;
    color: #1e293b;
    line-height: 1.35;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
}
.sheet { max-width: 210mm; margin: 0 auto; padding: 8mm; }
.header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    margin-bottom: 14px;
    padding-bottom: 10px;
    border-bottom: 2px solid #1e3a8a;
}
.brand h1 { font-size: 18px; color: #1e3a8a; margin-bottom: 2px; }
.brand p { font-size: 9px; color: #64748b; }
.doc-title {
    text-align: right;
}
.doc-title h2 {
    font-size: 16px;
    color: #1e3a8a;
    text-transform: uppercase;
    letter-spacing: 0.04em;
}
.doc-title p { font-size: 10px; color: #475569; margin-top: 2px; }
.meta {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px 20px;
    margin-bottom: 14px;
    font-size: 10px;
}
.meta div { padding: 2px 0; }
.meta strong { color: #1e3a8a; }
.lines { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
.lines th, .lines td {
    border: 1px solid #cbd5e1;
    padding: 5px 6px;
    vertical-align: middle;
}
.lines thead th {
    background: #1e3a8a;
    color: #fff;
    font-weight: 700;
    font-size: 9px;
    text-transform: uppercase;
}
.lines tbody tr:nth-child(even) td { background: #f8fafc; }
.lines .num { text-align: right; white-space: nowrap; }
.lines .left { text-align: left; }
.lines .designation { word-wrap: break-word; overflow-wrap: anywhere; }
.lines .strong { font-weight: 700; color: #1e3a5f; }
.lines .type-travaux-box {
    display: inline-block;
    min-width: 48px;
    padding: 2px 8px;
    background: #fef9c3;
    border: 1px solid #fde047;
    border-radius: 4px;
    color: #1e3a5f;
    font-weight: 600;
}
.lines .subtotal-box {
    display: inline-block;
    min-width: 56px;
    padding: 2px 8px;
    border: 1px solid #1e3a5f;
    border-radius: 4px;
    background: #f8fafc;
    font-weight: 700;
    color: #1e3a5f;
}
.totals {
    width: 52%;
    margin-left: auto;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    overflow: hidden;
}
.totals table { width: 100%; border-collapse: collapse; }
.totals td {
    padding: 6px 10px;
    border-bottom: 1px solid #e2e8f0;
    font-size: 10px;
}
.totals tr:last-child td { border-bottom: none; }
.totals td:first-child { font-weight: 600; color: #475569; }
.totals td:last-child { text-align: right; font-weight: 700; color: #1e3a8a; }
.totals tr.highlight td { background: #eef2ff; }
</style>
</head>
<body>
<div class="sheet">
    <div class="header">
        <div class="brand">
            <h1>BatiXpert</h1>
            <p>ERP BTP — Gestion de chantiers</p>
        </div>
        <div class="doc-title">
            <h2>Bon D'Execution</h2>
            <p><strong>Réf :</strong> ${l(a.reference)}</p>
            <p><strong>Date :</strong> ${l(a.order_date)}</p>
        </div>
    </div>

    <div class="meta">
        <div><strong>DV N° :</strong> ${l(a.quote_reference||"—")}</div>
        <div><strong>Nom Client :</strong> ${l(a.client_name||"—")}</div>
        <div><strong>Type Travaux :</strong> ${l(a.type_travaux||"—")}</div>
        <div><strong>Ville :</strong> ${l(a.city||"—")}</div>
        <div><strong>Délai :</strong> ${l($(a.work_delay))}</div>
        <div><strong>Règlement :</strong> ${l(a.reglement||"—")}</div>
    </div>

    <table class="lines">
        <thead>
            <tr>
                <th>Type Travaux</th>
                <th>Désignation</th>
                <th>Cons.</th>
                <th>Unité</th>
                <th>Qté</th>
                <th>Prix HT</th>
                <th>Sous-Total HT</th>
            </tr>
        </thead>
        <tbody>${d||'<tr><td colspan="7" style="text-align:center;color:#94a3b8">Aucune ligne</td></tr>'}</tbody>
    </table>

    <div class="totals">
        <table>
            <tr><td>Montant HT</td><td>${o(a.subtotal)}</td></tr>
            <tr><td>TVA 20%</td><td>${o(a.tva)}</td></tr>
            <tr class="highlight"><td>Montant TTC</td><td>${o(a.total_ttc)}</td></tr>
            <tr><td>Avance</td><td>${o(a.avance)}</td></tr>
            <tr class="highlight"><td>Solde</td><td>${o(a.solde)}</td></tr>
        </table>
    </div>
</div>
</body>
</html>`}function k(a){A(R(a),{title:`Bon d'exécution ${a.reference||""}`,filename:`bon-execution-${a.reference||a.id}`})}function N({title:a,onClick:d,icon:s,color:r="slate"}){const c={slate:"hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200",orange:"hover:bg-orange-50 hover:text-orange-600 dark:hover:bg-orange-900/30 dark:hover:text-orange-400"};return t.jsx("button",{type:"button",title:a,onClick:d,className:`p-1.5 rounded-lg text-slate-400 transition-colors ${c[r]}`,children:t.jsx(s,{className:"w-3.5 h-3.5",strokeWidth:2})})}function I(){const[a,d]=x.useState(E),[s,r]=x.useState([]),[c,f]=x.useState(!0),n=D({actions:!0,kpi:!1,filters:!0}),p=x.useCallback(()=>{f(!0);const e={all:1,...a};Object.keys(e).forEach(i=>{e[i]||delete e[i]}),y.get("/client-orders",{params:e}).then(i=>r(i.data.data??[])).catch(()=>r([])).finally(()=>f(!1))},[a]);x.useEffect(()=>{p()},[p]);const m=(e,i)=>d(v=>({...v,[e]:i})),b=async e=>{try{const i=await y.get(`/client-orders/${e.id}`);k(i.data)}catch{k(e)}},u=["Date","DV N°","Nom Client","Type Travaux","Ville","Délai","Règlement","Montant HT","TVA","Montant TTC","Avance","Solde","Actions"];return t.jsxs("div",{className:"flex flex-col flex-1 min-h-0 h-full overflow-y-auto overscroll-contain gap-4",children:[t.jsx("div",{className:"flex items-center justify-end shrink-0",children:t.jsx(P,{hasActions:n.hasActions,hasKpi:n.hasKpi,hasFilters:n.hasFilters,showActions:n.showActions,showKpi:n.showKpi,showFilters:n.showFilters,onToggleActions:n.toggleActions,onToggleKpi:n.toggleKpi,onToggleFilters:n.toggleFilters})}),t.jsx(S,{title:"État d'Exécution",count:s.length,tone:"emerald",visibility:n,actions:t.jsxs("button",{type:"button",onClick:p,disabled:c,className:j,title:"Actualiser",children:[t.jsx(C,{className:`w-3.5 h-3.5 ${c?"animate-spin":""}`})," Actualiser"]}),filters:t.jsxs(t.Fragment,{children:[t.jsx("input",{type:"date",value:a.date_from,onChange:e=>m("date_from",e.target.value),className:`${g} w-32`,title:"Date du"}),t.jsx("input",{type:"date",value:a.date_to,onChange:e=>m("date_to",e.target.value),className:`${g} w-32`,title:"Date au"}),t.jsx("input",{type:"text",value:a.client_name,onChange:e=>m("client_name",e.target.value),placeholder:"Client...",className:`${g} w-36`}),t.jsx("input",{type:"text",value:a.city,onChange:e=>m("city",e.target.value),placeholder:"Ville...",className:`${g} w-28`}),t.jsxs("button",{type:"button",onClick:p,className:j,children:[t.jsx(w,{className:"w-3.5 h-3.5"})," Rechercher"]})]}),children:t.jsx("div",{className:"min-w-0 overflow-x-auto",children:t.jsxs("table",{className:"w-full text-sm min-w-[1400px]",children:[t.jsx("thead",{children:t.jsx("tr",{className:"bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700",children:u.map(e=>t.jsx("th",{className:"px-3 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap text-center",children:e},e))})}),t.jsx("tbody",{className:"divide-y divide-slate-100 dark:divide-slate-800",children:c?[...Array(4)].map((e,i)=>t.jsx("tr",{children:u.map((v,T)=>t.jsx("td",{className:"px-3 py-3 text-center",children:t.jsx("div",{className:"h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mx-auto max-w-[80px]"})},T))},i)):s.length?s.map(e=>t.jsxs("tr",{className:"hover:bg-emerald-50/40 dark:hover:bg-slate-800/40 transition-colors",children:[t.jsx("td",{className:"px-3 py-2.5 text-center text-slate-600 dark:text-slate-300",children:e.order_date}),t.jsx("td",{className:"px-3 py-2.5 text-center font-mono text-xs font-semibold text-brand-navy dark:text-violet-400",children:e.quote_reference||"—"}),t.jsx("td",{className:"px-3 py-2.5 text-center font-medium text-slate-800 dark:text-white",children:e.client_name||"—"}),t.jsx("td",{className:"px-3 py-2.5 text-center",children:e.type_travaux?t.jsx("span",{className:"inline-flex px-2 py-0.5 rounded-md text-xs font-semibold bg-yellow-100 dark:bg-yellow-900/30 text-brand-navy dark:text-blue-300",children:e.type_travaux}):"—"}),t.jsx("td",{className:"px-3 py-2.5 text-center",children:t.jsx("span",{className:"inline-flex px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300",children:e.city||"—"})}),t.jsx("td",{className:"px-3 py-2.5 text-center text-slate-600 dark:text-slate-300",children:$(e.work_delay)}),t.jsx("td",{className:"px-3 py-2.5 text-center text-slate-600 dark:text-slate-300",children:e.reglement||"—"}),t.jsx("td",{className:"px-3 py-2.5 text-center font-semibold tabular-nums text-brand-navy dark:text-violet-400",children:h(e.subtotal)}),t.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums text-slate-600 dark:text-slate-300",children:h(e.tva)}),t.jsx("td",{className:"px-3 py-2.5 text-center font-bold tabular-nums text-brand-navy dark:text-violet-400",children:h(e.total_ttc)}),t.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums text-emerald-700 dark:text-emerald-300",children:h(e.avance)}),t.jsx("td",{className:"px-3 py-2.5 text-center",children:t.jsx(F,{value:e.solde})}),t.jsx("td",{className:"px-3 py-2.5",children:t.jsx("div",{className:"flex items-center justify-center gap-0.5",children:n.canImprimer&&t.jsxs(t.Fragment,{children:[t.jsx(N,{title:"Imprimer",icon:z,color:"slate",onClick:()=>b(e)}),t.jsx(N,{title:"PDF",icon:_,color:"orange",onClick:()=>b(e)})]})})})]},e.id)):t.jsx("tr",{children:t.jsx("td",{colSpan:u.length,className:"px-4 py-12 text-center text-slate-400",children:"Aucun bon d'exécution — validez un devis pour l'afficher ici"})})})]})})})]})}export{I as default};
