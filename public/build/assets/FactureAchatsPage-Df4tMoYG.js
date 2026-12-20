import{c as Ee,r as c,a as f,j as e,F as Ne,h as we,e as _e,P as W,R as Se,X as de}from"./main-Bf14aA9K.js";import{o as Xe}from"./printDocument-DdEzNKWC.js";import{a as Ye,M as Me}from"./printClientInvoice-CSS7xmbw.js";import{u as Ge,E as We,a as Je}from"./PageVisibility-DDLyTawN.js";import{M as Ze,a as et}from"./MobileRecordCard-9YKe13jL.js";import{T as tt,a as ne,b as at,d as st}from"./TableChrome-CgVAzcwG.js";import{A as rt}from"./AccessGate-BfgxjBE-.js";import{E as ie}from"./eye-D_knHC_x.js";import{P as Ae}from"./pencil-CVHSFuVH.js";import{P as ce}from"./printer-CrXlrCCA.js";import{T as Ce}from"./trash-2-U4lamzQ5.js";import{C as lt}from"./circle-x-IltdDJNp.js";/* empty css            */const nt=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",ry:"2",key:"1m3agn"}],["circle",{cx:"9",cy:"9",r:"2",key:"af1f0g"}],["path",{d:"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21",key:"1xmnt7"}]],pe=Ee("image",nt);const it=[["path",{d:"M12 3v12",key:"1x0j5s"}],["path",{d:"m17 8-5-5-5 5",key:"7q97r8"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}]],ot=Ee("upload",it),ct={depot_b:{name:"STE FATARI ET ASSOCIES",activity:"MARCHAND DES MATERIAUX DE CONSTRUCTION",city:"MEKNES",address:"MEKNES",tel:"06",fax:"",email:"",website:"",patente:"18423251",rc:"60201",ifisc:"60108274",ice:"003390856000047",cnss:"",cb:"",logo:!0},depot_a:{name:"STE A. BOUYAHYA",activity:"MARCHAND DES MATERIAUX DE CONSTRUCTION",city:"",address:"",tel:"",fax:"",email:"",website:"",patente:"",rc:"",ifisc:"",ice:"",cnss:"",cb:"",logo:!1},depot_c:{name:"STE AABACH LILBINAE",activity:"MARCHAND DES MATERIAUX DE CONSTRUCTION",city:"",address:"",tel:"",fax:"",email:"",website:"",patente:"",rc:"",ifisc:"",ice:"",cnss:"",cb:"",logo:!1}};function b(a){return String(a??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function R(a){const r=Number(a)||0,[n,i]=r.toFixed(2).split(".");return`${n.replace(/\B(?=(\d{3})+(?!\d))/g," ")}.${i}`}function dt(a){const r=Number(a)||0,n=Math.abs(r*1e3-Math.round(r*1e3))<1e-9&&Math.round(r*1e3)%10!==0?3:2,[i,p]=r.toFixed(n).split(".");return`${i.replace(/\B(?=(\d{3})+(?!\d))/g," ")}.${p}`}function A(a){const r=String(a??"").trim();return r?b(r):""}function pt(a){const r=String(a??"").trim();return r?{kg:"KG",u:"U",sac:"SAC",ml:"ML",tn:"T",t:"T",m:"M","m²":"M²","m³":"M³",m2:"M²",m3:"M³"}[r.toLowerCase()]||r.toUpperCase():""}function xt(a){return ct[a.depot]||{name:a.depot_label||"BatiXpert",activity:"MARCHAND DES MATERIAUX DE CONSTRUCTION",city:"",address:"",tel:"",fax:"",email:"",website:"",patente:"",rc:"",ifisc:"",ice:"",cnss:"",cb:"",logo:!1}}function mt(){return typeof window<"u"&&window.location?.origin?`${window.location.origin}/images/fatari-logo.png`:"/images/fatari-logo.png"}function ut(a){return(Number(a.tva)||0)<=0?"":"20"}function ht(a){const r=String(a.payment_mode||"").trim();return r?{especes:"ESP",esp:"ESP",cheque:"CHQ",chq:"CHQ",virement:"VIR",vir:"VIR",carte:"EFF",eff:"EFF",vers:"VERS"}[r.toLowerCase()]||r.toUpperCase():""}function bt(a){return a.supplier_code?String(a.supplier_code):a.supplier_id?`CF-${String(a.supplier_id).padStart(4,"0")}`:""}function gt(a){return a.total!==void 0&&a.total!==null&&a.total!==""?Number(a.total)||0:(Number(a.quantity)||0)*(Number(a.unit_price)||0)}function ft(a,r=!0){const n=xt(a),p=(Array.isArray(a.items)?a.items:[]).map((x,M)=>`<tr class="item">
            <td class="c">${M+1}</td>
            <td class="c">${A(x.article_reference)}</td>
            <td class="left">${A(x.description)}</td>
            <td class="c">${A(pt(x.unit))}</td>
            <td class="num">${dt(x.quantity)}</td>
            <td class="num">${R(x.unit_price)}</td>
            <td class="c"></td>
            <td class="c">${b(ut(a))}</td>
            <td class="num">${R(gt(x))}</td>
        </tr>`);p.push(`<tr class="empty">
        <td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>
    </tr>`);const k=Number(a.tva)||0,N=n.city||"",_=String(a.invoice_date||"").trim(),E=N&&_?`${b(_)} à ${b(N)}`:b(_),y=Ye(a.total_ttc),S=r?`<div class="head">
            <div class="brand">
              ${n.logo?`<img class="logo" src="${b(mt())}" alt="Fatari">`:`<div class="logo-fallback">${b((n.name||"BX").slice(0,2))}</div>`}
              <div class="brand-text">
                <div class="co-name">${b(n.name)}</div>
                <div class="co-act">${b(n.activity)}</div>
                ${n.city?`<div class="co-city">${b(n.city)}</div>`:""}
              </div>
            </div>
          </div>`:"",u=x=>String(x??"").trim()?b(String(x).trim()):"",g=r?`<div class="legal">
            Adresse: ${u(n.address)}
            &nbsp;|&nbsp; Tel: ${u(n.tel)}
            &nbsp;|&nbsp; Fax: ${u(n.fax)}
            &nbsp;|&nbsp; Email: ${u(n.email)}
            &nbsp;|&nbsp; Siteweb: ${u(n.website)}
            &nbsp;|&nbsp; Patente: ${u(n.patente)}
            &nbsp;|&nbsp; R.C: ${u(n.rc)}
            &nbsp;|&nbsp; I.F: ${u(n.ifisc)}
            &nbsp;|&nbsp; I.C.E:${n.ice?`<br>${u(n.ice)}`:""}
            &nbsp;|&nbsp; CNSS: ${u(n.cnss)}
            &nbsp;|&nbsp; C.B: ${u(n.cb)}
          </div>`:"";return`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<title>Facture ${b(a.reference||"")}</title>
