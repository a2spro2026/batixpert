import{c as w}from"./main-SYbh2hJQ.js";const M=[["path",{d:"M5 12h14",key:"1ays0h"}]],Q=w("minus",M),C={depot_b:{name:"STE FATARI ET ASSOCIES",activity:"MARCHAND DES MATERIAUX DE CONSTRUCTION",city:"MEKNES",address:"MEKNES",tel:"06",fax:"",email:"",website:"",patente:"18423251",rc:"60201",ifisc:"60108274",ice:"003390856000047",cnss:"",cb:"",logo:!0},depot_a:{name:"STE A. BOUYAHYA",activity:"MARCHAND DES MATERIAUX DE CONSTRUCTION",city:"",address:"",tel:"",fax:"",email:"",website:"",patente:"",rc:"",ifisc:"",ice:"",cnss:"",cb:"",logo:!1},depot_c:{name:"STE AABACH LILBINAE",activity:"MARCHAND DES MATERIAUX DE CONSTRUCTION",city:"",address:"",tel:"",fax:"",email:"",website:"",patente:"",rc:"",ifisc:"",ice:"",cnss:"",cb:"",logo:!1}};function a(t){return String(t??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function m(t){const i=Number(t)||0,[e,n]=i.toFixed(2).split(".");return`${e.replace(/\B(?=(\d{3})+(?!\d))/g," ")}.${n}`}function R(t){const i=Number(t)||0,e=Math.abs(i*1e3-Math.round(i*1e3))<1e-9&&Math.round(i*1e3)%10!==0?3:2,[n,s]=i.toFixed(e).split(".");return`${n.replace(/\B(?=(\d{3})+(?!\d))/g," ")}.${s}`}function c(t){const i=String(t??"").trim();return i?a(i):""}function U(t){const i=String(t??"").trim();return i?{kg:"KG",u:"U",sac:"SAC",ml:"ML",tn:"T",t:"T",m:"M","m²":"M²","m³":"M³",m2:"M²",m3:"M³"}[i.toLowerCase()]||i.toUpperCase():""}function O(t){return C[t.depot]||{name:t.depot_label||"BatiXpert",activity:"MARCHAND DES MATERIAUX DE CONSTRUCTION",city:"",address:"",tel:"",fax:"",email:"",website:"",patente:"",rc:"",ifisc:"",ice:"",cnss:"",cb:"",logo:!1}}function _(){return typeof window<"u"&&window.location?.origin?`${window.location.origin}/images/fatari-logo.png`:"/images/fatari-logo.png"}function x(){return typeof window<"u"&&window.location?.origin?`${window.location.origin}/images/fatari-background.jpg?v=20261221b`:"/images/fatari-background.jpg?v=20261221b"}function L(){return typeof window<"u"&&window.location?.origin?`${window.location.origin}/images/fatari-signature.png?v=20261221`:"/images/fatari-signature.png?v=20261221"}function D(t){const i=Number(t.quantity)||0,e=Number(t.unit_price)||0,n=Number(t.remise)||0,s=i*e;return n<=0||s<=0?"":(n/s*100).toLocaleString("fr-FR",{maximumFractionDigits:2})}function F(t){return(Number(t.tva)||0)<=0?"":"20"}function k(t){const i=String(t.payment_mode||t.client_reglement||"").trim();return i?{especes:"ESP",esp:"ESP",cheque:"CHQ",chq:"CHQ",virement:"VIR",vir:"VIR",carte:"EFF",eff:"EFF",vers:"VERS"}[i.toLowerCase()]||i.toUpperCase():""}const g=["","UN","DEUX","TROIS","QUATRE","CINQ","SIX","SEPT","HUIT","NEUF","DIX","ONZE","DOUZE","TREIZE","QUATORZE","QUINZE","SEIZE","DIX-SEPT","DIX-HUIT","DIX-NEUF"],u=["","","VINGT","TRENTE","QUARANTE","CINQUANTE","SOIXANTE","SOIXANTE","QUATRE-VINGT","QUATRE-VINGT"];function v(t){if(t<20)return g[t];const i=Math.floor(t/10),e=t%10;if(i===7||i===9){const n=i===7?"SOIXANTE":"QUATRE-VINGT";return e===1&&i===7?`${n}-ET-ONZE`:`${n}-${g[10+e]}`}return e===0?i===8?"QUATRE-VINGTS":u[i]:e===1&&i!==8?`${u[i]}-ET-UN`:`${u[i]}-${g[e]}`}function E(t){if(t<100)return v(t);const i=Math.floor(t/100),e=t%100,n=i===1?"CENT":`${g[i]} CENT${e===0&&i>1?"S":""}`;return e?`${n} ${v(e)}`:n}function $(t,i,e){return t===0?"":t===1&&i==="MILLE"?"MILLE":`${E(t)} ${t>1?e:i}`.trim()}function z(t){const i=Math.round((Number(t)||0)*100)/100,e=Math.floor(i),n=Math.round((i-e)*100);if(e===0&&n===0)return"ZERO DHS";const s=Math.floor(e/1e6),d=Math.floor(e%1e6/1e3),f=e%1e3,l=[];s&&l.push($(s,"MILLION","MILLIONS")),d&&l.push($(d,"MILLE","MILLE")),f&&l.push(E(f)),l.length||l.push("ZERO");let p=`${l.join(" ")} DHS`;return n&&(p+=` ET ${v(n)} CENTIME${n>1?"S":""}`),p.replace(/\s+/g," ").trim()}function H(t){return t.client_code?String(t.client_code):t.client_id?`CLT_${String(t.client_id).padStart(4,"0")}`:""}function P(t,i=!0){const e=O(t),n=Array.isArray(t.items)?t.items:[],s=n.map((o,b)=>`<tr class="item">
            <td class="c">${b+1}</td>
            <td class="c">${c(o.article_reference)}</td>
            <td class="left">${c(o.description)}</td>
            <td class="c">${c(U(o.unit))}</td>
            <td class="num">${R(o.quantity)}</td>
            <td class="num">${m(o.unit_price)}</td>
            <td class="c">${a(D(o))}</td>
            <td class="c">${a(F(t))}</td>
            <td class="num">${m(o.total)}</td>
        </tr>`);s.push(`<tr class="empty">
        <td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>
    </tr>`);const d=n.reduce((o,b)=>o+(Number(b.remise)||0),0),f=Number(t.tva)||0,l=e.city||"",p=String(t.invoice_date||"").trim(),T=l&&p?`${a(p)} à ${a(l)}`:a(p),N=H(t),S=z(t.total_ttc),h=i&&t.depot==="depot_b",y=t.depot==="depot_b",A=h?"":i?`<div class="head">
            <div class="brand">
              ${e.logo?`<img class="logo" src="${a(_())}" alt="Fatari">`:`<div class="logo-fallback">${a((e.name||"BX").slice(0,2))}</div>`}
              <div class="brand-text">
                <div class="co-name">${a(e.name)}</div>
                <div class="co-act">${a(e.activity)}</div>
                ${e.city?`<div class="co-city">${a(e.city)}</div>`:""}
              </div>
            </div>
          </div>`:'<div class="head head-plain"></div>',r=o=>String(o??"").trim()?a(String(o).trim()):"",I=h?"":i?`<div class="legal">
            Adresse: ${r(e.address)}
            &nbsp;|&nbsp; Tel: ${r(e.tel)}
            &nbsp;|&nbsp; Fax: ${r(e.fax)}
            &nbsp;|&nbsp; Email: ${r(e.email)}
            &nbsp;|&nbsp; Siteweb: ${r(e.website)}
            &nbsp;|&nbsp; Patente: ${r(e.patente)}
            &nbsp;|&nbsp; R.C: ${r(e.rc)}
            &nbsp;|&nbsp; I.F: ${r(e.ifisc)}
            &nbsp;|&nbsp; I.C.E:${e.ice?`<br>${r(e.ice)}`:""}
            &nbsp;|&nbsp; CNSS: ${r(e.cnss)}
            &nbsp;|&nbsp; C.B: ${r(e.cb)}
          </div>`:"";return`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<title>Facture ${a(t.reference||"")}</title>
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
  position: relative;
}
.sheet-fatari {
  height: 297mm;
  min-height: 297mm;
  padding: 38mm 12mm 22mm;
  overflow: hidden;
}
.sheet-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: fill;
  z-index: 0;
  pointer-events: none;
}
.sheet-fatari .sheet-bg {
  clip-path: inset(0 0 26mm 0);
}
.sheet-foot {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 28mm;
  overflow: hidden;
  z-index: 0;
  pointer-events: none;
}
.sheet-foot img {
  position: absolute;
  left: 0;
  bottom: -10mm;
  width: 100%;
  height: 297mm;
  object-fit: fill;
}
.sheet-fatari > *:not(.sheet-bg):not(.sheet-foot) { position: relative; z-index: 1; }
.sheet-fatari .doc-title { margin-top: 0; }
.sheet-fatari .table-wrap { min-height: 118mm; }
.sheet-fatari table.lines,
.sheet-fatari table.lines td { background: transparent; }
.sheet-fatari table.lines th,
.sheet-fatari .totals td.lbl { background: rgba(207, 207, 207, 0.82); }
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
.table-wrap { flex: 1 1 auto; height: 0; min-height: 148mm; position: relative; }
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
.fatari-sign {
  position: absolute;
  left: 2mm;
  bottom: -1mm;
  width: 52mm;
  height: auto;
  z-index: 2;
  pointer-events: none;
}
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
<div class="sheet${h?" sheet-fatari":""}">
  ${h?`<img class="sheet-bg" src="${a(x())}" alt=""><div class="sheet-foot"><img src="${a(x())}" alt=""></div>`:""}
  ${A}
  <div class="doc-title">Facture client</div>
  <div class="meta">
    <div>
      <div><b>Numéro :</b>&nbsp;&nbsp;${c(t.reference)}</div>
      <div><b>Date :</b>&nbsp;&nbsp;${T}</div>
    </div>
    <div class="right">
      <div><b>Code client:</b> ${c(N)}</div>
      <div><b>Nom client:</b> ${c(t.client_name)}</div>
      <div><b>ICE:</b> ${c(t.ice)}</div>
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
      ${s.join("")}
    </tbody>
  </table>
  ${y?`<img class="fatari-sign" src="${a(L())}" alt="Signature Fatari">`:""}
  </div>
  <div class="bottom">
    <div class="bottom-left">
      <div>Mode règlement: ${a(k(t))}</div>
      <div>N° /doc rég: ${c(t.payment_doc||"")}</div>
      <div style="margin-top:6px">Arrêter la présente commande à la somme de :</div>
      <div class="words">${a(S)}</div>
    </div>
    <table class="totals">
      <tr><td class="lbl">TOTAL HT</td><td class="val">${m(t.total_ht)}</td></tr>
      <tr><td class="lbl">TOTAL TVA</td><td class="val">${f?m(f):""}</td></tr>
      <tr><td class="lbl">TOTAL REMISE</td><td class="val">${d?m(d):""}</td></tr>
      <tr><td class="lbl">TOTAL TTC</td><td class="val">${m(t.total_ttc)}</td></tr>
    </table>
  </div>
  ${I}
</div>
</body></html>`}export{Q as M,z as a,P as b};
