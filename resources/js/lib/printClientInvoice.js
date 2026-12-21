/** Impression « Facture client » — modèle Ste Fatari et Associés. */

const COMPANIES = {
    depot_b: {
        name: 'STE FATARI ET ASSOCIES',
        activity: 'MARCHAND DES MATERIAUX DE CONSTRUCTION',
        city: 'MEKNES',
        address: 'MEKNES',
        tel: '06',
        fax: '',
        email: '',
        website: '',
        patente: '18423251',
        rc: '60201',
        ifisc: '60108274',
        ice: '003390856000047',
        cnss: '',
        cb: '',
        logo: true,
    },
    depot_a: {
        name: 'STE A. BOUYAHYA',
        activity: 'MARCHAND DES MATERIAUX DE CONSTRUCTION',
        city: '',
        address: '',
        tel: '',
        fax: '',
        email: '',
        website: '',
        patente: '',
        rc: '',
        ifisc: '',
        ice: '',
        cnss: '',
        cb: '',
        logo: false,
    },
    depot_c: {
        name: 'STE AABACH LILBINAE',
        activity: 'MARCHAND DES MATERIAUX DE CONSTRUCTION',
        city: '',
        address: '',
        tel: '',
        fax: '',
        email: '',
        website: '',
        patente: '',
        rc: '',
        ifisc: '',
        ice: '',
        cnss: '',
        cb: '',
        logo: false,
    },
};

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function formatMontant(value) {
    const n = Number(value) || 0;
    const [intPart, dec] = n.toFixed(2).split('.');
    const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return `${grouped}.${dec}`;
}

function formatQty(value) {
    const n = Number(value) || 0;
    const decimals = Math.abs(n * 1000 - Math.round(n * 1000)) < 1e-9 && Math.round(n * 1000) % 10 !== 0 ? 3 : 2;
    const [intPart, dec] = n.toFixed(decimals).split('.');
    const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return `${grouped}.${dec}`;
}

function blank(value) {
    const s = String(value ?? '').trim();
    return s ? escapeHtml(s) : '';
}

function unitLabel(value) {
    const raw = String(value ?? '').trim();
    if (!raw) return '';
    const map = {
        kg: 'KG',
        u: 'U',
        sac: 'SAC',
        ml: 'ML',
        tn: 'T',
        t: 'T',
        m: 'M',
        'm²': 'M²',
        'm³': 'M³',
        m2: 'M²',
        m3: 'M³',
    };
    return map[raw.toLowerCase()] || raw.toUpperCase();
}

function companyOf(row) {
    return COMPANIES[row.depot] || {
        name: row.depot_label || 'BatiXpert',
        activity: 'MARCHAND DES MATERIAUX DE CONSTRUCTION',
        city: '',
        address: '',
        tel: '',
        fax: '',
        email: '',
        website: '',
        patente: '',
        rc: '',
        ifisc: '',
        ice: '',
        cnss: '',
        cb: '',
        logo: false,
    };
}

function logoSrc() {
    if (typeof window !== 'undefined' && window.location?.origin) {
        return `${window.location.origin}/images/fatari-logo.png`;
    }
    return '/images/fatari-logo.png';
}

function fatariBackgroundSrc() {
    if (typeof window !== 'undefined' && window.location?.origin) {
        return `${window.location.origin}/images/fatari-background.jpg?v=20261221b`;
    }
    return '/images/fatari-background.jpg?v=20261221b';
}

function fatariSignatureSrc() {
    if (typeof window !== 'undefined' && window.location?.origin) {
        return `${window.location.origin}/images/fatari-signature.png?v=20261221`;
    }
    return '/images/fatari-signature.png?v=20261221';
}

function remisePct(item) {
    const qty = Number(item.quantity) || 0;
    const price = Number(item.unit_price) || 0;
    const remise = Number(item.remise) || 0;
    const brut = qty * price;
    if (remise <= 0 || brut <= 0) return '';
    const pct = (remise / brut) * 100;
    return pct.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
}

function lineTva(row) {
    const tva = Number(row.tva) || 0;
    if (tva <= 0) return '';
    return '20';
}

function paymentMode(row) {
    const raw = String(row.payment_mode || row.client_reglement || '').trim();
    if (!raw) return '';
    const map = {
        especes: 'ESP',
        esp: 'ESP',
        cheque: 'CHQ',
        chq: 'CHQ',
        virement: 'VIR',
        vir: 'VIR',
        carte: 'EFF',
        eff: 'EFF',
        vers: 'VERS',
    };
    return map[raw.toLowerCase()] || raw.toUpperCase();
}

