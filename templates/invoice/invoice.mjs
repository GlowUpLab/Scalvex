// Plantilla HTML de factura (A4) con la identidad de Scalvex: negro, dorado cepillado y el logo real.
// Recibe la factura ya calculada (ver scripts/render-invoice.mjs) y los tokens de brand/brand.json.

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Texto con marcadores "[pendiente]" resaltados para que no pasen desapercibidos. */
const val = (s) => esc(s).replace(/\[([^\]]+)\]/g, '<mark class="todo">[$1]</mark>');

const lines = (arr) => (arr ?? []).map((l) => `<span>${val(l)}</span>`).join('');

function party(label, p) {
  const ids = (p.ids ?? [])
    .map((id) => `<div class="id"><span class="k">${esc(id.label)}</span><span class="v">${val(id.value)}</span></div>`)
    .join('');
  return `<section class="party">
    <div class="tag"><i></i>${esc(label)}</div>
    <h3>${val(p.nombre)}</h3>
    ${p.comercial ? `<div class="trade">${val(p.comercial)}</div>` : ''}
    <address>${lines(p.direccion)}</address>
    ${p.contacto?.length ? `<div class="contact">${lines(p.contacto)}</div>` : ''}
    <div class="ids">${ids}</div>
    ${p.atencion ? `<div class="attn">A la atención de ${val(p.atencion)}</div>` : ''}
  </section>`;
}

/**
 * @param {object} o
 * @param {object} o.inv     factura calculada
 * @param {object} o.brand   brand.json
 * @param {object} o.assets  { fontHrefs[], logo, monogram } (URLs file://)
 */