<style>
@page { size: A4 portrait; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #fff; }
body {
  font-family: Arial, Helvetica, sans-serif;
  color: #111;
  font-size: 11px;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.sheet {
  width: 210mm;
  height: 297mm;
  min-height: 297mm;
  margin: 0 auto;
  padding: 10mm 11mm 8mm;
  display: flex;
  flex-direction: column;
}
.head { margin-bottom: 8px; min-height: 22mm; }
.head-plain { min-height: 18mm; }
.brand { display: flex; align-items: flex-start; gap: 10px; }
.logo { width: 26mm; height: auto; flex: none; display: block; }
.logo-fallback {
  width: 18mm; height: 18mm; border: 1px solid #94a3b8;
  display:flex; align-items:center; justify-content:center; font-weight:800; color:#334155;
}
.co-name { font-size: 15px; font-weight: 800; letter-spacing: .01em; line-height: 1.15; text-transform: uppercase; }
.co-act { font-size: 10px; font-weight: 700; margin-top: 3px; text-transform: uppercase; }
.co-city { font-size: 11px; font-weight: 700; margin-top: 3px; text-transform: uppercase; }
.doc-title {
  text-align: center;
  font-size: 20px;
  font-weight: 800;
  margin: 10px 0 12px;
}
.meta {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 6px;
  font-size: 12px;
  line-height: 1.5;
}
.meta b { font-weight: 700; }
.meta .right { text-align: left; min-width: 44%; }
.table-wrap { flex: 1 1 auto; height: 0; min-height: 148mm; }
table.lines {
  width: 100%;
  height: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  border: 1.6px solid #111;
}
table.lines th, table.lines td {
  border-left: 1px solid #333;
  border-right: 1px solid #333;
  border-top: 0;
  border-bottom: 0;
  padding: 3px 5px;
  vertical-align: middle;
  font-size: 11px;
}
table.lines th {
  background: #cfcfcf;
  font-weight: 700;
  text-align: center;
  font-size: 12px;
  height: 32px;
  padding: 8px 4px;
  border-top: 1.6px solid #111;
  border-bottom: 1.6px solid #111;
}
table.lines td.c { text-align: center; }
table.lines td.left { text-align: left; }
table.lines td.num { text-align: right; font-variant-numeric: tabular-nums; }
table.lines tbody tr.item td {
  height: 24px;
  border-bottom: 1.35px solid #222;
}
table.lines tbody tr.empty td {
  height: 100%;
  border-bottom: 0;
}
.col-l { width: 5%; }
.col-code { width: 12%; }
.col-nom { width: 34%; }
.col-u { width: 6%; }
.col-q { width: 10%; }
.col-p { width: 9%; }
.col-r { width: 8%; }
.col-tva { width: 7%; }
.col-tot { width: 9%; }
.bottom {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 8px;
  align-items: flex-start;
}
.bottom-left { flex: 1; font-size: 11px; line-height: 1.45; padding-top: 2px; }
.bottom-left .words { margin-top: 2px; font-weight: 700; text-transform: uppercase; }
.totals {
  width: 82mm;
  border-collapse: collapse;
  flex: none;
  border: 1.6px solid #111;
}
.totals td {
  border: 1px solid #333;
  padding: 7px 8px;
  font-size: 12px;
  height: 28px;
}
.totals td.lbl {
  width: 48%;
  background: #cfcfcf;
  font-weight: 700;
  text-align: left;
}
.totals td.val {
  text-align: right;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.legal {
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid #222;
  font-size: 8.5px;
  line-height: 1.4;
  text-align: center;
}
</style></head>
<body>
<div class="sheet">
  ${S}
  <div class="doc-title">Facture fournisseur</div>
  <div class="meta">
    <div>
      <div><b>Numéro :</b>&nbsp;&nbsp;${A(a.reference)}</div>
      <div><b>Date :</b>&nbsp;&nbsp;${E}</div>
    </div>
    <div class="right">
      <div><b>Code fournisseur:</b> ${A(bt(a))}</div>
      <div><b>Nom fournisseur:</b> ${A(a.fournisseur)}</div>
      <div><b>ICE:</b> ${A(a.ice)}</div>
    </div>
  </div>
  <div class="table-wrap">
  <table class="lines">
    <thead>
      <tr>
        <th class="col-l">L.</th>
        <th class="col-code">Code Article</th>
        <th class="col-nom">Nom Article</th>
        <th class="col-u">U</th>
        <th class="col-q">Quantité</th>
        <th class="col-p">Prix</th>
        <th class="col-r">Rem %</th>
        <th class="col-tva">TVA</th>
        <th class="col-tot">Total</th>
      </tr>
    </thead>
    <tbody>
      ${p.join("")}
    </tbody>
  </table>
  </div>
  <div class="bottom">
    <div class="bottom-left">
      <div>Mode règlement: ${b(ht(a))}</div>
      <div>N° /doc rég: ${A(a.payment_doc||"")}</div>
      <div style="margin-top:6px">Arrêter la présente commande à la somme de :</div>
      <div class="words">${b(y)}</div>
    </div>
    <table class="totals">
      <tr><td class="lbl">TOTAL HT</td><td class="val">${R(a.total_ht)}</td></tr>
      <tr><td class="lbl">TOTAL TVA</td><td class="val">${k?R(k):""}</td></tr>
      <tr><td class="lbl">TOTAL REMISE</td><td class="val"></td></tr>
      <tr><td class="lbl">TOTAL TTC</td><td class="val">${R(a.total_ttc)}</td></tr>
    </table>
  </div>
  ${g}
</div>
</body></html>`}const $e=[{value:"depot_a",label:"Ste A. BOUYAHYA"},{value:"depot_b",label:"Ste Fatari et Associes"},{value:"depot_c",label:"Ste Aabach Lilbinae"}],X=()=>({key:`${Date.now()}-${Math.random().toString(36).slice(2,7)}`,article_reference:"",description:"",quantity:"1",unit_price:""}),oe={supplier_id:"",depot:"depot_a",reference:"",invoice_date:"",payment_mode:"",photo:null,photo_url:null};function Y({label:a,children:r}){return e.jsxs("div",{className:"min-w-0",children:[e.jsx("label",{className:"field-label field-label-compact",children:a}),r]})}const T="w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-2.5 py-2 text-xs text-center outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy transition-all",G="w-full rounded-md border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-1.5 py-1 text-[11px] text-center outline-none focus:ring-1 focus:ring-brand-navy/30";function h(a){return(Number(a)||0).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})}function J(a){return(Number(a)||0).toLocaleString("fr-FR",{maximumFractionDigits:3})}function Te(a){const r=parseFloat(String(a.quantity).replace(",","."))||0,n=parseFloat(String(a.unit_price).replace(",","."))||0;return r*n}function I({title:a,icon:r,color:n="slate",onClick:i}){const p={blue:"hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/30 dark:hover:text-blue-400",amber:"hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-900/30 dark:hover:text-amber-400",red:"hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30 dark:hover:text-red-400",orange:"hover:bg-orange-50 hover:text-orange-600 dark:hover:bg-orange-900/30 dark:hover:text-orange-400",slate:"hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"};return e.jsx("button",{type:"button",title:a,onClick:i,className:`p-1.5 rounded-lg text-slate-400 transition-colors ${p[n]}`,children:e.jsx(r,{className:"w-3.5 h-3.5",strokeWidth:2})})}function vt({label:a}){const n={"Ste A. BOUYAHYA":"bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300","Ste Fatari et Associes":"bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300","Ste Aabach Lilbinae":"bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300"}[a]||"bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300";return e.jsx("span",{className:`inline-flex px-2 py-0.5 rounded-md text-xs font-semibold ${n}`,children:a})}async function O(a){let r=a;try{const n=await f.get(`/supplier-invoices/${a.id}`,{fresh:!0});r=n.data.data??n.data??a}catch{r=a}Xe(ft(r,!1),{title:`Facture d'achat ${r.reference||a.reference||""}`,filename:`facture-achat-${r.reference||a.reference||a.id}`})}function yt({row:a,onClose:r}){if(!a)return null;const n=a.items||[];return e.jsx("div",{className:"fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm",onClick:r,children:e.jsxs("div",{className:"bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-4xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[90vh]",onClick:i=>i.stopPropagation(),children:[e.jsxs("div",{className:"flex items-center justify-between px-5 py-4 bg-gradient-to-r from-brand-navy to-blue-800 shrink-0",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-[10px] text-blue-200 uppercase tracking-wider",children:"Facture d'Achat"}),e.jsx("h3",{className:"text-white font-bold",children:a.reference})]}),e.jsx("button",{type:"button",onClick:r,className:"p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10",children:e.jsx(de,{className:"w-4 h-4"})})]}),e.jsxs("div",{className:"p-5 space-y-4 overflow-y-auto min-h-0 flex-1",children:[e.jsx("div",{className:"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3",children:[["Date Facture",a.invoice_date],["N° Facture",a.reference],["Nom Fournisseur",a.fournisseur],["Destination",a.depot_label],["Mode Paiement",a.payment_mode]].map(([i,p])=>e.jsxs("div",{className:"rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5 text-center",children:[e.jsx("p",{className:"text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400",children:i}),e.jsx("p",{className:"mt-1 text-sm font-semibold text-slate-800 dark:text-white",children:p||"—"})]},i))}),e.jsx("div",{className:"rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden",children:e.jsx("div",{className:"min-w-0 overflow-x-auto",children:e.jsxs("table",{className:"w-full text-sm min-w-[640px]",children:[e.jsx("thead",{children:e.jsx("tr",{className:"bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700",children:["Réf","Désignation","U","Qté","P/U","Total"].map(i=>e.jsx("th",{className:"px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-center whitespace-nowrap",children:i},i))})}),e.jsx("tbody",{className:"divide-y divide-slate-100 dark:divide-slate-800",children:n.length?n.map((i,p)=>e.jsxs("tr",{className:"bg-white dark:bg-slate-900",children:[e.jsx("td",{className:"px-3 py-2 text-center font-mono text-xs font-semibold text-brand-navy dark:text-blue-300",children:i.article_reference||"—"}),e.jsx("td",{className:"px-3 py-2 text-center text-slate-700 dark:text-slate-200",children:i.description||"—"}),e.jsx("td",{className:"px-3 py-2 text-center text-slate-700 dark:text-slate-200",children:i.unit?String(i.unit).toUpperCase():"—"}),e.jsx("td",{className:"px-3 py-2 text-center tabular-nums text-slate-700 dark:text-slate-200",children:J(i.quantity)}),e.jsx("td",{className:"px-3 py-2 text-center tabular-nums font-medium text-slate-800 dark:text-white",children:h(i.unit_price)}),e.jsx("td",{className:"px-3 py-2 text-center tabular-nums font-semibold text-brand-navy dark:text-orange-400",children:h(i.total)})]},i.id||p)):e.jsx("tr",{children:e.jsx("td",{colSpan:6,className:"px-3 py-6 text-center text-slate-400",children:"Aucune ligne"})})}),e.jsx("tfoot",{children:e.jsxs("tr",{className:"bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700",children:[e.jsx("td",{colSpan:5,className:"px-3 py-2.5 text-right text-xs font-bold uppercase tracking-wider text-slate-500",children:"Total HT"}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums font-bold text-brand-navy dark:text-orange-400",children:h(a.total_ht)})]})})]})})}),e.jsx("div",{className:"grid grid-cols-3 gap-2",children:[["HT",a.total_ht],["TVA",a.tva],["TTC",a.total_ttc]].map(([i,p])=>e.jsxs("div",{className:"rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5 text-center",children:[e.jsx("p",{className:"text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400",children:i}),e.jsx("p",{className:"mt-1 text-sm font-semibold tabular-nums text-slate-800 dark:text-white",children:h(p)})]},i))}),a.photo_url&&e.jsxs("a",{href:a.photo_url,target:"_blank",rel:"noreferrer",className:"inline-flex items-center gap-1.5 text-brand-navy dark:text-orange-400 font-semibold hover:underline",children:[e.jsx(pe,{className:"w-4 h-4"})," Voir la photo"]})]}),e.jsxs("div",{className:"flex gap-2 px-5 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 shrink-0",children:[e.jsx(rt,{action:"imprimer",children:e.jsxs("button",{type:"button",onClick:()=>O(a),className:"btn-primary text-xs flex-1",children:[e.jsx(ce,{className:"w-3.5 h-3.5"})," Imprimer"]})}),e.jsxs("button",{type:"button",onClick:r,className:"btn-danger text-xs flex-1",children:[e.jsx(lt,{className:"w-3.5 h-3.5"})," Fermer"]})]})]})})}function jt({row:a,onClose:r}){return a?.photo_url?e.jsx("div",{className:"fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm",onClick:r,children:e.jsxs("div",{className:"bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh]",onClick:n=>n.stopPropagation(),children:[e.jsxs("div",{className:"flex items-center justify-between px-5 py-3 bg-gradient-to-r from-brand-navy to-blue-800",children:[e.jsxs("h3",{className:"text-white font-bold text-sm",children:["Photo — ",a.reference]}),e.jsxs("div",{className:"flex items-center gap-1",children:[e.jsx("a",{href:a.photo_url,target:"_blank",rel:"noreferrer",title:"Ouvrir dans un onglet",className:"p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10",children:e.jsx(pe,{className:"w-4 h-4"})}),e.jsx("button",{type:"button",onClick:r,className:"p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10",children:e.jsx(de,{className:"w-4 h-4"})})]})]}),e.jsx("div",{className:"p-3 overflow-auto bg-slate-100 dark:bg-slate-950",children:e.jsx("img",{src:a.photo_url,alt:`Facture ${a.reference}`,className:"mx-auto max-h-[75vh] rounded-lg"})})]})}):null}function kt({open:a,form:r,lines:n,meta:i,editingId:p,saving:k,error:N,suppliers:_,depotLocked:E=!1,onChange:y,onLineChange:S,onAddLine:u,onRemoveLine:g,onClose:x,onSubmit:M}){if(!a)return null;const j=n.reduce((l,v)=>l+Te(v),0),L=j*.2,F=j+L,C=$e.find(l=>l.value===r.depot)?.label||r.depot||"—";return e.jsx("div",{className:"fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm",onClick:x,children:e.jsxs("div",{className:"bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-5xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-[95vh] flex flex-col",onClick:l=>l.stopPropagation(),children:[e.jsxs("div",{className:"flex items-center justify-between gap-3 px-5 py-4 bg-gradient-to-r from-brand-navy via-blue-800 to-indigo-900 shrink-0",children:[e.jsx("h3",{className:"text-white font-bold text-sm uppercase tracking-wide min-w-0 truncate",children:p?`Modifier ${r._ref||""}`:"Nouvelle Facture Achat"}),e.jsxs("div",{className:"flex items-center gap-2 shrink-0",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("label",{className:"text-[10px] font-semibold uppercase tracking-wider text-white/80 whitespace-nowrap",children:"Destination achats"}),E?e.jsx("input",{type:"text",readOnly:!0,value:C,className:"min-w-[180px] max-w-[260px] rounded-lg border border-white/20 bg-white/10 text-white/90 px-2.5 py-1.5 text-xs cursor-not-allowed opacity-80",title:C}):e.jsx("select",{required:!0,value:r.depot,onChange:l=>y("depot",l.target.value),className:"min-w-[180px] max-w-[240px] rounded-lg border border-white/25 bg-white/15 text-white px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-white/30",children:$e.map(l=>e.jsx("option",{value:l.value,className:"text-slate-900",children:l.label},l.value))})]}),e.jsx("button",{type:"button",onClick:x,className:"p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10",children:e.jsx(de,{className:"w-4 h-4"})})]})]}),e.jsxs("form",{onSubmit:M,className:"flex flex-col min-h-0 flex-1 overflow-hidden",children:[e.jsxs("div",{className:"p-5 space-y-4 overflow-y-auto flex-1",children:[N&&e.jsx("div",{className:"p-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm border border-red-100 dark:border-red-800",children:N}),e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end",children:[e.jsx("div",{className:"lg:col-span-2",children:e.jsx(Y,{label:"Date",children:e.jsx("input",{type:"date",required:!0,value:r.invoice_date,onChange:l=>y("invoice_date",l.target.value),className:T})})}),e.jsx("div",{className:"lg:col-span-2",children:e.jsx(Y,{label:"N° Facture",children:e.jsx("input",{type:"text",required:!0,value:r.reference,onChange:l=>y("reference",l.target.value),placeholder:"N° facture",className:T})})}),e.jsx("div",{className:"lg:col-span-4",children:e.jsx(Y,{label:"Fournisseur",children:e.jsxs("select",{required:!0,value:r.supplier_id,onChange:l=>y("supplier_id",l.target.value),className:T,children:[e.jsx("option",{value:"",children:"—"}),_.map(l=>e.jsx("option",{value:l.id,children:l.name},l.id))]})})}),e.jsx("div",{className:"lg:col-span-4",children:e.jsx(Y,{label:"Mode Paiement",children:e.jsx("input",{type:"text",value:r.payment_mode,onChange:l=>y("payment_mode",l.target.value),placeholder:"Espèces, chèque, virement...",className:T})})}),e.jsxs("div",{className:"sm:col-span-2 lg:col-span-12",children:[e.jsxs("label",{className:"inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-brand-navy/40 dark:border-orange-400/40 text-xs font-semibold text-brand-navy dark:text-orange-400 cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors",children:[e.jsx(ot,{className:"w-4 h-4"}),"Importer Photo",e.jsx("input",{type:"file",accept:"image/*",className:"hidden",onChange:l=>y("photo",l.target.files?.[0]||null)})]}),e.jsx("span",{className:"ml-2 text-xs text-slate-500",children:r.photo?.name||(r.photo_url?"Photo existante":"Aucune photo")})]})]}),e.jsxs("div",{children:[e.jsx("div",{className:"flex items-center justify-between mb-2",children:e.jsx("p",{className:"text-xs font-bold uppercase tracking-wider text-slate-500",children:"Lignes facture"})}),e.jsx("div",{className:"min-w-0 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700",children:e.jsxs("table",{className:"w-full text-xs min-w-[650px]",children:[e.jsx("thead",{children:e.jsx("tr",{className:"bg-slate-50 dark:bg-slate-800/80",children:["Réf Article","Désignation","Qté","P/U","Total",""].map(l=>e.jsx("th",{className:"px-2 py-2 font-bold uppercase text-slate-500",children:l},l||"x"))})}),e.jsx("tbody",{className:"divide-y divide-slate-100 dark:divide-slate-800",children:n.map(l=>e.jsxs("tr",{children:[e.jsx("td",{className:"px-2 py-1.5 w-32",children:e.jsx("input",{type:"text",value:l.article_reference,onChange:v=>S(l.key,"article_reference",v.target.value),placeholder:"Réf Article",className:G})}),e.jsx("td",{className:"px-2 py-1.5",children:e.jsx("input",{type:"text",required:!0,value:l.description,onChange:v=>S(l.key,"description",v.target.value),placeholder:"Désignation",className:G})}),e.jsx("td",{className:"px-2 py-1.5 w-20",children:e.jsx("input",{type:"number",step:"0.001",min:"0.001",required:!0,value:l.quantity,onChange:v=>S(l.key,"quantity",v.target.value),className:G})}),e.jsx("td",{className:"px-2 py-1.5 w-24",children:e.jsx("input",{type:"number",step:"0.01",min:"0",required:!0,value:l.unit_price,onChange:v=>S(l.key,"unit_price",v.target.value),className:G})}),e.jsx("td",{className:"px-2 py-1.5 text-center font-semibold tabular-nums w-24 text-black dark:text-white",children:h(Te(l))}),e.jsx("td",{className:"px-2 py-1.5 w-[72px]",children:e.jsxs("div",{className:"flex items-center justify-center gap-1",children:[e.jsx("button",{type:"button",title:"Retirer l'article",disabled:n.length<=1,onClick:()=>g(l.key),className:"p-1 rounded-md border border-slate-200 dark:border-slate-600 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 disabled:opacity-30",children:e.jsx(Me,{className:"w-3.5 h-3.5"})}),e.jsx("button",{type:"button",title:"Ajouter un article",onClick:()=>u(l.key),className:"p-1 rounded-md border border-orange-200 dark:border-orange-800 text-brand-navy dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20 hover:bg-orange-100 dark:hover:bg-orange-900/40",children:e.jsx(W,{className:"w-3.5 h-3.5"})})]})})]},l.key))})]})}),e.jsxs("div",{className:"flex justify-end gap-4 mt-3 text-sm",children:[e.jsxs("span",{className:"text-black dark:text-white",children:["HT : ",e.jsx("strong",{className:"tabular-nums",children:h(j)})]}),e.jsxs("span",{className:"text-black dark:text-white",children:["TVA : ",e.jsx("strong",{className:"tabular-nums",children:h(L)})]}),e.jsxs("span",{children:["TTC : ",e.jsx("strong",{className:"tabular-nums text-brand-navy dark:text-orange-400",children:h(F)})]})]})]})]}),e.jsxs("div",{className:"flex justify-end gap-2 px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0",children:[e.jsx("button",{type:"button",onClick:x,className:"btn-secondary text-xs px-4",children:"Fermer"}),e.jsx("button",{type:"submit",disabled:k,className:"btn-primary text-xs px-4",children:k?"...":"Valider"})]})]})]})})}function qt({depotFilter:a=null,pageTitle:r="",pageSubtitle:n=""}){const i=Ge({actions:!0,kpi:!0,filters:!1}),[p,k]=c.useState([]),[N,_]=c.useState({total_ht:0,total_ttc:0,count:0}),[E,y]=c.useState({next_ref:"FA-0001",date_raw:""}),[S,u]=c.useState([]),[g,x]=c.useState({...oe,depot:a||"depot_a"}),[M,j]=c.useState([X()]),[L,F]=c.useState(!1),[C,l]=c.useState(null),[v,Z]=c.useState(null),[Pe,ee]=c.useState(null),[H,xe]=c.useState(!0),[De,me]=c.useState(!1),[Fe,P]=c.useState(""),[ue,U]=c.useState([]),[te,he]=c.useState(!1),[ae,V]=c.useState(""),[D,z]=c.useState({reference:"",designation:"",quantity:"1"}),[qe,be]=c.useState(!1),[ge,B]=c.useState(""),[$,Re]=c.useState(!1),K=c.useCallback(()=>{f.get("/supplier-invoices/meta").then(t=>y(t.data??{})).catch(()=>{})},[]),fe=c.useCallback(()=>{f.get("/suppliers",{params:{all:1}}).then(t=>u(t.data.data??t.data??[])).catch(()=>u([]))},[]),q=c.useCallback(()=>{xe(!0);const t={};a&&(t.depot=a),f.get("/supplier-invoices",{params:t}).then(s=>{k(s.data.data??[]),_({total_ht:Number(s.data.meta?.total_ht)||0,total_ttc:Number(s.data.meta?.total_ttc)||0,count:Number(s.data.meta?.count)||0})}).catch(()=>{k([]),_({total_ht:0,total_ttc:0,count:0})}).finally(()=>xe(!1))},[a]);c.useEffect(()=>{K(),fe(),q()},[q,K,fe]);const Ie=(t,s)=>x(o=>({...o,[t]:s})),Oe=(t,s,o)=>j(d=>d.map(m=>m.key===t?{...m,[s]:o}:m)),Le=t=>j(s=>{const o=X();if(!t)return[...s,o];const d=s.findIndex(Q=>Q.key===t);if(d<0)return[...s,o];const m=[...s];return m.splice(d+1,0,o),m}),He=t=>j(s=>s.length>1?s.filter(o=>o.key!==t):s),Ue=()=>{const t=E.date_raw||new Date().toISOString().slice(0,10);x({...oe,depot:a||"depot_a",invoice_date:t,reference:""}),j([X()]),l(null),P(""),K(),F(!0)},ve=t=>{x({supplier_id:t.supplier_id||"",depot:t.depot||a||"depot_a",reference:t.reference||"",invoice_date:t.invoice_date_raw||"",payment_mode:t.payment_mode||"",photo:null,photo_url:t.photo_url||null,_ref:t.reference||""}),j((t.items?.length?t.items:[{article_reference:"",description:"",quantity:1,unit_price:0}]).map(s=>({key:`${s.id||Date.now()}-${Math.random().toString(36).slice(2,5)}`,article_reference:s.article_reference||"",description:s.description||"",quantity:String(s.quantity??1),unit_price:String(s.unit_price??"")}))),l(t.id),P(""),F(!0)},se=async t=>{try{const s=await f.get(`/supplier-invoices/${t.id}`,{fresh:!0});Z(s.data.data??s.data??t)}catch{Z(t)}},ye=async t=>{try{const s=await f.get(`/supplier-invoices/${t.id}`,{fresh:!0});ve(s.data.data??s.data??t)}catch{ve(t)}},re=()=>{F(!1),l(null),P(""),x(oe),j([X()])},Ve=async t=>{t.preventDefault(),P(""),me(!0);try{const s=new FormData;s.append("supplier_id",g.supplier_id),s.append("depot",g.depot),s.append("reference",g.reference),s.append("invoice_date",g.invoice_date),s.append("payment_mode",g.payment_mode||""),g.photo&&s.append("photo",g.photo),M.forEach((o,d)=>{s.append(`items[${d}][article_reference]`,o.article_reference||""),s.append(`items[${d}][description]`,o.description),s.append(`items[${d}][quantity]`,parseFloat(String(o.quantity).replace(",","."))||0),s.append(`items[${d}][unit_price]`,parseFloat(String(o.unit_price).replace(",","."))||0)}),C?(s.append("_method","PUT"),await f.post(`/supplier-invoices/${C}`,s)):await f.post("/supplier-invoices",s),re(),q(),K(),a&&w()}catch(s){P(s.response?.data?.message||"Erreur lors de l'enregistrement")}finally{me(!1)}},je=async t=>{if(window.confirm(`Supprimer la facture ${t.reference} ?`))try{await f.delete(`/supplier-invoices/${t.id}`),C===t.id&&re(),q(),a&&w()}catch{P("Impossible de supprimer cette facture")}},w=c.useCallback(async()=>{if(!a){U([]);return}he(!0);try{const t=await f.get("/supplier-invoices/stock",{params:{depot:a}});U(t.data.data??[])}catch{U([])}finally{he(!1)}},[a]);c.useEffect(()=>{a&&w()},[a,w]);const ke=t=>{if(!t?.article_key){w();return}U(s=>{const o=s.findIndex(m=>m.article_key===t.article_key);if(o<0)return[...s,t];const d=[...s];return d[o]={...d[o],...t},d})},le=async(t,{qty_adjust:s,delta:o})=>{if(!a)return;const d=t.article_key||`${t.reference}-${t.designation}`;V(d),B("");try{const m={depot:a,reference:t.reference||"",designation:t.designation||""};o!==void 0?m.delta=o:m.qty_adjust=s;const Q=await f.post("/supplier-invoices/stock/adjust",m);Q.data.data?ke(Q.data.data):w()}catch(m){B(m.response?.data?.message||"Ajustement impossible")}finally{V("")}},ze=async t=>{if(t.preventDefault(),!!a){B(""),V("new");try{const s=await f.post("/supplier-invoices/stock/items",{depot:a,reference:D.reference||"",designation:D.designation,quantity:parseFloat(String(D.quantity).replace(",","."))||0});s.data.data?ke(s.data.data):w(),z({reference:"",designation:"",quantity:"1"}),be(!1)}catch(s){B(s.response?.data?.message||"Ajout impossible")}finally{V("")}}},Be=["Date","N° Facture","Fournisseur","Destination","Mode Paiement","Photo","Total HT","TVA","Total TTC","Actions"],Ke=a==="depot_b"?"from-violet-600 via-purple-700 to-indigo-900":a==="depot_c"?"from-emerald-600 via-teal-700 to-slate-900":a==="depot_a"?"from-blue-600 via-brand-navy to-slate-900":"from-brand-navy via-blue-800 to-indigo-900",Qe=a==="depot_b"?"violet":a==="depot_c"?"emerald":"navy";return e.jsxs("div",{className:"flex flex-col flex-1 min-h-0 h-full overflow-y-auto overscroll-contain gap-3",children:[e.jsx(yt,{row:v,onClose:()=>Z(null)}),e.jsx(jt,{row:Pe,onClose:()=>ee(null)}),e.jsx(kt,{open:L,form:g,lines:M,meta:E,editingId:C,saving:De,error:Fe,suppliers:S,depotLocked:!!a,onChange:Ie,onLineChange:Oe,onAddLine:Le,onRemoveLine:He,onClose:re,onSubmit:Ve}),e.jsxs("div",{className:"flex items-center justify-end gap-1.5 shrink-0",children:[a&&e.jsx("button",{type:"button",onClick:()=>{Re(t=>{const s=!t;return s&&w(),s})},className:`inline-flex items-center justify-center h-9 w-9 rounded-xl border transition-colors ${$?"bg-brand-navy text-white border-brand-navy shadow-sm shadow-brand-navy/25":"bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand-navy/40 hover:text-brand-navy"}`,title:$?"Masquer le stock facturation":"Afficher le stock facturation","aria-label":$?"Masquer le stock facturation":"Afficher le stock facturation","aria-pressed":$,children:$?e.jsx(We,{className:"w-4 h-4"}):e.jsx(ie,{className:"w-4 h-4"})}),e.jsx(Je,{hasActions:i.hasActions,hasKpi:i.hasKpi,hasFilters:i.hasFilters,showActions:i.showActions,showKpi:i.showKpi,showFilters:i.showFilters,onToggleActions:i.toggleActions,onToggleKpi:i.toggleKpi,onToggleFilters:i.toggleFilters})]}),ge&&e.jsx("div",{className:"px-4 py-2.5 rounded-xl text-sm border bg-red-50 text-red-700 border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800",children:ge}),!$&&e.jsxs(tt,{title:"Factures d'achat",count:p.length,tone:Qe,visibility:i,className:"flex min-h-0 min-w-0 flex-1 flex-col",actions:e.jsxs(e.Fragment,{children:[e.jsxs("button",{type:"button",onClick:Ue,className:at,title:"Ajouter une facture",children:[e.jsx(W,{className:"w-4 h-4"})," Ajouter"]}),e.jsx("button",{type:"button",onClick:q,disabled:H,className:st,title:"Actualiser",children:e.jsx(Se,{className:`w-3.5 h-3.5 ${H?"animate-spin":""}`})})]}),kpis:e.jsxs(e.Fragment,{children:[e.jsx(ne,{label:"Nombre",value:String(N.count),icon:we,tone:"white"}),e.jsx(ne,{label:"Total HT",value:h(N.total_ht),icon:we,tone:"sky"}),e.jsx(ne,{label:"Total TTC",value:h(N.total_ttc),icon:_e,tone:"emerald"})]}),children:[e.jsx("div",{className:"lg:hidden flex-1 min-h-0 min-w-0 overflow-y-auto overscroll-contain touch-pan-y",children:e.jsx(Ze,{loading:H,empty:"Aucune facture enregistrée",children:p.map(t=>e.jsx(et,{title:t.reference||"—",subtitle:t.fournisseur||"—",badge:e.jsx("span",{className:"text-[11px] font-medium text-slate-500 tabular-nums",children:t.invoice_date||"—"}),onOpen:()=>se(t),metrics:[{label:"HT",value:h(t.total_ht),className:"text-black dark:text-white"},{label:"TVA",value:h(t.tva),className:"text-black dark:text-white"},{label:"TTC",value:h(t.total_ttc),className:"text-brand-navy dark:text-orange-400"}],fields:[{label:"Destination",value:t.depot_label||"—"},{label:"Paiement",value:t.payment_mode||"—"},{label:"Photo",value:t.photo_url?"Oui":"—"}],actions:[{label:"Voir",icon:ie,color:"blue",onClick:()=>se(t)},...t.photo_url?[{label:"Photo",icon:pe,color:"orange",onClick:()=>ee(t)}]:[],...i.canSaisir?[{label:"Modifier",icon:Ae,color:"amber",onClick:()=>ye(t)}]:[],...i.canImprimer?[{label:"Imprimer",icon:ce,color:"slate",onClick:()=>O(t)},{label:"PDF",icon:Ne,color:"orange",onClick:()=>O(t)}]:[],...i.canSupprimer?[{label:"Supprimer",icon:Ce,color:"red",onClick:()=>je(t)}]:[]]},t.id))})}),e.jsx("div",{className:"hidden lg:block min-w-0 overflow-x-auto",children:e.jsxs("table",{className:"w-full text-sm min-w-[1000px]",children:[e.jsx("thead",{children:e.jsx("tr",{className:"bg-gradient-to-r from-slate-100 via-slate-200/90 to-slate-100 dark:from-slate-800 dark:via-slate-700/80 dark:to-slate-800 border-b-2 border-slate-300 dark:border-slate-600",children:Be.map(t=>e.jsx("th",{className:"px-3 py-3.5 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-600 dark:text-slate-300 whitespace-nowrap text-center",children:t},t))})}),e.jsx("tbody",{className:"divide-y divide-slate-100 dark:divide-slate-800",children:H?[...Array(4)].map((t,s)=>e.jsx("tr",{children:[...Array(10)].map((o,d)=>e.jsx("td",{className:"px-3 py-3 text-center",children:e.jsx("div",{className:"h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mx-auto max-w-[80px]"})},d))},s)):p.length?p.map(t=>e.jsxs("tr",{className:"hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors",children:[e.jsx("td",{className:"px-3 py-2.5 text-center text-slate-600 dark:text-slate-300",children:t.invoice_date}),e.jsx("td",{className:"px-3 py-2.5 text-center font-mono text-xs font-semibold text-brand-navy dark:text-orange-400",children:t.reference}),e.jsx("td",{className:"px-3 py-2.5 text-center font-medium text-slate-800 dark:text-white",children:t.fournisseur}),e.jsx("td",{className:"px-3 py-2.5 text-center",children:e.jsx(vt,{label:t.depot_label})}),e.jsx("td",{className:"px-3 py-2.5 text-center text-xs text-slate-600 dark:text-slate-300",children:t.payment_mode||"—"}),e.jsx("td",{className:"px-3 py-2.5",children:t.photo_url?e.jsx("button",{type:"button",onClick:()=>ee(t),title:"Agrandir la photo",className:"mx-auto block w-11 h-11 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 hover:ring-2 hover:ring-brand-navy/40 transition-all",children:e.jsx("img",{src:t.photo_url,alt:`Facture ${t.reference}`,className:"w-full h-full object-cover",loading:"lazy"})}):e.jsx("span",{className:"text-slate-300 dark:text-slate-600",children:"—"})}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums font-semibold text-black dark:text-white",children:h(t.total_ht)}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums text-black dark:text-white",children:h(t.tva)}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums font-semibold text-brand-navy dark:text-orange-400",children:h(t.total_ttc)}),e.jsx("td",{className:"px-3 py-2.5",children:e.jsxs("div",{className:"flex items-center justify-center gap-0.5",children:[e.jsx(I,{title:"Voir",icon:ie,color:"blue",onClick:()=>se(t)}),i.canSaisir&&e.jsx(I,{title:"Modifier",icon:Ae,color:"amber",onClick:()=>ye(t)}),i.canImprimer&&e.jsxs(e.Fragment,{children:[e.jsx(I,{title:"Imprimer",icon:ce,color:"slate",onClick:()=>O(t)}),e.jsx(I,{title:"PDF",icon:Ne,color:"orange",onClick:()=>O(t)})]}),i.canSupprimer&&e.jsx(I,{title:"Supprimer",icon:Ce,color:"red",onClick:()=>je(t)})]})})]},t.id)):e.jsx("tr",{children:e.jsx("td",{colSpan:10,className:"px-4 py-12 text-center text-slate-400",children:"Aucune facture enregistrée"})})})]})})]}),a&&$&&e.jsxs("div",{className:"glass-card min-w-0 max-w-full overflow-hidden shadow-card border border-slate-200/60 dark:border-slate-700/60 flex flex-col flex-1 min-h-0",children:[e.jsxs("div",{className:`px-5 py-3 bg-gradient-to-r ${Ke} text-white flex items-center justify-between gap-2`,children:[e.jsxs("h3",{className:"text-sm font-bold uppercase tracking-wide flex items-center gap-2",children:[e.jsx(_e,{className:"w-4 h-4"})," Stock facturation — ",r]}),e.jsxs("div",{className:"flex items-center gap-1",children:[e.jsxs("button",{type:"button",onClick:()=>be(t=>!t),className:"inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 px-2.5 py-1.5 text-xs font-bold text-white",title:"Ajouter un article",children:[e.jsx(W,{className:"w-4 h-4"})," Article"]}),e.jsx("button",{type:"button",onClick:w,disabled:te,className:"p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10",title:"Actualiser stock",children:e.jsx(Se,{className:`w-4 h-4 ${te?"animate-spin":""}`})})]})]}),qe&&e.jsxs("form",{onSubmit:ze,className:"grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_0.7fr_auto] gap-2 p-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/40",children:[e.jsx("input",{value:D.reference,onChange:t=>z(s=>({...s,reference:t.target.value})),placeholder:"Réf.",className:T}),e.jsx("input",{required:!0,value:D.designation,onChange:t=>z(s=>({...s,designation:t.target.value})),placeholder:"Désignation",className:T}),e.jsx("input",{required:!0,value:D.quantity,onChange:t=>z(s=>({...s,quantity:t.target.value})),placeholder:"Qté",className:T}),e.jsx("button",{type:"submit",disabled:ae==="new",className:"btn-primary text-xs justify-center",children:ae==="new"?"…":"Ajouter"})]}),e.jsx("div",{className:"min-w-0 min-h-0 flex-1 overflow-x-auto overflow-y-auto",children:e.jsxs("table",{className:"w-full text-sm min-w-[860px]",children:[e.jsx("thead",{className:"sticky top-0 z-10",children:e.jsx("tr",{className:"bg-slate-100 dark:bg-slate-800 border-b-2 border-slate-200 dark:border-slate-700",children:["Réf","Désignation","Stock factures","Ajustement","Vente/mois","Stock actuel"].map(t=>e.jsx("th",{className:"px-3 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 text-center",children:t},t))})}),e.jsx("tbody",{className:"divide-y divide-slate-100 dark:divide-slate-800",children:te?e.jsx("tr",{children:e.jsx("td",{colSpan:6,className:"px-4 py-10 text-center text-slate-400",children:"Chargement..."})}):ue.length?ue.map(t=>{const s=t.article_key||`${t.reference}-${t.designation}`,o=ae===s;return e.jsxs("tr",{className:"hover:bg-blue-50/40 dark:hover:bg-slate-800/40",children:[e.jsx("td",{className:"px-3 py-2.5 text-center font-mono text-xs font-semibold text-brand-navy dark:text-orange-400",children:t.reference||"—"}),e.jsx("td",{className:"px-3 py-2.5 text-center font-medium text-slate-800 dark:text-white",children:t.designation||"—"}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums",children:J(t.stock_initial)}),e.jsx("td",{className:"px-3 py-2.5",children:e.jsxs("div",{className:"flex items-center justify-center gap-1",children:[e.jsx("button",{type:"button",disabled:o,onClick:()=>le(t,{delta:-1}),className:"p-1 rounded-md border border-slate-200 dark:border-slate-600 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 disabled:opacity-40",title:"Diminuer",children:e.jsx(Me,{className:"w-3.5 h-3.5"})}),e.jsx("input",{type:"number",step:"0.001",disabled:o,defaultValue:t.qty_adjust??0,onBlur:d=>{const m=parseFloat(String(d.target.value).replace(",","."));Number.isNaN(m)||m===Number(t.qty_adjust)||le(t,{qty_adjust:m})},onKeyDown:d=>{d.key==="Enter"&&d.currentTarget.blur()},className:"w-20 rounded-md border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-center text-xs tabular-nums px-1 py-1 outline-none focus:ring-1 focus:ring-brand-navy/30"},`${s}-${t.qty_adjust}`),e.jsx("button",{type:"button",disabled:o,onClick:()=>le(t,{delta:1}),className:"p-1 rounded-md border border-slate-200 dark:border-slate-600 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 disabled:opacity-40",title:"Augmenter",children:e.jsx(W,{className:"w-3.5 h-3.5"})})]})}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums text-rose-700 dark:text-rose-400",children:J(t.vente_mois)}),e.jsx("td",{className:"px-3 py-2.5 text-center tabular-nums font-bold text-orange-500 dark:text-orange-400",children:J(t.stock_actuel)})]},s)}):e.jsx("tr",{children:e.jsx("td",{colSpan:6,className:"px-4 py-10 text-center text-slate-400",children:"Aucun produit en stock — ajoutez une facture ou un article"})})})]})})]})]})}export{qt as default};