const UNITS_FR = [
    '', 'UN', 'DEUX', 'TROIS', 'QUATRE', 'CINQ', 'SIX', 'SEPT', 'HUIT', 'NEUF',
    'DIX', 'ONZE', 'DOUZE', 'TREIZE', 'QUATORZE', 'QUINZE', 'SEIZE',
    'DIX-SEPT', 'DIX-HUIT', 'DIX-NEUF',
];
const TENS_FR = ['', '', 'VINGT', 'TRENTE', 'QUARANTE', 'CINQUANTE', 'SOIXANTE', 'SOIXANTE', 'QUATRE-VINGT', 'QUATRE-VINGT'];

function underHundred(n) {
    if (n < 20) return UNITS_FR[n];
    const t = Math.floor(n / 10);
    const u = n % 10;
    if (t === 7 || t === 9) {
        const base = t === 7 ? 'SOIXANTE' : 'QUATRE-VINGT';
        return u === 1 && t === 7 ? `${base}-ET-ONZE` : `${base}-${UNITS_FR[10 + u]}`;
    }
    if (u === 0) return t === 8 ? 'QUATRE-VINGTS' : TENS_FR[t];
    if (u === 1 && t !== 8) return `${TENS_FR[t]}-ET-UN`;
    return `${TENS_FR[t]}-${UNITS_FR[u]}`;
}

function underThousand(n) {
    if (n < 100) return underHundred(n);
    const h = Math.floor(n / 100);
    const r = n % 100;
    const head = h === 1 ? 'CENT' : `${UNITS_FR[h]} CENT${r === 0 && h > 1 ? 'S' : ''}`;
    return r ? `${head} ${underHundred(r)}` : head;
}

function chunkToWords(n, singular, plural) {
    if (n === 0) return '';
    if (n === 1 && singular === 'MILLE') return 'MILLE';
    const words = underThousand(n);
    return `${words} ${n > 1 ? plural : singular}`.trim();
}

export function amountToFrenchDh(amount) {
    const n = Math.round((Number(amount) || 0) * 100) / 100;
    const dirhams = Math.floor(n);
    const cents = Math.round((n - dirhams) * 100);

    if (dirhams === 0 && cents === 0) return 'ZERO DHS';

    const millions = Math.floor(dirhams / 1_000_000);
    const thousands = Math.floor((dirhams % 1_000_000) / 1000);
    const rest = dirhams % 1000;
    const parts = [];
    if (millions) parts.push(chunkToWords(millions, 'MILLION', 'MILLIONS'));
    if (thousands) parts.push(chunkToWords(thousands, 'MILLE', 'MILLE'));
    if (rest) parts.push(underThousand(rest));
    if (!parts.length) parts.push('ZERO');

    let text = `${parts.join(' ')} DHS`;
    if (cents) {
        text += ` ET ${underHundred(cents)} CENTIME${cents > 1 ? 'S' : ''}`;
    }
    return text.replace(/\s+/g, ' ').trim();
}

function clientCodeOf(row) {
    if (row.client_code) return String(row.client_code);
    if (row.client_id) return `CLT_${String(row.client_id).padStart(4, '0')}`;
    return '';
}

/**
 * @param {object} row facture formatée API
 * @param {boolean} withHeader en-tête société + pied légal
 */