export function invoiceDocument({ inv, brand, assets, money, date }) {
  const c = brand.colors;
  const f = brand.fonts;

  const meta = [
    ['Fecha de emisión', date(inv.fechaEmision)],
    ['Vencimiento', date(inv.fechaVencimiento)],
    ['Forma de pago', inv.pago?.forma ?? 'Transferencia bancaria'],
    ['Referencia', inv.referencia ?? '—'],
  ]
    .map(([k, v]) => `<div class="meta-cell"><span class="k">${esc(k)}</span><span class="v">${val(v)}</span></div>`)
    .join('');

  const rows = inv.lineas
    .map(
      (l, i) => `<tr>
      <td class="n">${String(i + 1).padStart(2, '0')}</td>
      <td class="desc"><strong>${val(l.concepto)}</strong>${l.detalle ? `<p>${val(l.detalle)}</p>` : ''}</td>
      <td class="num">${esc(String(l.cantidad).replace('.', ','))}</td>
      <td class="num">${money(l.precio)}</td>
      <td class="num amt">${money(l.importe)}</td>
    </tr>`,
    )
    .join('');

  const taxRows = [
    `<div class="row"><span>Base imponible</span><b>${money(inv.base)}</b></div>`,
    `<div class="row"><span>${esc(inv.iva.etiqueta)}</span><b>${money(inv.iva.importe)}</b></div>`,
    inv.retencion
      ? `<div class="row"><span>${esc(inv.retencion.etiqueta)}</span><b>−${money(inv.retencion.importe)}</b></div>`
      : '',
  ].join('');

  const pagos = inv.plan?.pagos ?? [{ actual: true }];
  const plan = inv.plan
    ? `<div class="plan">
        <div class="plan-head"><span class="k">${esc(inv.plan.titulo)}</span><span class="k gold">${esc(inv.plan.estado)}</span></div>
        <div class="segs">${pagos.map((p) => `<i class="${p.actual ? 'on' : ''}"></i>`).join('')}</div>
        <div class="plan-rows">${inv.plan.pagos
          .map((p) => `<div class="${p.actual ? 'now' : ''}"><span>${esc(p.texto)}</span><b>${money(p.importe)}</b></div>`)
          .join('')}</div>
      </div>`
    : '';

  const pago = inv.pago ?? {};
  const payRows = [
    ['Titular', pago.titular],
    ['IBAN', pago.iban],
    ['BIC / SWIFT', pago.bic],
    ['Concepto', pago.concepto],
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => `<div class="pay-row"><span class="k">${esc(k)}</span><span class="v fig">${val(v)}</span></div>`)
    .join('');

  const notes = (inv.notas ?? []).map((n) => `<p>${val(n)}</p>`).join('');

  const brandLogo = assets.logo
    ? `<img class="logo" src="${assets.logo}" alt="${esc(brand.name)} ${esc(brand.tagline ?? '')}">`
    : `<div class="logo-text">${esc(brand.name.toUpperCase())}</div>`;

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Factura ${esc(inv.numero)} · ${esc(brand.name)}</title>
${assets.fontHrefs.map((h) => `<link rel="stylesheet" href="${h}">`).join('\n')}
<style>
@page { size: A4; margin: 0; }
:root {
  --black: ${c.bg}; --black-2: ${c.surface}; --cream: ${c.text}; --muted-dark: ${c.muted};
  --gold: ${c.accent}; --gold-light: ${c.goldLight ?? c.accent2}; --gold-ink: ${c.goldInk ?? c.accent}; --gold-deep: ${c.goldDeep ?? c.accent};
  --ink: #15120E; --muted: #7D7366; --line: #E7E1D6; --paper: #FFFFFF; --tint: #F7F3EC;
  --gold-grad: linear-gradient(90deg, var(--gold-deep) 0%, var(--gold) 28%, var(--gold-light) 50%, var(--gold) 72%, var(--gold-deep) 100%);
  --gold-text: linear-gradient(180deg, var(--gold-light) 0%, var(--gold-light) 18%, var(--gold) 78%, #A8834F 100%);
  --display: '${f.display.family}', 'Didot', 'Bodoni 72', Georgia, serif;
  --body: '${f.body.family}', 'Futura', 'Helvetica Neue', Arial, sans-serif;
}
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: var(--paper); }
body {
  width: 210mm; height: 297mm; overflow: hidden;
  font-family: var(--body); font-weight: 400; color: var(--ink);
  font-size: 9.6pt; line-height: 1.45;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.page { position: relative; width: 210mm; height: 297mm; display: flex; flex-direction: column; }
.k { font-family: var(--body); font-weight: 500; font-size: 6.6pt; letter-spacing: .24em; text-transform: uppercase; color: var(--muted); }
.k.gold { color: var(--gold-ink); }
.fig { font-variant-numeric: tabular-nums lining-nums; letter-spacing: .03em; }
mark.todo { background: #FBEBD9; color: #9A4A12; padding: 0 3px; border-radius: 2px; font-weight: 600; }

/* ── Cabecera negra con el logo ── */
header {
  position: relative; overflow: hidden; background: var(--black); color: var(--cream);
  padding: 12mm 16mm 0; height: 60mm; display: flex; flex-direction: column;
}
header::before {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background:
    radial-gradient(55% 90% at 78% 30%, color-mix(in srgb, var(--gold) 16%, transparent), transparent 70%),
    radial-gradient(40% 60% at 8% 110%, color-mix(in srgb, var(--gold) 8%, transparent), transparent 70%);
}
.monogram { position: absolute; right: -24mm; top: -12mm; height: 80mm; opacity: .1; pointer-events: none; }
.head-row { position: relative; z-index: 1; flex: 1; display: flex; justify-content: space-between; align-items: center; gap: 10mm; }
.logo { width: 78mm; display: block; }
.logo-text { font-family: var(--body); font-size: 28pt; letter-spacing: .32em; color: var(--gold); }
.issuer-line { margin-top: 3.2mm; padding-left: 1mm; font-size: 6.8pt; letter-spacing: .26em; text-transform: uppercase; color: var(--muted-dark); }
.doc-id { text-align: right; }
.doc-id .label { font-size: 7.2pt; font-weight: 500; letter-spacing: .5em; margin-right: -.5em; text-transform: uppercase; color: var(--gold); }
.doc-id .num {
  font-family: var(--display); font-weight: 600; font-size: 27pt; line-height: 1.05; margin-top: 2.4mm;
  background: var(--gold-text); -webkit-background-clip: text; background-clip: text; color: transparent;
  font-variant-numeric: lining-nums;
}
.doc-id .num .no { font-family: var(--body); font-weight: 400; font-size: 11pt; letter-spacing: .12em; margin-right: 2.4mm; vertical-align: .55em; -webkit-text-fill-color: var(--gold); }
.band-foot { position: relative; z-index: 1; display: flex; gap: 1.6mm; padding: 0 0 7mm; }
.band-foot i { height: .7mm; flex: 1; background: color-mix(in srgb, var(--cream) 14%, transparent); }
.band-foot i.on { background: var(--gold-grad); }

main { flex: 1; padding: 8mm 16mm 0; display: flex; flex-direction: column; gap: 6.5mm; }

/* ── Metadatos ── */
.meta { position: relative; display: grid; grid-template-columns: 1fr 1fr 1.15fr 1.55fr; border-bottom: 1px solid var(--line); }
.meta::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 1.2px; background: var(--gold-grad); }
.meta-cell { padding: 3.2mm 3mm 3.2mm 0; display: flex; flex-direction: column; gap: 1.3mm; }
.meta-cell + .meta-cell { padding-left: 3.5mm; border-left: 1px solid var(--line); }
.meta-cell .v { font-weight: 500; font-size: 9.6pt; line-height: 1.3; }

/* ── Partes ── */
.parties { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; }
.party { position: relative; padding: 4.8mm 5mm 5mm; background: var(--tint); border-radius: 1.2mm; }
.party::before { content: ''; position: absolute; left: 5mm; right: 5mm; top: 0; height: .6mm; background: var(--gold-grad); opacity: .9; }
.tag { display: inline-flex; align-items: center; gap: 1.8mm; font-size: 6.4pt; font-weight: 500; letter-spacing: .26em; text-transform: uppercase; color: var(--gold-ink); }
.tag i { width: 3.4mm; height: .5mm; background: var(--gold); }
.party h3 { font-family: var(--display); font-weight: 600; font-size: 13pt; line-height: 1.18; margin-top: 2.8mm; text-wrap: balance; }
.trade { font-size: 8.8pt; color: var(--muted); margin-top: .6mm; }
address { font-style: normal; margin-top: 2.2mm; display: flex; flex-direction: column; font-size: 9pt; }
.contact { margin-top: 1.2mm; display: flex; flex-direction: column; font-size: 8.8pt; color: var(--muted); }
.ids { margin-top: 2.6mm; display: grid; gap: .6mm; }
.id { display: flex; gap: 2mm; align-items: baseline; }
.id .k { min-width: 15mm; }
.id .v { font-size: 9pt; font-weight: 500; font-variant-numeric: tabular-nums lining-nums; letter-spacing: .04em; }
.attn { margin-top: 2.2mm; font-size: 8.6pt; color: var(--muted); }

/* ── Conceptos ── */
table { width: 100%; border-collapse: collapse; }
thead th { text-align: left; padding: 0 0 2.2mm; border-bottom: 1px solid var(--ink); }
thead th.num { text-align: right; }
tbody td { padding: 4mm 0; vertical-align: top; border-bottom: 1px solid var(--line); }
td.n { width: 9mm; font-family: var(--display); font-size: 10pt; color: var(--gold-ink); font-weight: 600; padding-top: 4.1mm; }
td.desc strong { font-family: var(--display); font-weight: 600; font-size: 11.4pt; line-height: 1.2; display: block; text-wrap: balance; }
td.desc p { margin-top: 1.6mm; color: var(--muted); font-size: 8.8pt; max-width: 98mm; }
td.num, th.num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums lining-nums; }
td.num { padding-left: 5mm; padding-top: 4.4mm; font-size: 9.6pt; }
td.amt { font-weight: 600; }
col.c-q { width: 13mm; } col.c-p { width: 26mm; } col.c-a { width: 28mm; }

/* ── Resumen ── */
.summary { display: grid; grid-template-columns: 1fr 72mm; gap: 8mm; align-items: start; }
.totals .row { display: flex; justify-content: space-between; gap: 4mm; padding: 2.2mm 0; border-bottom: 1px solid var(--line); font-size: 9.2pt; }
.totals .row b { font-weight: 500; font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; }
.grand { position: relative; overflow: hidden; margin-top: 3.4mm; background: var(--black); color: var(--cream); border-radius: 1.2mm; padding: 4.4mm 5mm 4.6mm; }
.grand::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: .8mm; background: var(--gold-grad); }
.grand::after { content: ''; position: absolute; inset: 0; background: radial-gradient(80% 120% at 100% 0%, color-mix(in srgb, var(--gold) 14%, transparent), transparent 70%); pointer-events: none; }
.grand .k { color: var(--gold); }
.grand .amount {
  position: relative; z-index: 1; font-family: var(--display); font-weight: 600; font-size: 26pt; line-height: 1.05; margin-top: 2mm;
  font-variant-numeric: lining-nums;
  background: var(--gold-text); -webkit-background-clip: text; background-clip: text; color: transparent;
}
.grand .due { position: relative; z-index: 1; margin-top: 1.6mm; font-size: 8pt; letter-spacing: .04em; color: var(--muted-dark); }

