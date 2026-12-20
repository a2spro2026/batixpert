import{r as c,a as T,j as e,h as ce,X as W,P as oe,e as Qe,B as J,R as Be}from"./main-Z-v8sNAT.js";import{o as Xe}from"./printDocument-DmhshNrg.js";import{u as Ke,a as Ze}from"./PageVisibility-CU99Otj3.js";import{M as Ge,a as Ye}from"./MobileRecordCard-rZ4997WN.js";import{T as We,a as Ae,t as Ie,d as Fe,b as Je}from"./TableChrome-CKRmOhCn.js";import{T as de}from"./trash-2-Kv11QtiF.js";import{P as Me}from"./pencil-BBGRcidv.js";import{P as me}from"./printer-Cln_NbYU.js";/* empty css            */const et={depot_b:{name:"STE FATARI ET ASSOCIES",activity:"MARCHAND DES MATERIAUX DE CONSTRUCTION",city:"MEKNES",address:"MEKNES",tel:"06",fax:"",email:"",website:"",patente:"18423251",rc:"60201",ifisc:"60108274",ice:"003390856000047",cnss:"",cb:"",logo:!0},depot_a:{name:"STE A. BOUYAHYA",activity:"MARCHAND DES MATERIAUX DE CONSTRUCTION",city:"",address:"",tel:"",fax:"",email:"",website:"",patente:"",rc:"",ifisc:"",ice:"",cnss:"",cb:"",logo:!1},depot_c:{name:"STE AABACH LILBINAE",activity:"MARCHAND DES MATERIAUX DE CONSTRUCTION",city:"",address:"",tel:"",fax:"",email:"",website:"",patente:"",rc:"",ifisc:"",ice:"",cnss:"",cb:"",logo:!1}};function u(a){return String(a??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function O(a){const l=Number(a)||0,[r,i]=l.toFixed(2).split(".");return`${r.replace(/\B(?=(\d{3})+(?!\d))/g," ")}.${i}`}function tt(a){const l=Number(a)||0,r=Math.abs(l*1e3-Math.round(l*1e3))<1e-9&&Math.round(l*1e3)%10!==0?3:2,[i,b]=l.toFixed(r).split(".");return`${i.replace(/\B(?=(\d{3})+(?!\d))/g," ")}.${b}`}function $(a){const l=String(a??"").trim();return l?u(l):""}function at(a){const l=String(a??"").trim();return l?{kg:"KG",u:"U",sac:"SAC",ml:"ML",tn:"T",t:"T",m:"M","m²":"M²","m³":"M³",m2:"M²",m3:"M³"}[l.toLowerCase()]||l.toUpperCase():""}function st(a){return et[a.depot]||{name:a.depot_label||"BatiXpert",activity:"MARCHAND DES MATERIAUX DE CONSTRUCTION",city:"",address:"",tel:"",fax:"",email:"",website:"",patente:"",rc:"",ifisc:"",ice:"",cnss:"",cb:"",logo:!1}}function lt(){return typeof window<"u"&&window.location?.origin?`${window.location.origin}/images/fatari-logo.png`:"/images/fatari-logo.png"}function rt(a){const l=Number(a.quantity)||0,r=Number(a.unit_price)||0,i=Number(a.remise)||0,b=l*r;return i<=0||b<=0?"":(i/b*100).toLocaleString("fr-FR",{maximumFractionDigits:2})}function nt(a){return(Number(a.tva)||0)<=0?"":"20"}function it(a){const l=String(a.payment_mode||a.client_reglement||"").trim();return l?{especes:"ESP",esp:"ESP",cheque:"CHQ",chq:"CHQ",virement:"VIR",vir:"VIR",carte:"EFF",eff:"EFF",vers:"VERS"}[l.toLowerCase()]||l.toUpperCase():""}const ee=["","UN","DEUX","TROIS","QUATRE","CINQ","SIX","SEPT","HUIT","NEUF","DIX","ONZE","DOUZE","TREIZE","QUATORZE","QUINZE","SEIZE","DIX-SEPT","DIX-HUIT","DIX-NEUF"],pe=["","","VINGT","TRENTE","QUARANTE","CINQUANTE","SOIXANTE","SOIXANTE","QUATRE-VINGT","QUATRE-VINGT"];function he(a){if(a<20)return ee[a];const l=Math.floor(a/10),r=a%10;if(l===7||l===9){const i=l===7?"SOIXANTE":"QUATRE-VINGT";return r===1&&l===7?`${i}-ET-ONZE`:`${i}-${ee[10+r]}`}return r===0?l===8?"QUATRE-VINGTS":pe[l]:r===1&&l!==8?`${pe[l]}-ET-UN`:`${pe[l]}-${ee[r]}`}function De(a){if(a<100)return he(a);const l=Math.floor(a/100),r=a%100,i=l===1?"CENT":`${ee[l]} CENT${r===0&&l>1?"S":""}`;return r?`${i} ${he(r)}`:i}function Re(a,l,r){return a===0?"":a===1&&l==="MILLE"?"MILLE":`${De(a)} ${a>1?r:l}`.trim()}function ct(a){const l=Math.round((Number(a)||0)*100)/100,r=Math.floor(l),i=Math.round((l-r)*100);if(r===0&&i===0)return"ZERO DHS";const b=Math.floor(r/1e6),v=Math.floor(r%1e6/1e3),F=r%1e3,f=[];b&&f.push(Re(b,"MILLION","MILLIONS")),v&&f.push(Re(v,"MILLE","MILLE")),F&&f.push(De(F)),f.length||f.push("ZERO");let C=`${f.join(" ")} DHS`;return i&&(C+=` ET ${he(i)} CENTIME${i>1?"S":""}`),C.replace(/\s+/g," ").trim()}function ot(a){return a.client_code?String(a.client_code):a.client_id?`CLT_${String(a.client_id).padStart(4,"0")}`:""}function dt(a,l=!0){const r=st(a),i=Array.isArray(a.items)?a.items:[],b=i.map((d,y)=>`<tr>
            <td class="c">${y+1}</td>
            <td class="c">${$(d.article_reference)}</td>
            <td class="left">${$(d.description)}</td>
            <td class="c">${$(at(d.unit))}</td>
            <td class="num">${tt(d.quantity)}</td>
            <td class="num">${O(d.unit_price)}</td>
            <td class="c">${u(rt(d))}</td>
            <td class="c">${u(nt(a))}</td>
            <td class="num">${O(d.total)}</td>
        </tr>`),F=Math.max(18,i.length)-i.length;for(let d=0;d<F;d+=1)b.push(`<tr class="empty">
            <td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>
        </tr>`);const f=i.reduce((d,y)=>d+(Number(y.remise)||0),0),C=Number(a.tva)||0,E=r.city||"",M=String(a.invoice_date||"").trim(),A=E&&M?`${u(M)} à ${u(E)}`:u(M),U=ot(a),o=ct(a.total_ttc),R=l?`<div class="head">
            <div class="brand">
              ${r.logo?`<img class="logo" src="${u(lt())}" alt="Fatari">`:`<div class="logo-fallback">${u((r.name||"BX").slice(0,2))}</div>`}
              <div class="brand-text">
                <div class="co-name">${u(r.name)}</div>
                <div class="co-act">${u(r.activity)}</div>
                ${r.city?`<div class="co-city">${u(r.city)}</div>`:""}
              </div>
            </div>
          </div>`:'<div class="head head-plain"></div>',m=d=>String(d??"").trim()?u(String(d).trim()):"",k=l?`<div class="legal">
            Adresse: ${m(r.address)}
            &nbsp;|&nbsp; Tel: ${m(r.tel)}
            &nbsp;|&nbsp; Fax: ${m(r.fax)}
            &nbsp;|&nbsp; Email: ${m(r.email)}
            &nbsp;|&nbsp; Siteweb: ${m(r.website)}
            &nbsp;|&nbsp; Patente: ${m(r.patente)}
            &nbsp;|&nbsp; R.C: ${m(r.rc)}
            &nbsp;|&nbsp; I.F: ${m(r.ifisc)}
            &nbsp;|&nbsp; I.C.E:${r.ice?`<br>${m(r.ice)}`:""}
            &nbsp;|&nbsp; CNSS: ${m(r.cnss)}
            &nbsp;|&nbsp; C.B: ${m(r.cb)}
          </div>`:"";return`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<title>Facture ${u(a.reference||"")}</title>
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
  height: 285mm;
  min-height: 285mm;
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
}
table.lines th, table.lines td {
  border: 1px solid #222;
  padding: 2px 4px;
  vertical-align: middle;
  font-size: 10.5px;
}
table.lines th {
  background: #d9d9d9;
  font-weight: 700;
  text-align: center;
  font-size: 10px;
}
table.lines td.c { text-align: center; }
table.lines td.left { text-align: left; }
table.lines td.num { text-align: right; font-variant-numeric: tabular-nums; }
table.lines tbody tr { height: 18px; }
table.lines tr.empty td { height: 18px; }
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
  width: 78mm;
  border-collapse: collapse;
  flex: none;
}
.totals td {
  border: 1px solid #222;
  padding: 3px 6px;
  font-size: 11px;
}
.totals td.lbl {
  width: 46%;
  background: #d9d9d9;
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
  ${R}
  <div class="doc-title">Facture client</div>
  <div class="meta">
    <div>
      <div><b>Numéro :</b>&nbsp;&nbsp;${$(a.reference)}</div>
      <div><b>Date :</b>&nbsp;&nbsp;${A}</div>
    </div>
    <div class="right">
      <div><b>Code client:</b> ${$(U)}</div>
      <div><b>Nom client:</b> ${$(a.client_name)}</div>
      <div><b>ICE:</b> ${$(a.ice)}</div>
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
      ${b.join("")}
    </tbody>
  </table>
  </div>
  <div class="bottom">
    <div class="bottom-left">
      <div>Mode règlement: ${u(it(a))}</div>
      <div>N° /doc rég: ${$(a.payment_doc||"")}</div>
      <div style="margin-top:6px">Arrêter la présente commande à la somme de :</div>
      <div class="words">${u(o)}</div>
    </div>
    <table class="totals">
      <tr><td class="lbl">TOTAL HT</td><td class="val">${O(a.total_ht)}</td></tr>
      <tr><td class="lbl">TOTAL TVA</td><td class="val">${C?O(C):""}</td></tr>
      <tr><td class="lbl">TOTAL REMISE</td><td class="val">${f?O(f):""}</td></tr>
      <tr><td class="lbl">TOTAL TTC</td><td class="val">${O(a.total_ttc)}</td></tr>
    </table>
  </div>
  ${k}
</div>
</body></html>`}const mt=[{value:"especes",label:"ESP"},{value:"cheque",label:"CHQ"},{value:"virement",label:"VIR"},{value:"carte",label:"EFF"}],xe={amount_basis:"TTC",method:"especes",numero:"",banque:"",nom_tire:"",date_encaiss:""},Pe=[{value:"depot_a",label:"Ste A. BOUYAHYA"},{value:"depot_b",label:"Ste Fatari et Associes"},{value:"depot_c",label:"Ste Aabach Lilbinae"}],z=()=>({key:`${Date.now()}-${Math.random().toString(36).slice(2,7)}`,article_reference:"",description:"",quantity:"1",unit_price:"",remise:"0"}),ue={depot:"",reference:"",invoice_date:"",client_name:"",invoice_type:"Facture",ice:""};function S(a){return(Number(a)||0).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})}function pt(a){return(Number(a)||0).toLocaleString("fr-FR",{maximumFractionDigits:3})}function be(a){const l=parseFloat(String(a.quantity).replace(",","."))||0,r=parseFloat(String(a.unit_price).replace(",","."))||0,i=parseFloat(String(a.remise).replace(",","."))||0;return Math.max(l*r-i,0)}const g="w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-2.5 py-2 text-xs outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy",Q="w-full rounded-md border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-1.5 py-1 text-[11px] text-center outline-none focus:ring-1 focus:ring-brand-navy/30";function x({label:a,children:l}){return e.jsxs("div",{className:"min-w-0",children:[e.jsx("label",{className:"field-label field-label-compact",children:a}),l]})}function xt(a,l=!0){return dt(a,l)}function kt(){const a=Ke({actions:!0,kpi:!0,filters:!0}),[l,r]=c.useState({mois:"",depot:""}),[i,b]=c.useState([]),[v,F]=c.useState({date_raw:"",types:["Facture"],ices:[]}),[f,C]=c.useState({count:0,total_ttc:0}),[E,M]=c.useState(!0),[A,U]=c.useState(!1),[o,R]=c.useState(ue),[m,k]=c.useState([z()]),[d,y]=c.useState([]),[Le,ge]=c.useState(!1),[fe,I]=c.useState([]),[Oe,ve]=c.useState(!1),[ye,Ne]=c.useState(!1),[je,q]=c.useState(""),[B,te]=c.useState(null),[h,ke]=c.useState(null),[p,ae]=c.useState(xe),[we,se]=c.useState(!1),[Se,X]=c.useState(""),[K,P]=c.useState(null),Ce=(t,s)=>r(n=>({...n,[t]:s})),_=(t,s)=>R(n=>({...n,[t]:s})),D=(t,s)=>ae(n=>({...n,[t]:s})),w=p.method==="especes",Z=c.useMemo(()=>{if(!h)return 0;const t=Number(h.solde)||Math.max((Number(h.total_ttc)||0)-(Number(h.amount_paid)||0),0);return p.amount_basis==="HT"||p.amount_basis==="Exonere"?Math.round(Math.min(Number(h.total_ht)||0,t)*100)/100:Math.round(t*100)/100},[h,p.amount_basis]),H=c.useCallback(()=>{T.get("/client-invoices/meta").then(t=>F(t.data??{})).catch(()=>{})},[]),L=c.useCallback(()=>{M(!0);const t={};l.mois&&(t.mois=l.mois),l.depot&&(t.depot=l.depot),T.get("/client-invoices",{params:t}).then(s=>{b(s.data.data??[]),C({count:Number(s.data.meta?.count)||0,total_ttc:Number(s.data.meta?.total_ttc)||0})}).catch(()=>{b([]),C({count:0,total_ttc:0})}).finally(()=>M(!1))},[l]);c.useEffect(()=>{H()},[H]),c.useEffect(()=>{L()},[L]);const le=c.useCallback(async t=>{if(!t){y([]);return}ge(!0);try{const n=((await T.get("/supplier-invoices/stock",{params:{depot:t}})).data.data??[]).filter(j=>Number(j.stock_actuel)>5e-4);y(n)}catch{y([])}finally{ge(!1)}},[]),G=c.useCallback(async t=>{if(!t){I([]);return}ve(!0);try{const s=await T.get("/client-invoices",{params:{depot:t}});I(s.data.data??[])}catch{I([])}finally{ve(!1)}},[]);c.useEffect(()=>{A&&o.depot&&(le(o.depot),G(o.depot)),o.depot||(y([]),I([]))},[A,o.depot,le,G]);const Ue=()=>{te(null),R({...ue,invoice_date:v.date_raw||new Date().toISOString().slice(0,10),invoice_type:"Facture"}),k([z()]),q(""),y([]),I([]),U(!0),H()},_e=t=>{te(t.id),R({depot:t.depot||"",reference:t.reference||"",invoice_date:t.invoice_date_raw||"",client_name:t.client_name==="—"?"":t.client_name||"",invoice_type:t.invoice_type||"Facture",ice:t.ice||""});const s=(t.items||[]).map(n=>({key:`${n.id||Date.now()}-${Math.random().toString(36).slice(2,7)}`,article_reference:n.article_reference||"",description:n.description||"",quantity:String(n.quantity??"1"),unit_price:String(n.unit_price??""),remise:String(n.remise??"0")}));k(s.length?s:[z()]),q(""),y([]),I([]),U(!0),H()},re=()=>{U(!1),te(null),q(""),R(ue),k([z()]),y([]),I([])},Te=t=>{t.status==="payee"||(Number(t.solde)||0)<=.009||(ke(t),ae({...xe}),X(""),P(null))},Y=()=>{ke(null),ae({...xe}),X(""),se(!1)},qe=async t=>{if(t.preventDefault(),!(!h||Z<=0)){se(!0),X("");try{const s={invoice_id:h.id,amount:Z,payment_date:h.invoice_date_raw||new Date().toISOString().slice(0,10),method:p.method,reference:h.reference||null,amount_basis:p.amount_basis};w||(s.numero=p.numero||null,s.banque=p.banque||null,s.nom_tire=p.nom_tire||null,s.date_encaiss=p.date_encaiss||null),await T.post("/invoice-payments",s),Y(),L(),A&&o.depot&&G(o.depot)}catch(s){X(s.response?.data?.message||s.response?.data?.errors?.amount?.[0]||"Paiement impossible.")}finally{se(!1)}}},$e=t=>{if(!K)return;const s=K;P(null),Xe(xt(s,t),{title:`Facture ${s.reference||""}`,fileName:`facture-${s.reference||s.id}`})},He=t=>{_("client_name",t);const s=(v.ices||[]).find(n=>String(n.name||"").trim().toLowerCase()===String(t||"").trim().toLowerCase());s?.ice&&_("ice",s.ice)},Ve=t=>{k(s=>{const n=s.findIndex(N=>!N.description&&!N.article_reference),j={key:`${Date.now()}-${Math.random().toString(36).slice(2,7)}`,article_reference:t.reference||"",description:t.designation||"",quantity:"1",unit_price:"",remise:"0"};if(n>=0){const N=[...s];return N[n]={...N[n],...j,key:N[n].key},N}return[...s,j]})},V=(t,s,n)=>{k(j=>j.map(N=>N.key===t?{...N,[s]:n}:N))},ne=c.useMemo(()=>{const t=m.reduce((n,j)=>n+be(j),0),s=t*.2;return{ht:t,tva:s,ttc:t+s}},[m]),ze=async t=>{t.preventDefault(),q(""),Ne(!0);const s={depot:o.depot,reference:o.reference,invoice_date:o.invoice_date,client_name:o.client_name,invoice_type:o.invoice_type||null,ice:o.ice||null,items:m.map(n=>({article_reference:n.article_reference||null,description:n.description,quantity:parseFloat(String(n.quantity).replace(",","."))||0,unit_price:parseFloat(String(n.unit_price).replace(",","."))||0,remise:parseFloat(String(n.remise).replace(",","."))||0}))};try{B?await T.put(`/client-invoices/${B}`,s):await T.post("/client-invoices",s),re(),L(),H()}catch(n){q(n.response?.data?.message||"Impossible d'enregistrer la facture.")}finally{Ne(!1)}},Ee=async t=>{if(window.confirm(`Supprimer la facture ${t.reference} ?`))try{await T.delete(`/client-invoices/${t.id}`),L()}catch{window.alert("Suppression impossible.")}},ie=["Date","N° Facture","Compte","Client","Type","ICE","Total TTC","Actions"];return e.jsxs("div",{className:"flex flex-col flex-1 min-h-0 h-full overflow-y-auto overscroll-contain gap-3",children:[!A&&e.jsx("div",{className:"flex items-center justify-end shrink-0",children:e.jsx(Ze,{hasActions:a.hasActions,hasKpi:a.hasKpi,hasFilters:a.hasFilters,showActions:a.showActions,showKpi:a.showKpi,showFilters:a.showFilters,onToggleActions:a.toggleActions,onToggleKpi:a.toggleKpi,onToggleFilters:a.toggleFilters})}),A?e.jsxs("form",{onSubmit:ze,className:"glass-card p-3 sm:p-4 shadow-card border border-slate-200/60 dark:border-slate-700/60 space-y-3 flex-1 min-h-0 flex flex-col",children:[e.jsxs("div",{className:"flex items-center justify-between gap-2 shrink-0",children:[e.jsxs("h3",{className:"text-sm font-bold uppercase tracking-wide text-brand-navy dark:text-orange-400 flex items-center gap-2",children:[e.jsx(ce,{className:"w-4 h-4"})," ",B?"Modifier facture vente":"Saisie facture vente"]}),e.jsx("button",{type:"button",onClick:re,className:"p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20",children:e.jsx(W,{className:"w-4 h-4"})})]}),je&&e.jsx("div",{className:"px-3 py-2 rounded-lg text-sm bg-red-50 text-red-700 border border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800 shrink-0",children:je}),e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-3 gap-2.5 shrink-0",children:[e.jsx(x,{label:"Compte",children:e.jsxs("select",{required:!0,value:o.depot,onChange:t=>_("depot",t.target.value),className:g,children:[e.jsx("option",{value:"",children:"Sélectionner…"}),Pe.map(t=>e.jsx("option",{value:t.value,children:t.label},t.value))]})}),e.jsx(x,{label:"N° Facture",children:e.jsx("input",{required:!0,value:o.reference,onChange:t=>_("reference",t.target.value),className:g,placeholder:"Ex: FV-2026-001"})}),e.jsx(x,{label:"Date",children:e.jsx("input",{required:!0,type:"date",value:o.invoice_date,onChange:t=>_("invoice_date",t.target.value),className:g})})]}),e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-3 gap-2.5 shrink-0",children:[e.jsxs(x,{label:"Nom client",children:[e.jsx("input",{required:!0,list:"facture-ventes-clients",value:o.client_name,onChange:t=>He(t.target.value),className:g}),e.jsx("datalist",{id:"facture-ventes-clients",children:(v.ices||[]).map(t=>e.jsx("option",{value:t.name},`${t.name}-${t.ice}`))})]}),e.jsx(x,{label:"Type",children:e.jsx("select",{value:o.invoice_type,onChange:t=>_("invoice_type",t.target.value),className:g,children:(v.types||["Facture"]).map(t=>e.jsx("option",{value:t,children:t},t))})}),e.jsxs(x,{label:"ICE",children:[e.jsx("input",{list:"facture-ventes-ices",value:o.ice,onChange:t=>_("ice",t.target.value),className:g,placeholder:"ICE client"}),e.jsx("datalist",{id:"facture-ventes-ices",children:(v.ices||[]).map(t=>e.jsx("option",{value:t.ice,children:t.name},`ice-${t.name}-${t.ice}`))})]})]}),e.jsxs("div",{className:"grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(220px,280px)] gap-3 min-h-0 flex-1",children:[e.jsxs("div",{className:"rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col min-h-[280px]",children:[e.jsxs("div",{className:"px-3 py-2 bg-[#1e3a5f] text-white flex items-center justify-between shrink-0 border-b-2 border-brand-orange",children:[e.jsx("p",{className:"text-[11px] font-bold uppercase tracking-wide",children:"Tableau de saisie"}),e.jsxs("button",{type:"button",onClick:()=>k(t=>[...t,z()]),className:"inline-flex items-center gap-1 text-[11px] font-bold text-white/90 hover:text-white",children:[e.jsx(oe,{className:"w-3.5 h-3.5"})," Ligne"]})]}),e.jsx("div",{className:"overflow-auto flex-1 min-h-0",children:e.jsxs("table",{className:"w-full text-xs table-fixed min-w-[720px]",children:[e.jsxs("colgroup",{children:[e.jsx("col",{style:{width:"16%"}}),e.jsx("col",{style:{width:"16%"}}),e.jsx("col",{style:{width:"16%"}}),e.jsx("col",{style:{width:"16%"}}),e.jsx("col",{style:{width:"16%"}}),e.jsx("col",{style:{width:"16%"}}),e.jsx("col",{style:{width:"4%"}})]}),e.jsx("thead",{className:"sticky top-0 z-10",children:e.jsx("tr",{className:"bg-[#1e3a5f]",children:["Réf","Désignation","Qté","Prix/U","Remise","Sous-total",""].map(t=>e.jsx("th",{className:"px-1.5 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.08em] text-white border-b-2 border-brand-orange",children:t},t||"x"))})}),e.jsx("tbody",{children:m.map(t=>e.jsxs("tr",{className:"border-b border-slate-100 dark:border-slate-800",children:[e.jsx("td",{className:"px-1 py-1 align-middle",children:e.jsx("input",{value:t.article_reference,onChange:s=>V(t.key,"article_reference",s.target.value),className:Q})}),e.jsx("td",{className:"px-1 py-1 align-middle",children:e.jsx("input",{required:!0,value:t.description,onChange:s=>V(t.key,"description",s.target.value),className:Q})}),e.jsx("td",{className:"px-1 py-1 align-middle",children:e.jsx("input",{required:!0,value:t.quantity,onChange:s=>V(t.key,"quantity",s.target.value),className:Q})}),e.jsx("td",{className:"px-1 py-1 align-middle",children:e.jsx("input",{required:!0,value:t.unit_price,onChange:s=>V(t.key,"unit_price",s.target.value),className:Q})}),e.jsx("td",{className:"px-1 py-1 align-middle",children:e.jsx("input",{value:t.remise,onChange:s=>V(t.key,"remise",s.target.value),className:Q})}),e.jsx("td",{className:"px-1.5 py-1 align-middle",children:e.jsx("div",{className:"w-full rounded-md border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900/50 px-1.5 py-1 text-[11px] text-center font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap overflow-hidden text-ellipsis",title:S(be(t)),children:S(be(t))})}),e.jsx("td",{className:"px-0.5 py-1 text-center align-middle",children:e.jsx("button",{type:"button",disabled:m.length<=1,onClick:()=>k(s=>s.filter(n=>n.key!==t.key)),className:"p-1 text-slate-400 hover:text-red-600 disabled:opacity-30",children:e.jsx(de,{className:"w-3.5 h-3.5"})})})]},t.key))})]})}),e.jsxs("div",{className:"flex flex-wrap justify-end gap-4 px-3 py-2 text-xs bg-[#1e3a5f]/[0.06] dark:bg-slate-900/40 border-t border-slate-200 dark:border-slate-700 shrink-0",children:[e.jsxs("span",{children:["HT : ",e.jsx("strong",{children:S(ne.ht)})]}),e.jsxs("span",{children:["TVA : ",e.jsx("strong",{children:S(ne.tva)})]}),e.jsxs("span",{children:["TTC : ",e.jsx("strong",{className:"text-orange-600",children:S(ne.ttc)})]})]})]}),e.jsxs("div",{className:"flex flex-col gap-2 min-h-0 max-h-[520px]",children:[e.jsxs("div",{className:"rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col min-h-[140px] flex-1",children:[e.jsxs("div",{className:"px-2.5 py-2 bg-[#1e3a5f] text-white flex items-center justify-between shrink-0 gap-1 border-b-2 border-brand-orange",children:[e.jsxs("p",{className:"text-[10px] font-bold uppercase tracking-wide flex items-center gap-1 truncate",children:[e.jsx(ce,{className:"w-3 h-3 shrink-0"})," Factures compte"]}),o.depot&&e.jsx("button",{type:"button",onClick:()=>G(o.depot),className:"text-[9px] font-semibold text-white/80 hover:text-white shrink-0",children:"↻"})]}),e.jsx("div",{className:"overflow-auto flex-1 min-h-0",children:o.depot?e.jsxs("table",{className:"w-full text-[10px] table-fixed",children:[e.jsx("thead",{className:"sticky top-0 z-10",children:e.jsxs("tr",{className:"bg-[#1e3a5f]",children:[e.jsx("th",{className:"px-1 py-2 text-center text-white font-bold uppercase tracking-wide border-b-2 border-brand-orange",children:"N° Fact"}),e.jsx("th",{className:"px-1 py-2 text-center text-white font-bold uppercase tracking-wide border-b-2 border-brand-orange",children:"Date"}),e.jsx("th",{className:"px-1 py-2 text-center text-white font-bold uppercase tracking-wide border-b-2 border-brand-orange",children:"Client"})]})}),e.jsx("tbody",{children:Oe?e.jsx("tr",{children:e.jsx("td",{colSpan:3,className:"px-2 py-4 text-center text-slate-400",children:"…"})}):fe.length?fe.map(t=>e.jsxs("tr",{className:"border-b border-slate-100 dark:border-slate-800 cursor-pointer hover:bg-indigo-50/60 dark:hover:bg-slate-800/60",title:"Réutiliser ce N° comme base",onClick:()=>_("reference",t.reference||""),children:[e.jsx("td",{className:"px-1.5 py-1 text-center font-mono font-bold text-brand-navy dark:text-orange-400",children:t.reference||"—"}),e.jsx("td",{className:"px-1 py-1 text-center text-slate-600 dark:text-slate-300",children:t.invoice_date||"—"}),e.jsx("td",{className:"px-1 py-1 text-center truncate max-w-[90px]",title:t.client_name||"",children:t.client_name||"—"})]},t.id)):e.jsx("tr",{children:e.jsx("td",{colSpan:3,className:"px-2 py-4 text-center text-slate-400",children:"Aucune facture"})})})]}):e.jsx("p",{className:"px-2 py-5 text-center text-[11px] text-slate-400",children:"Choisir un compte"})})]}),e.jsxs("div",{className:"rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col min-h-[140px] flex-1",children:[e.jsxs("div",{className:"px-2.5 py-2 bg-[#1e3a5f] text-white flex items-center justify-between shrink-0 gap-1 border-b-2 border-brand-orange",children:[e.jsxs("p",{className:"text-[10px] font-bold uppercase tracking-wide flex items-center gap-1 truncate",children:[e.jsx(Qe,{className:"w-3 h-3 shrink-0"})," Stock dispo"]}),o.depot&&e.jsx("button",{type:"button",onClick:()=>le(o.depot),className:"text-[9px] font-semibold text-white/80 hover:text-white shrink-0",children:"↻"})]}),e.jsx("div",{className:"overflow-auto flex-1 min-h-0",children:o.depot?e.jsxs("table",{className:"w-full text-[10px] table-fixed",children:[e.jsx("thead",{className:"sticky top-0 z-10",children:e.jsxs("tr",{className:"bg-[#1e3a5f]",children:[e.jsx("th",{className:"px-1 py-2 text-center text-white font-bold uppercase tracking-wide border-b-2 border-brand-orange",children:"Art."}),e.jsx("th",{className:"px-1 py-2 text-center text-white font-bold uppercase tracking-wide border-b-2 border-brand-orange",children:"Qté"}),e.jsx("th",{className:"px-1 py-2 text-center text-white font-bold uppercase tracking-wide border-b-2 border-brand-orange w-7"})]})}),e.jsx("tbody",{children:Le?e.jsx("tr",{children:e.jsx("td",{colSpan:3,className:"px-2 py-4 text-center text-slate-400",children:"…"})}):d.length?d.map(t=>e.jsxs("tr",{className:"border-b border-slate-100 dark:border-slate-800 hover:bg-emerald-50/50 dark:hover:bg-slate-800/50",children:[e.jsxs("td",{className:"px-1.5 py-1 text-left leading-tight",children:[e.jsx("div",{className:"font-mono text-[9px] text-brand-navy dark:text-orange-400 truncate",children:t.reference||"—"}),e.jsx("div",{className:"truncate text-slate-700 dark:text-slate-200",title:t.designation||"",children:t.designation||"—"})]}),e.jsx("td",{className:"px-1 py-1 text-center font-bold tabular-nums text-emerald-700 dark:text-emerald-400",children:pt(t.stock_actuel)}),e.jsx("td",{className:"px-0.5 py-1 text-center",children:e.jsx("button",{type:"button",onClick:()=>Ve(t),className:"inline-flex rounded bg-brand-navy/10 text-brand-navy dark:bg-orange-500/15 dark:text-orange-400 p-0.5",title:"Ajouter à la saisie",children:e.jsx(oe,{className:"w-3 h-3"})})})]},t.article_key||`${t.reference}-${t.designation}`)):e.jsx("tr",{children:e.jsx("td",{colSpan:3,className:"px-2 py-4 text-center text-slate-400",children:"Vide"})})})]}):e.jsx("p",{className:"px-2 py-5 text-center text-[11px] text-slate-400",children:"Choisir un compte"})})]})]})]}),e.jsxs("div",{className:"flex justify-end gap-2 shrink-0 pt-1",children:[e.jsx("button",{type:"button",onClick:re,className:"btn-muted text-sm",children:"Annuler"}),e.jsx("button",{type:"submit",disabled:ye,className:"btn-primary text-sm",children:ye?"Enregistrement…":B?"Enregistrer":"Valider"})]})]}):e.jsxs(We,{title:"Factures de vente",count:i.length,tone:"navy",visibility:a,className:"flex min-h-0 min-w-0 flex-1 flex-col",actions:e.jsxs("button",{type:"button",onClick:Ue,className:Je,children:[e.jsx(oe,{className:"w-4 h-4"})," Nouvelle facture"]}),filters:e.jsxs(e.Fragment,{children:[e.jsx("input",{type:"month",value:l.mois,onChange:t=>Ce("mois",t.target.value),className:`${Ie} w-36`,title:"Mois"}),e.jsxs("select",{value:l.depot,onChange:t=>Ce("depot",t.target.value),className:`${Ie} w-40`,title:"Compte",children:[e.jsx("option",{value:"",className:"text-slate-900",children:"Tous les comptes"}),Pe.map(t=>e.jsx("option",{value:t.value,className:"text-slate-900",children:t.label},t.value))]}),e.jsx("button",{type:"button",onClick:L,disabled:E,className:Fe,title:"Actualiser",children:e.jsx(Be,{className:`w-3.5 h-3.5 ${E?"animate-spin":""}`})}),e.jsx("button",{type:"button",onClick:()=>r({mois:"",depot:""}),className:Fe,title:"Réinitialiser",children:e.jsx(W,{className:"w-3.5 h-3.5"})})]}),kpis:e.jsxs(e.Fragment,{children:[e.jsx(Ae,{label:"Factures",value:f.count,icon:ce,tone:"white"}),e.jsx(Ae,{label:"Total TTC",value:S(f.total_ttc),icon:J,tone:"emerald"})]}),children:[e.jsx("div",{className:"lg:hidden flex-1 min-h-0 min-w-0 overflow-y-auto overscroll-contain touch-pan-y",children:e.jsx(Ge,{loading:E,empty:"Aucune facture de vente",children:i.map(t=>{const s=t.status==="payee"||(Number(t.solde)||0)<=.009;return e.jsx(Ye,{className:s?"border-emerald-300/70 dark:border-emerald-700/60":"",title:t.reference||"—",subtitle:t.client_name||"—",badge:e.jsx("span",{className:`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${s?"bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300":"bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"}`,children:s?"Payée":"Ouverte"}),metrics:[{label:"TTC",value:S(t.total_ttc),className:s?"text-emerald-700 dark:text-emerald-300":"text-brand-navy dark:text-orange-400"},{label:"Compte",value:t.depot_label||"—",className:"text-slate-700 dark:text-slate-200"},{label:"Type",value:t.invoice_type||"—",className:"text-slate-700 dark:text-slate-200"}],fields:[{label:"Date",value:t.invoice_date||"—"},{label:"ICE",value:t.ice||"—",full:!0}],actions:[...a.canSaisir?[{label:"Modifier",icon:Me,color:"amber",onClick:()=>_e(t)}]:[],...a.canSaisir&&!s?[{label:"Payer",icon:J,color:"emerald",onClick:()=>Te(t)}]:[],...a.canImprimer?[{label:"Imprimer",icon:me,color:"slate",onClick:()=>P(t)}]:[],...a.canSupprimer?[{label:"Supprimer",icon:de,color:"red",onClick:()=>Ee(t)}]:[]]},t.id)})})}),e.jsx("div",{className:"hidden lg:block overflow-x-auto",children:e.jsxs("table",{className:"w-full text-sm min-w-[900px]",children:[e.jsx("thead",{children:e.jsx("tr",{className:"bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700",children:ie.map(t=>e.jsx("th",{className:"px-3 py-3 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400 text-center",children:t},t))})}),e.jsx("tbody",{className:"divide-y divide-slate-100 dark:divide-slate-800",children:E?[...Array(4)].map((t,s)=>e.jsx("tr",{children:ie.map((n,j)=>e.jsx("td",{className:"px-3 py-3",children:e.jsx("div",{className:"h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mx-auto max-w-[70px]"})},j))},s)):i.length?i.map(t=>{const s=t.status==="payee"||(Number(t.solde)||0)<=.009;return e.jsxs("tr",{className:s?"bg-emerald-50/90 dark:bg-emerald-900/25 hover:bg-emerald-100/90 dark:hover:bg-emerald-900/35":"hover:bg-blue-50/40 dark:hover:bg-slate-800/40",children:[e.jsx("td",{className:"px-3 py-2.5 text-center",children:t.invoice_date||"—"}),e.jsx("td",{className:"px-3 py-2.5 text-center font-mono text-xs font-semibold text-brand-navy dark:text-orange-400",children:t.reference}),e.jsx("td",{className:"px-3 py-2.5 text-center text-xs",children:t.depot_label||"—"}),e.jsx("td",{className:"px-3 py-2.5 text-center font-medium",children:t.client_name||"—"}),e.jsx("td",{className:"px-3 py-2.5 text-center text-xs",children:t.invoice_type||"—"}),e.jsx("td",{className:"px-3 py-2.5 text-center text-xs",children:t.ice||"—"}),e.jsx("td",{className:`px-3 py-2.5 text-center tabular-nums font-semibold ${s?"text-emerald-800 dark:text-emerald-300":"text-emerald-700 dark:text-emerald-400"}`,children:S(t.total_ttc)}),e.jsx("td",{className:"px-3 py-2.5 text-center",children:e.jsxs("div",{className:"inline-flex items-center justify-center gap-0.5 relative",children:[a.canSaisir&&e.jsx("button",{type:"button",onClick:()=>_e(t),className:"p-1.5 rounded-lg text-slate-500 hover:text-brand-navy hover:bg-slate-100 dark:hover:bg-slate-800",title:"Modifier",children:e.jsx(Me,{className:"w-3.5 h-3.5"})}),a.canSaisir&&e.jsx("button",{type:"button",disabled:s,onClick:()=>Te(t),className:"p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 disabled:opacity-30 disabled:cursor-not-allowed",title:"Payer",children:e.jsx(J,{className:"w-3.5 h-3.5"})}),a.canImprimer&&e.jsx("button",{type:"button",onClick:()=>P(t),className:"p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800",title:"Imprimer",children:e.jsx(me,{className:"w-3.5 h-3.5"})}),a.canSupprimer&&e.jsx("button",{type:"button",onClick:()=>Ee(t),className:"p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20",title:"Supprimer",children:e.jsx(de,{className:"w-3.5 h-3.5"})})]})})]},t.id)}):e.jsx("tr",{children:e.jsx("td",{colSpan:ie.length,className:"px-4 py-12 text-center text-slate-400",children:"Aucune facture de vente"})})})]})})]}),K&&e.jsx("div",{className:"fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50",onClick:()=>P(null),children:e.jsxs("div",{onClick:t=>t.stopPropagation(),className:"w-full max-w-xs rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden",children:[e.jsxs("div",{className:"px-4 py-3 bg-[#1e3a5f] border-b-2 border-brand-orange flex items-center justify-between",children:[e.jsxs("h3",{className:"text-sm font-bold text-white uppercase tracking-wide flex items-center gap-2",children:[e.jsx(me,{className:"w-4 h-4"})," Imprimer"]}),e.jsx("button",{type:"button",onClick:()=>P(null),className:"p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10",children:e.jsx(W,{className:"w-4 h-4"})})]}),e.jsxs("div",{className:"p-4 space-y-2",children:[e.jsxs("p",{className:"text-xs text-slate-500 dark:text-slate-400 text-center mb-1",children:["Facture ",e.jsx("span",{className:"font-mono font-semibold text-slate-700 dark:text-slate-200",children:K.reference})]}),e.jsx("button",{type:"button",onClick:()=>$e(!0),className:"w-full rounded-lg border border-slate-200 dark:border-slate-600 px-3 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800",children:"Avec en-tête"}),e.jsx("button",{type:"button",onClick:()=>$e(!1),className:"w-full rounded-lg border border-slate-200 dark:border-slate-600 px-3 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800",children:"Sans en-tête"})]})]})}),h&&e.jsx("div",{className:"fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50",onClick:Y,children:e.jsxs("form",{onSubmit:qe,onClick:t=>t.stopPropagation(),className:"w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden",children:[e.jsxs("div",{className:"px-4 py-3 bg-[#1e3a5f] border-b-2 border-brand-orange flex items-center justify-between",children:[e.jsxs("h3",{className:"text-sm font-bold text-white uppercase tracking-wide flex items-center gap-2",children:[e.jsx(J,{className:"w-4 h-4"})," Paiement facture"]}),e.jsx("button",{type:"button",onClick:Y,className:"p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10",children:e.jsx(W,{className:"w-4 h-4"})})]}),e.jsxs("div",{className:"p-4 space-y-3",children:[Se&&e.jsx("div",{className:"px-3 py-2 rounded-lg text-xs bg-red-50 text-red-700 border border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800",children:Se}),e.jsxs("div",{className:"grid grid-cols-2 gap-2.5",children:[e.jsx(x,{label:"Date facture",children:e.jsx("input",{readOnly:!0,value:h.invoice_date||"",className:`${g} bg-slate-50 dark:bg-slate-800/80`})}),e.jsx(x,{label:"Réf N°",children:e.jsx("input",{readOnly:!0,value:h.reference||"",className:`${g} bg-slate-50 dark:bg-slate-800/80 font-mono`})})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-2.5",children:[e.jsx(x,{label:"Montant",children:e.jsx("input",{readOnly:!0,value:S(Z),className:`${g} bg-slate-50 dark:bg-slate-800/80 font-bold tabular-nums text-emerald-700 dark:text-emerald-400`})}),e.jsx(x,{label:"Base",children:e.jsx("div",{className:"flex rounded-lg border border-slate-200 dark:border-slate-600 overflow-hidden",children:[{value:"TTC",label:"TTC"},{value:"HT",label:"HT"},{value:"Exonere",label:"Exonéré"}].map(t=>e.jsx("button",{type:"button",onClick:()=>D("amount_basis",t.value),className:`flex-1 px-1.5 py-2 text-[11px] font-bold transition-colors ${p.amount_basis===t.value?"bg-brand-navy text-white":"bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"}`,children:t.label},t.value))})})]}),e.jsx(x,{label:"Type",children:e.jsx("div",{className:"flex rounded-lg border border-slate-200 dark:border-slate-600 overflow-hidden",children:mt.map(t=>e.jsx("button",{type:"button",onClick:()=>D("method",t.value),className:`flex-1 px-1.5 py-2 text-[11px] font-bold transition-colors ${p.method===t.value?"bg-emerald-600 text-white":"bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"}`,children:t.label},t.value))})}),e.jsxs("div",{className:"grid grid-cols-2 gap-2.5",children:[e.jsx(x,{label:"N°",children:e.jsx("input",{value:p.numero,onChange:t=>D("numero",t.target.value),disabled:w,className:`${g} ${w?"bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed":""}`})}),e.jsx(x,{label:"Bnq",children:e.jsx("input",{value:p.banque,onChange:t=>D("banque",t.target.value),disabled:w,className:`${g} ${w?"bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed":""}`})})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-2.5",children:[e.jsx(x,{label:"Nom tiré",children:e.jsx("input",{value:p.nom_tire,onChange:t=>D("nom_tire",t.target.value),disabled:w,className:`${g} ${w?"bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed":""}`})}),e.jsx(x,{label:"Date encaiss.",children:e.jsx("input",{type:"date",value:p.date_encaiss,onChange:t=>D("date_encaiss",t.target.value),disabled:w,className:`${g} ${w?"bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed":""}`})})]}),e.jsxs("div",{className:"flex justify-end gap-2 pt-1",children:[e.jsx("button",{type:"button",onClick:Y,className:"btn-muted text-sm",children:"Annuler"}),e.jsx("button",{type:"submit",disabled:we||Z<=0,className:"btn-primary text-sm",children:we?"…":"Valider"})]})]})]})})]})}export{kt as default};