export function buildClientInvoicePrintHtml(row, withHeader = true) {
    const company = companyOf(row);
    const items = Array.isArray(row.items) ? row.items : [];
    const filled = items.map((item, idx) => {
        return `<tr class="item">
            <td class="c">${idx + 1}</td>
            <td class="c">${blank(item.article_reference)}</td>
            <td class="left">${blank(item.description)}</td>
            <td class="c">${blank(unitLabel(item.unit))}</td>
            <td class="num">${formatQty(item.quantity)}</td>
            <td class="num">${formatMontant(item.unit_price)}</td>
            <td class="c">${escapeHtml(remisePct(item))}</td>
            <td class="c">${escapeHtml(lineTva(row))}</td>
            <td class="num">${formatMontant(item.total)}</td>
        </tr>`;
    });

    filled.push(`<tr class="empty">
        <td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>
    </tr>`);

    const totalRemise = items.reduce((s, i) => s + (Number(i.remise) || 0), 0);
    const tva = Number(row.tva) || 0;
    const city = company.city || '';
    const dateRaw = String(row.invoice_date || '').trim();
    const dateLine = city && dateRaw ? `${escapeHtml(dateRaw)} à ${escapeHtml(city)}` : escapeHtml(dateRaw);
    const clientCode = clientCodeOf(row);
    const words = amountToFrenchDh(row.total_ttc);

    const useFatariBackground = withHeader && row.depot === 'depot_b';
    const showFatariSignature = row.depot === 'depot_b';

    const headerBlock = useFatariBackground
        ? ''
        : withHeader
        ? `<div class="head">
            <div class="brand">
              ${company.logo
                ? `<img class="logo" src="${escapeHtml(logoSrc())}" alt="Fatari">`
                : `<div class="logo-fallback">${escapeHtml((company.name || 'BX').slice(0, 2))}</div>`}
              <div class="brand-text">
                <div class="co-name">${escapeHtml(company.name)}</div>
                <div class="co-act">${escapeHtml(company.activity)}</div>
                ${company.city ? `<div class="co-city">${escapeHtml(company.city)}</div>` : ''}
              </div>
            </div>
          </div>`
        : `<div class="head head-plain"></div>`;

    const legalVal = (value) => (String(value ?? '').trim() ? escapeHtml(String(value).trim()) : '');

    const footerLegal = useFatariBackground
        ? ''
        : withHeader
        ? `<div class="legal">
            Adresse: ${legalVal(company.address)}
            &nbsp;|&nbsp; Tel: ${legalVal(company.tel)}
            &nbsp;|&nbsp; Fax: ${legalVal(company.fax)}
            &nbsp;|&nbsp; Email: ${legalVal(company.email)}
            &nbsp;|&nbsp; Siteweb: ${legalVal(company.website)}
            &nbsp;|&nbsp; Patente: ${legalVal(company.patente)}
            &nbsp;|&nbsp; R.C: ${legalVal(company.rc)}
            &nbsp;|&nbsp; I.F: ${legalVal(company.ifisc)}
            &nbsp;|&nbsp; I.C.E:${company.ice ? `<br>${legalVal(company.ice)}` : ''}
            &nbsp;|&nbsp; CNSS: ${legalVal(company.cnss)}
            &nbsp;|&nbsp; C.B: ${legalVal(company.cb)}
          </div>`
        : '';

    return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<title>Facture ${escapeHtml(row.reference || '')}</title>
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
<div class="sheet${useFatariBackground ? ' sheet-fatari' : ''}">
  ${useFatariBackground ? `<img class="sheet-bg" src="${escapeHtml(fatariBackgroundSrc())}" alt=""><div class="sheet-foot"><img src="${escapeHtml(fatariBackgroundSrc())}" alt=""></div>` : ''}
  ${headerBlock}
  <div class="doc-title">Facture client</div>
  <div class="meta">
    <div>
      <div><b>Numéro :</b>&nbsp;&nbsp;${blank(row.reference)}</div>
      <div><b>Date :</b>&nbsp;&nbsp;${dateLine}</div>
    </div>
    <div class="right">
      <div><b>Code client:</b> ${blank(clientCode)}</div>
      <div><b>Nom client:</b> ${blank(row.client_name)}</div>
      <div><b>ICE:</b> ${blank(row.ice)}</div>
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
      ${filled.join('')}
    </tbody>
  </table>
  ${showFatariSignature ? `<img class="fatari-sign" src="${escapeHtml(fatariSignatureSrc())}" alt="Signature Fatari">` : ''}
  </div>
  <div class="bottom">
    <div class="bottom-left">
      <div>Mode règlement: ${escapeHtml(paymentMode(row))}</div>
      <div>N° /doc rég: ${blank(row.payment_doc || '')}</div>
      <div style="margin-top:6px">Arrêter la présente commande à la somme de :</div>
      <div class="words">${escapeHtml(words)}</div>
    </div>
    <table class="totals">
      <tr><td class="lbl">TOTAL HT</td><td class="val">${formatMontant(row.total_ht)}</td></tr>
      <tr><td class="lbl">TOTAL TVA</td><td class="val">${tva ? formatMontant(tva) : ''}</td></tr>
      <tr><td class="lbl">TOTAL REMISE</td><td class="val">${totalRemise ? formatMontant(totalRemise) : ''}</td></tr>
      <tr><td class="lbl">TOTAL TTC</td><td class="val">${formatMontant(row.total_ttc)}</td></tr>
    </table>
  </div>
  ${footerLegal}
</div>
</body></html>`;
}