.plan { margin-top: 4mm; border: 1px solid var(--line); border-radius: 1.2mm; padding: 3.6mm 4.4mm; }
.plan-head { display: flex; justify-content: space-between; gap: 3mm; white-space: nowrap; }
.segs { display: flex; gap: 1.2mm; margin: 2.4mm 0 2.6mm; }
.segs i { flex: 1; height: .7mm; background: var(--line); }
.segs i.on { background: var(--gold-grad); }
.plan-rows > div { display: flex; justify-content: space-between; gap: 4mm; font-size: 8.8pt; color: var(--muted); padding: .5mm 0; }
.plan-rows > div.now { color: var(--ink); font-weight: 500; }
.plan-rows b { font-weight: inherit; font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; }

.vat { position: relative; background: var(--tint); padding: 3.6mm 4.6mm 3.8mm 5.6mm; border-radius: 1.2mm; overflow: hidden; }
.vat::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: .9mm; background: linear-gradient(180deg, var(--gold-light), var(--gold) 45%, var(--gold-deep)); }
.vat strong { display: block; font-family: var(--display); font-weight: 600; font-size: 11pt; margin: 1.2mm 0 1.2mm; }
.vat p { font-size: 8.2pt; color: #4E473D; }
.pay { margin-top: 4.5mm; }
.pay h4 { margin-bottom: 2mm; }
.pay-row { display: grid; grid-template-columns: 22mm 1fr; gap: 2mm; padding: 1mm 0; align-items: baseline; }
.pay-row .v { font-size: 9.2pt; font-weight: 500; }
.notes p { font-size: 8pt; color: var(--muted); }

footer { padding: 5mm 16mm 9mm; }
footer .rule { height: .5mm; margin-bottom: 3mm; background: linear-gradient(90deg, var(--gold-deep), var(--gold) 12%, var(--gold-light) 20%, var(--line) 34%, var(--line)); }
footer .row { display: flex; justify-content: space-between; gap: 6mm; font-size: 6.4pt; letter-spacing: .14em; color: var(--muted); text-transform: uppercase; }
.nowrap { white-space: nowrap; }
</style>
</head>
<body>
<div class="page">
  <header>
    ${assets.monogram ? `<img class="monogram" src="${assets.monogram}" alt="">` : ''}
    <div class="head-row">
      <div>
        ${brandLogo}
        <div class="issuer-line">${val(inv.emisor.nombre)} · ${esc(inv.emisor.tipo ?? '')}</div>
      </div>
      <div class="doc-id">
        <div class="label">${esc(inv.titulo ?? 'Factura')}</div>
        <div class="num"><span class="no">N.º</span>${val(inv.numero)}</div>
      </div>
    </div>
    <div class="band-foot">${pagos.map((p) => `<i class="${p.actual ? 'on' : ''}"></i>`).join('')}</div>
  </header>

  <main>
    <div class="meta">${meta}</div>

    <div class="parties">
      ${party('Emisor', inv.emisor)}
      ${party('Cliente', inv.cliente)}
    </div>

    <table>
      <colgroup><col><col><col class="c-q"><col class="c-p"><col class="c-a"></colgroup>
      <thead><tr>
        <th class="k">#</th><th class="k">Concepto</th><th class="k num">Cant.</th><th class="k num">Precio</th><th class="k num">Importe</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>

    <div class="summary">
      <div>
        ${inv.iva.mencion ? `<div class="vat"><span class="k gold">Régimen de IVA</span><strong>${esc(inv.iva.mencion)}</strong><p>${val(inv.iva.nota ?? '')}</p></div>` : ''}
        <div class="pay"><h4 class="k">Datos de pago</h4>${payRows}</div>
        ${notes ? `<div class="notes" style="margin-top:3mm">${notes}</div>` : ''}
      </div>
      <div class="totals">
        ${taxRows}
        <div class="grand">
          <div class="k">Total a pagar</div>
          <div class="amount">${money(inv.total)}</div>
          <div class="due">Vence el ${esc(date(inv.fechaVencimiento))}</div>
        </div>
        ${plan}
      </div>
    </div>
  </main>

  <footer>
    <div class="rule"></div>
    <div class="row">
      <span>${esc(brand.name.toUpperCase())}${brand.tagline ? ` ${esc(brand.tagline)}` : ''} · ${val(inv.emisor.nombre)}${(inv.emisor.ids ?? []).map((id) => ` · ${esc(id.label)} ${val(id.value)}`).join('')}</span>
      <span class="nowrap">${esc(inv.titulo ?? 'Factura')} ${val(inv.numero)} · Pág. 1/1</span>
    </div>
  </footer>
</div>
</body>
</html>`;
}
