import{r as c,a as j,j as t,S as $,R as T,F as C}from"./main-wJLie6rx.js";import{f as _,a as m}from"./devisUtils-C95ve8aX.js";import{o as D}from"./printDocument-Cf8--z4T.js";import{S as P}from"./clientAmountUtils-DjCLyZfQ.js";import{u as S,P as A}from"./PageVisibility-C8xsSRiw.js";import{P as F}from"./printer-BacBcPe4.js";/* empty css            */const R={date_from:"",date_to:"",client_name:"",city:""};function s(a){return String(a??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function d(a){return(Number(a)||0).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})}function z(a){const n=(a.items||[]).map(l=>{const i=l.type_travaux?.trim();return`
<tr>
<td class="left">${i?`<span class="type-travaux-box">${s(i)}</span>`:"—"}</td>
<td class="left designation">${s(l.designation||"—")}</td>
<td>${s(l.consistance||"—")}</td>
<td>${s(l.unit||"—")}</td>
<td class="num">${l.quantity??1}</td>
<td class="num">${d(l.unit_price)}</td>
<td class="num strong"><span class="subtotal-box">${d(l.subtotal)}</span></td>
</tr>`}).join("");return`<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>Bon D'Execution ${s(a.reference)}</title>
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
            <p><strong>Réf :</strong> ${s(a.reference)}</p>
            <p><strong>Date :</strong> ${s(a.order_date)}</p>
        </div>
    </div>

    <div class="meta">
        <div><strong>DV N° :</strong> ${s(a.quote_reference||"—")}</div>
        <div><strong>Nom Client :</strong> ${s(a.client_name||"—")}</div>
        <div><strong>Type Travaux :</strong> ${s(a.type_travaux||"—")}</div>
        <div><strong>Ville :</strong> ${s(a.city||"—")}</div>
        <div><strong>Délai :</strong> ${s(_(a.work_delay))}</div>
        <div><strong>Règlement :</strong> ${s(a.reglement||"—")}</div>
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
        <tbody>${n||'<tr><td colspan="7" style="text-align:center;color:#94a3b8">Aucune ligne</td></tr>'}</tbody>
    </table>

    <div class="totals">
        <table>
            <tr><td>Montant HT</td><td>${d(a.subtotal)}</td></tr>
            <tr><td>TVA 20%</td><td>${d(a.tva)}</td></tr>
            <tr class="highlight"><td>Montant TTC</td><td>${d(a.total_ttc)}</td></tr>
            <tr><td>Avance</td><td>${d(a.avance)}</td></tr>
            <tr class="highlight"><td>Solde</td><td>${d(a.solde)}</td></tr>
        </table>
    </div>
</div>
</body>
</html>`}function k(a){D(z(a),{title:`Bon d'exécution ${a.reference||""}`,filename:`bon-execution-${a.reference||a.id}`})}function h({label:a,children:n}){return t.jsxs("div",{children:[t.jsx("label",{className:"field-label",children:a}),n]})}const g="w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-2.5 py-2 text-xs outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy";function N({title:a,onClick:n,icon:l,color:i="slate"}){const o={slate:"hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200",orange:"hover:bg-orange-50 hover:text-orange-600 dark:hover:bg-orange-900/30 dark:hover:text-orange-400"};return t.jsx("button",{type:"button",title:a,onClick:n,className:`p-1.5 rounded-lg text-slate-400 transition-colors ${o[i]}`,children:t.jsx(l,{className:"w-3.5 h-3.5",strokeWidth:2})})}function I(){const[a,n]=c.useState(R),[l,i]=c.useState([]),[o,f]=c.useState(!0),u=S({actions:!1,kpi:!1,filters:!0}),x=c.useCallback(()=>{f(!0);const e={all:1,...a};Object.keys(e).forEach(r=>{e[r]||delete e[r]}),j.get("/client-orders",{params:e}).then(r=>i(r.data.data??[])).catch(()=>i([])).finally(()=>f(!1))},[a]);c.useEffect(()=>{x()},[x]);const p=(e,r)=>n(y=>({...y,[e]:r})),v=async e=>{try{const r=await j.get(`/client-orders/${e.id}`);k(r.data)}catch{k(e)}},b=["Date","DV N°","Nom Client","Type Travaux","Ville","Délai","Règlement","Montant HT","TVA","Montant TTC","Avance","Solde","Actions"];return t.jsxs("div",{className:"flex flex-col flex-1 min-h-0 h-full overflow-y-auto overscroll-contain gap-4",children:[t.jsx(A,{title:"État d'exécution",subtitle:"Bons d'exécution validés",visibility:u}),u.showFilters&&t.jsx("div",{className:"glass-card p-4 shadow-card border border-slate-200/60 dark:border-slate-700/60",children:t.jsxs("div",{className:"grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[1fr_1fr_1.2fr_0.9fr_auto] gap-2.5 items-end",children:[t.jsx(h,{label:"Date du",children:t.jsx("input",{type:"date",value:a.date_from,onChange:e=>p("date_from",e.target.value),className:g})}),t.jsx(h,{label:"Date au",children:t.jsx("input",{type:"date",value:a.date_to,onChange:e=>p("date_to",e.target.value),className:g})}),t.jsx(h,{label:"Nom Client",children:t.jsx("input",{type:"text",value:a.client_name,onChange:e=>p("client_name",e.target.value),placeholder:"Rechercher client...",className:g})}),t.jsx(h,{label:"Ville",children:t.jsx("input",{type:"text",value:a.city,onChange:e=>p("city",e.target.value),placeholder:"Ville...",className:g})}),t.jsxs("button",{type:"button",onClick:x,className:"btn-secondary text-xs h-[34px] px-4 self-end",children:[t.jsx($,{className:"w-3.5 h-3.5"})," Rechercher"]})]})}),t.jsxs("div",{className:"glass-card min-w-0 max-w-full overflow-hidden shadow-card border border-slate-200/60 dark:border-slate-700/60",children:[t.jsxs("div",{className:"px-5 py-3.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 border-b border-white/10 flex items-center justify-between",children:[t.jsx("h3",{className:"text-sm font-bold text-white uppercase tracking-wide",children:"État d'Exécution"}),t.jsx("button",{type:"button",onClick:x,disabled:o,className:"p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors",title:"Actualiser",children:t.jsx(T,{className:`w-4 h-4 ${o?"animate-spin":""}`})})]}),t.jsx("div",{className:"min-w-0 overflow-x-auto",children:t.jsxs("table",{className:"w-full text-sm min-w-[1400px]",children:[t.jsx("thead",{children:t.jsx("tr",{className:"bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700",children:b.map(e=>t.jsx("th",{className:"px-3 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap text-center",children:e},e))})}),t.jsx("tbody",{className:"divide-y divide-slate-100 dark:divide-slate-800",children:o?[...Array(4)].map((e,r)=>t.jsx("tr",{children:b.map((y,w)=>t.jsx("td",{className:"px-3 py-3 text-center",children:t.jsx("div",{className:"h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mx-auto max-w-[80px]"})},w))},r)):l.length?l.map(e=>t.jsxs("tr",{className:"hover:bg-emerald-50/40 dark:hover:bg-slate-800/40 transition-colors",children:[t.jsx("td",{className:"px-3 py-2.5 text-center text-slate-600 dark:text-slate-300",children:e.order_date}),t.jsx("td",{className:"px-3 py-2.5 text-center font-mono text-xs font-semibold text-brand-navy dark:text-violet-400",children:e.quote_reference||"—"}),t.jsx("td",{className:"px-3 py-2.5 text-center font-medium text-slate-800 dark:text-white",children:e.client_name||"—"}),t.jsx("td",{className:"px-3 py-2.5 text-center",children:e.type_travaux?t.jsx("span",{className:"inline-flex px-2 py-0.5 rounded-md text-xs font-semibold bg-yellow-100 dark:bg-yellow-900/30 text-brand-navy dark:text-blue-300",children:e.type_travaux}):"—"}),t.jsx("td",{className:"px-3 py-2.5 text-center",children:t.jsx("span",{className:"inline-flex px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300",children:e.city||"—"})}),t.jsx("td",{className:"px-3 py-2.5 text-center text-slate-600 dark:text-slate-300",children:_(e.work_delay)}),t.jsx("td",{className:"px-3 py-2.5 text-center text-slate-600 dark:text-slate-300",children:e.reglement||"—"}),t.jsx("td",{className:"px-3 py-2.5 text-center font-semibold tabular-nums text-brand-navy dark:text-violet-400",children:m(e.subtotal)}),t.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums text-slate-600 dark:text-slate-300",children:m(e.tva)}),t.jsx("td",{className:"px-3 py-2.5 text-center font-bold tabular-nums text-brand-navy dark:text-violet-400",children:m(e.total_ttc)}),t.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums text-emerald-700 dark:text-emerald-300",children:m(e.avance)}),t.jsx("td",{className:"px-3 py-2.5 text-center",children:t.jsx(P,{value:e.solde})}),t.jsx("td",{className:"px-3 py-2.5",children:t.jsx("div",{className:"flex items-center justify-center gap-0.5",children:u.canImprimer&&t.jsxs(t.Fragment,{children:[t.jsx(N,{title:"Imprimer",icon:F,color:"slate",onClick:()=>v(e)}),t.jsx(N,{title:"PDF",icon:C,color:"orange",onClick:()=>v(e)})]})})})]},e.id)):t.jsx("tr",{children:t.jsx("td",{colSpan:b.length,className:"px-4 py-12 text-center text-slate-400",children:"Aucun bon d'exécution — validez un devis pour l'afficher ici"})})})]})})]})]})}export{I as default};
