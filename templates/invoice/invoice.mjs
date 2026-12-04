// Plantilla HTML de factura (A4) con la identidad de Scalvex.
// Recibe la factura ya calculada (ver scripts/render-invoice.mjs) y los tokens de marca.

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Texto con marcadores "[pendiente]" resaltados para que no pasen desapercibidos. */
const val = (s) =>
  esc(s).replace(/\[([^\]]+)\]/g, '<mark class="todo">[$1]</mark>');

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

function dial() {
  // Decoración en código: arco con marcas, como en los carruseles.
  const ticks = [];
  for (let i = 0; i <= 40; i++) {
    const a = (85 + i * 3) * (Math.PI / 180);
    const long = i % 6 === 0;
    const r1 = 150, r2 = long ? 136 : 143;
    ticks.push(
      `<line x1="${(200 + r1 * Math.cos(a)).toFixed(1)}" y1="${(200 + r1 * Math.sin(a)).toFixed(1)}" x2="${(200 + r2 * Math.cos(a)).toFixed(1)}" y2="${(200 + r2 * Math.sin(a)).toFixed(1)}" stroke-width="${long ? 1.6 : 1}"/>`,
    );
  }
  return `<svg class="dial" viewBox="0 0 400 400" aria-hidden="true">
    <g fill="none" stroke="currentColor">
      <circle cx="200" cy="200" r="168" stroke-width="1" opacity=".5"/>
      <circle cx="200" cy="200" r="96" stroke-width="1" opacity=".35"/>
      ${ticks.join('')}
    </g>
  </svg>`;
}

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

  const plan = inv.plan
    ? `<div class="plan">
        <div class="plan-head"><span class="k">${esc(inv.plan.titulo)}</span><span class="k">${esc(inv.plan.estado)}</span></div>
        <div class="segs">${inv.plan.pagos.map((p) => `<i class="${p.actual ? 'now' : ''}"></i>`).join('')}</div>
        <div class="plan-rows">${inv.plan.pagos
          .map(
            (p) => `<div class="${p.actual ? 'now' : ''}"><span>${esc(p.texto)}</span><b>${money(p.importe)}</b></div>`,
          )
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
    .map(([k, v]) => `<div class="pay-row"><span class="k">${esc(k)}</span><span class="v mono">${val(v)}</span></div>`)
    .join('');

  const notes = (inv.notas ?? []).map((n) => `<p>${val(n)}</p>`).join('');

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Factura ${esc(inv.numero)} · ${esc(brand.name)}</title>
${assets.fontHrefs.map((h) => `<link rel="stylesheet" href="${h}">`).join('\n')}
<style>
@page { size: A4; margin: 0; }
:root {
  --ink: ${c.bg}; --ink-2: ${c.surface}; --paper: #FFFFFF; --cream: ${c.text};
  --muted: #6B675F; --muted-light: ${c.muted}; --accent: ${c.accent}; --accent2: ${c.accent2};
  --line: #E4E0D8;
  --display: '${f.display.family}', 'Arial Black', sans-serif;
  --body: '${f.body.family}', 'Helvetica Neue', Arial, sans-serif;
  --mono: '${f.mono.family}', Menlo, monospace;
}
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: var(--paper); }
body {
  width: 210mm; height: 297mm; overflow: hidden;
  font-family: var(--body); font-weight: 420; color: var(--ink);
  font-size: 9.6pt; line-height: 1.45;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.page { position: relative; width: 210mm; height: 297mm; display: flex; flex-direction: column; }
.k { font-family: var(--mono); font-weight: 500; font-size: 6.8pt; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
.mono { font-family: var(--mono); font-weight: 500; letter-spacing: .02em; }
mark.todo { background: #FFE3D6; color: #B83A0A; padding: 0 3px; border-radius: 2px; font-weight: 600; }

/* Cabecera */
header {
  position: relative; overflow: hidden; background: var(--ink); color: var(--cream);
  padding: 13mm 16mm 9mm; display: grid; grid-template-columns: 1fr auto; gap: 8mm; align-items: end;
}
header::after {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(60% 120% at 100% 0%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 70%);
}
.dial { position: absolute; width: 96mm; right: -34mm; top: -44mm; color: var(--accent); opacity: .28; z-index: 0; }
header > * { position: relative; z-index: 1; }
.wordmark { font-family: var(--display); font-weight: 800; font-stretch: ${f.display.stretch ?? '100%'}; font-size: 31pt; letter-spacing: .02em; line-height: .9; display: flex; align-items: flex-end; gap: 2.2mm; }
.wordmark i { display: inline-block; width: 2.6mm; height: 2.6mm; background: var(--accent); margin-bottom: 1.1mm; }
.issuer-line { margin-top: 4mm; font-family: var(--mono); font-size: 7pt; letter-spacing: .1em; text-transform: uppercase; color: var(--muted-light); }
.doc-id { text-align: right; }
.doc-id .label { font-family: var(--mono); font-size: 7.4pt; font-weight: 600; letter-spacing: .26em; text-transform: uppercase; color: var(--accent); }
.doc-id .num { font-family: var(--display); font-weight: 760; font-stretch: ${f.display.stretch ?? '100%'}; font-size: 27pt; line-height: 1; margin-top: 2mm; letter-spacing: -.01em; }
.band-foot { grid-column: 1 / -1; display: flex; gap: 1.4mm; margin-top: 3mm; }
.band-foot i { height: 1.2mm; flex: 1; background: color-mix(in srgb, var(--cream) 16%, transparent); }
.band-foot i.on { background: var(--accent); }

main { flex: 1; padding: 8mm 16mm 0; display: flex; flex-direction: column; gap: 7mm; }

/* Metadatos */
.meta { display: grid; grid-template-columns: 1fr 1fr 1.15fr 1.55fr; border-top: 1.4px solid var(--ink); border-bottom: 1px solid var(--line); }
.meta-cell { padding: 3mm 3mm 3.2mm 0; display: flex; flex-direction: column; gap: 1.2mm; }
.meta-cell + .meta-cell { padding-left: 3.5mm; border-left: 1px solid var(--line); }
.meta-cell .v { font-weight: 560; font-size: 9.4pt; line-height: 1.3; }

/* Partes */
.parties { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; }
.party { padding: 4.5mm 5mm 5mm; background: #F6F4EF; border-radius: 1.6mm; }
.tag { display: inline-flex; align-items: center; gap: 1.6mm; font-family: var(--mono); font-size: 6.6pt; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--ink); border: 1px solid #D6D1C6; padding: .8mm 2.4mm; border-radius: 99px; }
.tag i { width: 1.5mm; height: 1.5mm; border-radius: 50%; background: var(--accent); }
.party h3 { font-family: var(--display); font-weight: 700; font-stretch: ${f.display.stretch ?? '100%'}; font-size: 12.6pt; line-height: 1.15; margin-top: 3.2mm; letter-spacing: -.005em; }
.trade { font-size: 8.8pt; color: var(--muted); margin-top: .6mm; }
address { font-style: normal; margin-top: 2.2mm; display: flex; flex-direction: column; font-size: 9pt; }
.ids { margin-top: 2.6mm; display: grid; gap: .6mm; }
.id { display: flex; gap: 2mm; align-items: baseline; }
.id .k { min-width: 15mm; }
.id .v { font-family: var(--mono); font-size: 8.4pt; font-weight: 500; }
.contact { margin-top: 1.4mm; display: flex; flex-direction: column; font-size: 8.8pt; color: var(--muted); }
.attn { margin-top: 2.2mm; font-size: 8.6pt; color: var(--muted); }

/* Conceptos */
table { width: 100%; border-collapse: collapse; }
thead th { text-align: left; padding: 0 0 2mm; border-bottom: 1.4px solid var(--ink); }
thead th.num { text-align: right; }
tbody td { padding: 4mm 0; vertical-align: top; border-bottom: 1px solid var(--line); }
td.n { width: 9mm; font-family: var(--mono); font-size: 8pt; color: var(--accent); font-weight: 600; padding-top: 4.4mm; }
td.desc strong { font-family: var(--display); font-weight: 700; font-stretch: ${f.display.stretch ?? '100%'}; font-size: 11pt; line-height: 1.2; display: block; }
td.desc p { margin-top: 1.6mm; color: var(--muted); font-size: 8.8pt; max-width: 98mm; }
td.num, th.num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
td.num { padding-left: 5mm; padding-top: 4.4mm; font-size: 9.4pt; }
td.amt { font-weight: 600; }
col.c-q { width: 13mm; } col.c-p { width: 26mm; } col.c-a { width: 28mm; }

/* Resumen */
.summary { display: grid; grid-template-columns: 1fr 72mm; gap: 8mm; align-items: start; }
.totals .row { display: flex; justify-content: space-between; gap: 4mm; padding: 2.2mm 0; border-bottom: 1px solid var(--line); font-size: 9.2pt; }
.totals .row b { font-weight: 560; font-variant-numeric: tabular-nums; white-space: nowrap; }
.grand { margin-top: 3.2mm; background: var(--ink); color: var(--cream); border-radius: 1.6mm; padding: 4mm 5mm 4.4mm; position: relative; overflow: hidden; }
.grand::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 1.4mm; background: var(--accent); }
.grand .k { color: var(--accent); }
.grand .amount { font-family: var(--display); font-weight: 760; font-stretch: ${f.display.stretch ?? '100%'}; font-size: 24pt; line-height: 1; margin-top: 2mm; font-variant-numeric: tabular-nums; letter-spacing: -.01em; }
.grand .due { margin-top: 2mm; font-size: 8pt; color: var(--muted-light); }

.plan { border: 1px solid var(--line); border-radius: 1.6mm; padding: 3.6mm 4.4mm; }
.plan-head { display: flex; justify-content: space-between; gap: 3mm; white-space: nowrap; }
.nowrap { white-space: nowrap; }
.segs { display: flex; gap: 1.2mm; margin: 2.4mm 0 2.6mm; }
.segs i { flex: 1; height: 1.1mm; background: var(--line); }
.segs i.now { background: var(--accent); }
.plan-rows > div { display: flex; justify-content: space-between; gap: 4mm; font-size: 8.8pt; color: var(--muted); padding: .5mm 0; }
.plan-rows > div.now { color: var(--ink); font-weight: 560; }
.plan-rows b { font-weight: inherit; font-variant-numeric: tabular-nums; white-space: nowrap; }

.pay { margin-top: 4.5mm; }
.pay h4, .vat h4 { margin-bottom: 2mm; }
.pay-row { display: grid; grid-template-columns: 22mm 1fr; gap: 2mm; padding: 1mm 0; align-items: baseline; }
.pay-row .v { font-size: 8.8pt; }

.vat { border-left: 1.4mm solid var(--accent); background: #FFF4EE; padding: 3.4mm 4.4mm 3.6mm; border-radius: 0 1.6mm 1.6mm 0; }
.vat strong { display: block; font-family: var(--display); font-weight: 700; font-stretch: ${f.display.stretch ?? '100%'}; font-size: 10.4pt; margin-bottom: 1.2mm; }
.vat p { font-size: 8.2pt; color: #4A463F; }
.notes p { font-size: 8pt; color: var(--muted); }

footer { padding: 5mm 16mm 9mm; }
footer .rule { display: flex; gap: 1.2mm; margin-bottom: 3mm; }
footer .rule i { height: .5mm; flex: 1; background: var(--line); }
footer .rule i:first-child { flex: 0 0 14mm; background: var(--accent); }
footer .row { display: flex; justify-content: space-between; gap: 6mm; font-family: var(--mono); font-size: 6.6pt; letter-spacing: .06em; color: var(--muted); text-transform: uppercase; }
</style>
</head>
<body>
<div class="page">
  <header>
    ${dial()}
    <div>
      <div class="wordmark">${esc(brand.name.toUpperCase())}<i></i></div>
      <div class="issuer-line">${val(inv.emisor.nombre)} · ${esc(inv.emisor.tipo ?? '')}</div>
    </div>
    <div class="doc-id">
      <div class="label">${esc(inv.titulo ?? 'Factura')}</div>
      <div class="num">N.º ${val(inv.numero)}</div>
    </div>
    <div class="band-foot">${(inv.plan?.pagos ?? [{ actual: true }]).map((p) => `<i class="${p.actual ? 'on' : ''}"></i>`).join('')}</div>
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
        ${inv.iva.mencion ? `<div class="vat"><h4 class="k">Régimen de IVA</h4><strong>${esc(inv.iva.mencion)}</strong><p>${val(inv.iva.nota ?? '')}</p></div>` : ''}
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
        ${plan ? `<div style="margin-top:4mm">${plan}</div>` : ''}
      </div>
    </div>
  </main>

  <footer>
    <div class="rule"><i></i><i></i></div>
    <div class="row">
      <span>${esc(brand.name.toUpperCase())} · ${val(inv.emisor.nombre)}${(inv.emisor.ids ?? []).map((id) => ` · ${esc(id.label)} ${val(id.value)}`).join('')}</span>
      <span class="nowrap">${esc(inv.titulo ?? 'Factura')} ${val(inv.numero)} · Pág. 1/1</span>
    </div>
  </footer>
</div>
</body>
</html>`;
}
