#!/usr/bin/env node
// Genera una factura en PDF (A4) a partir de un JSON, con la identidad de brand/brand.json.
//
//   npm run factura -- facturas/emitidas/2026-001.json
//   npm run factura -- facturas/_ejemplo.json --png     (también una vista previa PNG)
//
// Salida: out/facturas/<numero>.pdf (y .png con --png)

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { invoiceDocument } from '../templates/invoice/invoice.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fail = (msg) => {
  console.error(`✗ ${msg}`);
  process.exit(1);
};

const args = process.argv.slice(2);
const input = args.find((a) => !a.startsWith('--'));
const wantPng = args.includes('--png');
if (!input) fail('Uso: npm run factura -- <ruta/a/factura.json> [--png]');

const invPath = path.resolve(process.cwd(), input);
if (!existsSync(invPath)) fail(`No existe ${input}`);

const brand = JSON.parse(await readFile(path.join(ROOT, 'brand/brand.json'), 'utf8'));
const inv = JSON.parse(await readFile(invPath, 'utf8'));

// ---------- Formato ----------
/** 1125 → "1.125,00 €" (agrupación de miles siempre, como en los contratos). */
function money(n) {
  const neg = n < 0;
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${neg ? '−' : ''}${grouped},${dec}\u00A0€`;
}
/** "2026-12-04" → "04/12/2026" */
function date(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// ---------- Validación y cálculo ----------
for (const k of ['numero', 'fechaEmision', 'emisor', 'cliente', 'lineas']) {
  if (!inv[k]) fail(`Falta "${k}" en ${input}`);
}
if (!Array.isArray(inv.lineas) || inv.lineas.length === 0) fail('"lineas" debe tener al menos un concepto');

inv.lineas = inv.lineas.map((l, i) => {
  if (typeof l.precio !== 'number') fail(`lineas[${i}].precio debe ser un número`);
  const cantidad = l.cantidad ?? 1;
  return { ...l, cantidad, importe: round2(cantidad * l.precio) };
});
inv.base = round2(inv.lineas.reduce((s, l) => s + l.importe, 0));

inv.iva = inv.iva ?? { tipo: 21 };
const ivaTipo = inv.iva.tipo ?? 0;
inv.iva.importe = round2((inv.base * ivaTipo) / 100);
inv.iva.etiqueta = inv.iva.etiqueta ?? `IVA ${ivaTipo} %`;

if (inv.retencion?.tipo) {
  inv.retencion.importe = round2((inv.base * inv.retencion.tipo) / 100);
  inv.retencion.etiqueta = inv.retencion.etiqueta ?? `Retención IRPF ${inv.retencion.tipo} %`;
} else {
  inv.retencion = null;
}
inv.total = round2(inv.base + inv.iva.importe - (inv.retencion?.importe ?? 0));

if (!inv.fechaVencimiento && inv.vencimientoDias) {
  const d = new Date(`${inv.fechaEmision}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + inv.vencimientoDias);
  inv.fechaVencimiento = d.toISOString().slice(0, 10);
}

// Avisa de campos pendientes: "[...]" en cualquier valor de texto.
const pending = [];
(function walk(o, p) {
  if (typeof o === 'string' && /\[[^\]]+\]/.test(o)) pending.push(`${p}: ${o}`);
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, p ? `${p}.${k}` : k);
})(inv, '');

// ---------- Fuentes (offline, file://) ----------
const fontHrefs = [];
for (const [role, font] of Object.entries(brand.fonts ?? {})) {
  if (!font?.package) continue;
  const css = path.join(ROOT, 'node_modules', font.package, font.css ?? 'index.css');
  if (!existsSync(css)) fail(`No se encuentra la fuente ${font.package} (fonts.${role}). Ejecuta "npm install".`);
  const href = pathToFileURL(css).href;
  if (!fontHrefs.includes(href)) fontHrefs.push(href);
}

// Logos (PNG con transparencia, para la cabecera oscura).
const assetUrl = (rel) => {
  if (!rel) return null;
  const p = path.join(ROOT, rel);
  if (!existsSync(p)) {
    console.warn(`⚠ No existe ${rel}; se omite.`);
    return null;
  }
  return pathToFileURL(p).href;
};
const logo = assetUrl(brand.logo);
const monogram = assetUrl(brand.monogram);

// ---------- Render ----------
const outDir = path.join(ROOT, 'out/facturas');
const buildDir = path.join(outDir, '.build');
await mkdir(buildDir, { recursive: true });

const slug = String(inv.numero).replace(/[^\w.-]+/g, '-');
const htmlPath = path.join(buildDir, `${slug}.html`);
await writeFile(htmlPath, invoiceDocument({ inv, brand, assets: { fontHrefs, logo, monogram }, money, date }));

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);

  // Comprueba que todo cabe en una página A4.
  const overflow = await page.evaluate(() => {
    const pageEl = document.querySelector('.page');
    const main = document.querySelector('main');
    return main.scrollHeight > main.clientHeight + 1 || pageEl.scrollHeight > pageEl.clientHeight + 1;
  });
  if (overflow) console.warn('⚠ El contenido no cabe en una página A4: acorta las descripciones o las notas.');

  const pdfPath = path.join(outDir, `${slug}.pdf`);
  await page.pdf({ path: pdfPath, format: 'A4', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  console.log(`✓ ${path.relative(process.cwd(), pdfPath)}`);

  if (wantPng) {
    const pngPath = path.join(outDir, `${slug}.png`);
    await page.screenshot({ path: pngPath, fullPage: false });
    console.log(`✓ ${path.relative(process.cwd(), pngPath)}`);
  }
} finally {
  await browser.close();
}

console.log(`  Base ${money(inv.base)} · ${inv.iva.etiqueta} ${money(inv.iva.importe)} · Total ${money(inv.total)}`);
if (pending.length) {
  console.warn(`⚠ Campos pendientes (${pending.length}):`);
  for (const p of pending) console.warn(`  - ${p}`);
}
