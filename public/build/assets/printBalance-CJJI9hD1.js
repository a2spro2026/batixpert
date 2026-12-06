import{o as h}from"./printDocument-DdxbLJ2K.js";function e(t){return String(t??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}function f({title:t,subtitle:i,columns:o,rows:n,summary:p}){const r=o.map(a=>`<th>${e(a)}</th>`).join(""),d=n.length?n.map(a=>`<tr>${a.map(c=>`<td>${e(c)}</td>`).join("")}</tr>`).join(""):`<tr><td colspan="${o.length}">Aucune ligne</td></tr>`,l=p.map(a=>`<div>${e(a)}</div>`).join(""),s=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${e(t)}</title><style>
        body{margin:0;color:#0f172a;font-family:"Segoe UI",Arial,sans-serif}
        .sheet{padding:18px 22px}
        h1{margin:0 0 4px;font-size:18px}
        p{margin:0 0 14px;color:#475569;font-size:12px}
        table{width:100%;border-collapse:collapse;font-size:12px}
        th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:center}
        th{background:#1e3a5f;color:#fff}
        .sum{margin-top:12px;font-size:12px;font-weight:600}
    </style></head><body><div class="sheet">
        <h1>${e(t)}</h1>
        <p>${e(i)}</p>
        <table><thead><tr>${r}</tr></thead><tbody>${d}</tbody></table>
        <div class="sum">${l}</div>
    </div></body></html>`;h(s,{title:t,filename:t,orientation:"landscape"})}export{f as p};
