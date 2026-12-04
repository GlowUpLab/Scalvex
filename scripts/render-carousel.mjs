#!/usr/bin/env node
// Renderiza un carrusel (carousels/<slug>/slides.json) a PNG con HTML/CSS/SVG + Playwright.
//
//   npm run carousel -- <slug> [--format portrait|square|story|all] [--slide 1,3]
//
// Salida (formato por defecto, 1080×1350):
//   out/carousels/<slug>/01.png …, contact-sheet.png, caption.txt
// Otros formatos: out/carousels/<slug>/square/… y out/carousels/<slug>/story/…
//
// Requisitos: `npm install`. En macOS/Windows instala además el navegador una vez:
//   npx playwright install chromium

import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { FORMATS, slideDocument, contactSheetDocument } from '../templates/shell.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = (p) => path.relative(ROOT, p) || '.';
const fileUrl = (p) => pathToFileURL(p).href;

const DEFAULT_LABELS = { swipe: 'Desliza', last: 'Guárdalo', problem: 'El problema', source: 'Fuente' };
const VARIANTS = ['default', 'light', 'accent'];

// ───────────────────────── CLI ─────────────────────────

function usage(code = 0) {
  console.log(`
Uso: npm run carousel -- <slug> [opciones]

  <slug>                 carpeta dentro de carousels/ (p. ej. _example)

Opciones:
  --format <f>           portrait (1080×1350, por defecto) | square (1080×1080)
                         | story (1080×1920) | all
  --slide <n[,n…]>       renderiza solo esos slides (sin hoja de contactos)
  -h, --help             muestra esta ayuda
`);
  process.exit(code);
}

function parseArgs(argv) {
  const args = { slug: null, formats: ['portrait'], only: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const [flag, inline] = a.startsWith('--') && a.includes('=') ? a.split(/=(.*)/s) : [a, undefined];
    const value = () => inline ?? argv[++i];
    if (flag === '-h' || flag === '--help') usage(0);
    else if (flag === '--format' || flag === '-f') {
      const v = String(value() ?? '').toLowerCase();
      if (v === 'all') args.formats = Object.keys(FORMATS);
      else if (FORMATS[v]) args.formats = [v];
      else fail(`Formato desconocido "${v}". Usa: ${Object.keys(FORMATS).join(', ')}, all`);
    } else if (flag === '--slide' || flag === '--slides') {
      args.only = String(value() ?? '')
        .split(',')
        .map((n) => parseInt(n, 10))
        .filter((n) => Number.isInteger(n) && n > 0);
    } else if (flag.startsWith('-')) fail(`Opción desconocida: ${flag}`);
    else if (!args.slug) args.slug = a;
    else fail(`Argumento inesperado: ${a}`);
  }
  if (!args.slug) usage(1);
  return args;
}

function fail(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

// ───────────────────────── Color ─────────────────────────

function parseHex(hex) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex ?? '').trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

function luminance(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

const toHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase();

/** Mezcla dos colores hex: t = 0 → a, t = 1 → b. */
function mixHex(a, b, t) {
  const [x, y] = [parseHex(a), parseHex(b)];
  if (!x || !y) return a;
  return toHex(x.map((v, i) => v + (y[i] - v) * t));
}

/**
 * Tonos del metal (oscuro, tinta y brillo) derivados de un acento. Se usan cuando la marca no
 * los define o cuando un carrusel / slide cambia el acento, para que los degradados sigan al color.
 */
function metalTones(accent) {
  return {
    goldDeep: mixHex(accent, '#000000', 0.43),
    goldInk: mixHex(accent, '#000000', 0.27),
    goldLight: mixHex(accent, '#FFFFFF', 0.78),
  };
}

/** Elige el color de texto con más contraste sobre `accent` (prioriza colores de la marca). */
function onAccentFor(accent, colors) {
  const a = parseHex(accent);
  if (!a) return colors.text;
  const brandCandidates = [colors.bg, colors.text].filter((c) => parseHex(c));
  let best = brandCandidates.sort((x, y) => contrast(a, parseHex(y)) - contrast(a, parseHex(x)))[0];
  if (!best || contrast(a, parseHex(best)) < 3) {
    best = contrast(a, [0, 0, 0]) >= contrast(a, [255, 255, 255]) ? '#000000' : '#FFFFFF';
  }
  return best;
}

// ───────────────────────── Carga de marca y contenido ─────────────────────────

async function readJson(file, what) {
  if (!existsSync(file)) fail(`No existe ${what}: ${rel(file)}`);
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (e) {
    fail(`JSON inválido en ${rel(file)}: ${e.message}`);
  }
}

function findPackageDir(pkg) {
  let dir = ROOT;
  while (true) {
    const candidate = path.join(dir, 'node_modules', pkg);
    if (existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function normalizeFont(font, role) {
  if (!font) return null;
  if (typeof font === 'string') return { family: font };
  if (!font.family) fail(`brand.json: fonts.${role} necesita "family"`);
  return font;
}

/** Devuelve las hojas de estilo (file://) que declaran las fuentes. */
async function fontStylesheets(fonts, buildDir) {
  const hrefs = [];
  let customCss = '';
  for (const [role, font] of Object.entries(fonts)) {
    if (font.package) {
      const dir = findPackageDir(font.package);
      if (!dir) fail(`No se encuentra la fuente ${font.package} (fonts.${role}). Ejecuta "npm install".`);
      // "italic": hoja opcional con la cursiva real (p. ej. opsz-italic.css); sin ella el navegador la simula.
      for (const [key, sheet] of [['css', font.css ?? 'index.css'], ['italic', font.italic]]) {
        if (!sheet) continue;
        const css = path.join(dir, sheet);
        if (!existsSync(css)) fail(`No existe ${rel(css)} (fonts.${role}.${key})`);
        if (!hrefs.includes(fileUrl(css))) hrefs.push(fileUrl(css));
      }
    } else if (Array.isArray(font.files)) {
      // Fuentes propias de la marca: [{ "path": "brand/fonts/X.woff2", "weight": "400 800", "style": "normal" }]
      for (const f of font.files) {
        const p = path.resolve(ROOT, f.path);
        if (!existsSync(p)) fail(`No existe la fuente ${f.path} (fonts.${role})`);
        customCss += `@font-face{font-family:'${font.family}';src:url('${fileUrl(p)}');font-weight:${f.weight ?? 'normal'};font-style:${f.style ?? 'normal'};font-display:block;}\n`;
      }
    }
  }
  if (customCss) {
    const file = path.join(buildDir, 'brand-fonts.css');
    await writeFile(file, customCss);
    hrefs.push(fileUrl(file));
  }
  return hrefs;
}

const MIME = { '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml' };

/** Imagen de la marca como data URI (las máscaras CSS no cargan file:// entre archivos). */
async function dataUri(p) {
  const mime = MIME[path.extname(p).toLowerCase()] ?? 'application/octet-stream';
  return `data:${mime};base64,${(await readFile(p)).toString('base64')}`;
}

/**
 * Logo de la cabecera. Devuelve { html, mask }:
 *  - SVG: en línea, así hereda currentColor y se adapta solo a cada variante.
 *  - PNG/WebP (p. ej. el logo dorado sobre transparente): <img> tal cual sobre fondo oscuro, y
 *    `mask` (data URI) para que en las variantes clara y de acento se pinte con los colores de la
 *    marca en vez de desaparecer sobre el fondo.
 */
async function logoAsset(brand) {
  const fallback = { html: `<span class="display logo-text">${brand.name}</span>`, mask: null };
  if (!brand.logo) return fallback;
  const p = path.resolve(ROOT, brand.logo);
  if (!existsSync(p)) {
    console.warn(`⚠ Logo no encontrado (${brand.logo}); se usa el nombre de la marca.`);
    return fallback;
  }
  if (p.toLowerCase().endsWith('.svg')) {
    const html = (await readFile(p, 'utf8'))
      .replace(/<\?xml[\s\S]*?\?>/g, '')
      .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .trim();
    return { html, mask: null };
  }
  return { html: `<img src="${fileUrl(p)}" alt="${brand.name}">`, mask: await dataUri(p) };
}

/** Monograma para la marca de agua de portada y cierre (opcional: brand.monogram). */
async function monogramAsset(brand) {
  if (!brand.monogram) return null;
  const p = path.resolve(ROOT, brand.monogram);
  if (!existsSync(p)) {
    console.warn(`⚠ Monograma no encontrado (${brand.monogram}); se omite la marca de agua.`);
    return null;
  }
  return dataUri(p);
}

async function loadTypes() {
  const dir = path.join(ROOT, 'templates', 'types');
  const types = {};
  for (const file of (await readdir(dir)).filter((f) => f.endsWith('.mjs'))) {
    const mod = await import(fileUrl(path.join(dir, file)));
    types[path.basename(file, '.mjs')] = mod;
  }
  return types;
}

function validate(spec, types, slug) {
  const errors = [];
  const warnings = [];
  if (!Array.isArray(spec.slides) || spec.slides.length === 0) errors.push('"slides" debe ser una lista con al menos un slide.');
  (spec.slides ?? []).forEach((s, i) => {
    const where = `slide ${i + 1}${s?.type ? ` (${s.type})` : ''}`;
    if (!s || typeof s !== 'object') return errors.push(`${where}: debe ser un objeto.`);
    if (!types[s.type]) return errors.push(`${where}: tipo desconocido "${s.type}". Tipos: ${Object.keys(types).join(', ')}.`);
    for (const key of types[s.type].required ?? []) {
      if (s[key] === undefined || s[key] === null || s[key] === '') errors.push(`${where}: falta el campo "${key}".`);
    }
    if (s.variant && !VARIANTS.includes(s.variant)) errors.push(`${where}: variant "${s.variant}" no válida (${VARIANTS.join(', ')}).`);
    if (s.accent && !parseHex(s.accent)) warnings.push(`${where}: accent "${s.accent}" no es hexadecimal; no se calcula el contraste.`);
    if (s.type === 'list' && Array.isArray(s.bullets) && (s.bullets.length < 3 || s.bullets.length > 5))
      warnings.push(`${where}: se recomiendan 3–5 viñetas (hay ${s.bullets.length}).`);
    if (s.type === 'list' && s.bullets && !Array.isArray(s.bullets)) errors.push(`${where}: "bullets" debe ser una lista.`);
    if (s.type === 'problem' && Array.isArray(s.points) && s.points.length > 4)
      warnings.push(`${where}: más de 4 "points" reduce mucho el tamaño del texto.`);
    if (s.type === 'compare') {
      for (const side of ['left', 'right']) {
        if (s[side] && !Array.isArray(s[side].items)) errors.push(`${where}: "${side}.items" debe ser una lista.`);
      }
    }
  });
  if (spec.slides?.length > 20) warnings.push('Instagram admite hasta 20 slides por carrusel; LinkedIn recomienda menos.');
  if (errors.length) fail(`carousels/${slug}/slides.json tiene errores:\n  - ${errors.join('\n  - ')}`);
  return warnings;
}

function buildCaption(spec) {
  const parts = [];
  if (spec.caption) parts.push(Array.isArray(spec.caption) ? spec.caption.join('\n\n') : String(spec.caption));
  if (Array.isArray(spec.hashtags) && spec.hashtags.length) {
    parts.push(spec.hashtags.map((h) => (String(h).startsWith('#') ? h : `#${h}`)).join(' '));
  }
  return parts.join('\n\n').trim();
}

// ───────────────────────── Render ─────────────────────────

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const { slug } = args;

  const brand = await readJson(path.join(ROOT, 'brand', 'brand.json'), 'la marca');
  const spec = await readJson(path.join(ROOT, 'carousels', slug, 'slides.json'), `el carrusel "${slug}"`);
  const types = await loadTypes();
  const warnings = validate(spec, types, slug);

  brand.labels = { ...DEFAULT_LABELS, ...(brand.labels ?? {}) };
  brand.fonts = brand.fonts ?? {};
  const fonts = {
    display: normalizeFont(brand.fonts.display, 'display') ?? { family: 'Arial Black' },
    body: normalizeFont(brand.fonts.body, 'body') ?? { family: 'Arial' },
  };
  fonts.mono = normalizeFont(brand.fonts.mono, 'mono') ?? fonts.body;
  brand.fonts = fonts;

  // Colores: brand.json + overrides opcionales del carrusel ("colors" en slides.json).
  const colors = { ...brand.colors, ...(spec.colors ?? {}) };
  for (const k of ['bg', 'surface', 'text', 'muted', 'accent', 'accent2']) {
    if (!colors[k]) fail(`Falta colors.${k} en brand/brand.json`);
  }
  colors.onAccent = colors.onAccent ?? onAccentFor(colors.accent, colors);
  // Tonos del metal: los de la marca, salvo que el carrusel cambie el acento sin indicarlos.
  const accentOverridden = spec.colors?.accent && spec.colors.accent !== brand.colors.accent;
  const derived = metalTones(colors.accent);
  for (const k of Object.keys(derived)) {
    if (spec.colors?.[k]) continue;
    if (accentOverridden || !colors[k]) colors[k] = derived[k];
  }

  const buildRoot = path.join(ROOT, 'out', '.build', slug);
  await mkdir(buildRoot, { recursive: true });
  const logo = await logoAsset(brand);
  const assets = {
    cssHref: fileUrl(path.join(ROOT, 'templates', 'slide.css')),
    fitHref: fileUrl(path.join(ROOT, 'templates', 'fit.js')),
    fontHrefs: await fontStylesheets(fonts, buildRoot),
    logoHtml: logo.html,
    logoMask: logo.mask,
    monogram: await monogramAsset(brand),
  };

  const total = spec.slides.length;
  const selected = spec.slides
    .map((s, i) => ({ slide: s, index: i + 1 }))
    .filter(({ index }) => !args.only || args.only.includes(index));
  if (!selected.length) fail(`--slide no coincide con ningún slide (hay ${total}).`);

  const outRoot = path.join(ROOT, 'out', 'carousels', slug);
  await mkdir(outRoot, { recursive: true });

  let browser;
  try {
    browser = await chromium.launch();
  } catch (e) {
    fail(
      `No se pudo abrir Chromium (${e.message.split('\n')[0]}).\n` +
        `  Instálalo una vez con:  npx playwright install chromium`,
    );
  }

  const problems = [];
  try {
    for (const format of args.formats) {
      const f = FORMATS[format];
      const outDir = format === 'portrait' ? outRoot : path.join(outRoot, format);
      const buildDir = path.join(buildRoot, format);
      await mkdir(outDir, { recursive: true });
      await mkdir(buildDir, { recursive: true });

      // Limpia PNG antiguos solo si se renderiza el carrusel completo.
      if (!args.only) {
        for (const file of await readdir(outDir)) {
          if (/^\d{2,}\.png$/.test(file) || file === 'contact-sheet.png') await rm(path.join(outDir, file));
        }
      }

      console.log(`\n▸ ${slug} · ${format} ${f.w}×${f.h} → ${rel(outDir)}/`);
      const context = await browser.newContext({ viewport: { width: f.w, height: f.h }, deviceScaleFactor: 1 });
      const page = await context.newPage();
      page.on('pageerror', (err) => problems.push(`${format}: error JS en la página: ${err.message}`));

      for (const { slide, index } of selected) {
        const type = types[slide.type];
        const variant = slide.variant ?? type.defaultVariant ?? 'default';
        const ctx = { brand, labels: brand.labels, index, total, format };
        let slideStyle = '';
        if (slide.accent) {
          const t = parseHex(slide.accent) ? metalTones(slide.accent) : null;
          slideStyle =
            `--c-accent: ${slide.accent}; --c-on-accent: ${slide.onAccent ?? onAccentFor(slide.accent, colors)};` +
            (t ? ` --c-gold-deep: ${t.goldDeep}; --c-gold-ink: ${t.goldInk}; --c-gold-light: ${t.goldLight};` : '');
        }
        const html = slideDocument({
          brand,
          colors,
          format,
          slide,
          slideStyle,
          variant,
          index,
          total,
          inner: type.default(slide, ctx),
          assets,
        });
        const name = String(index).padStart(2, '0');
        const htmlFile = path.join(buildDir, `${name}.html`);
        await writeFile(htmlFile, html);
        await page.goto(fileUrl(htmlFile), { waitUntil: 'load' });
        await page.waitForFunction(() => document.documentElement.dataset.fitDone === '1', null, { timeout: 20000 });
        const fit = await page.evaluate(() => window.__fit);
        await page.screenshot({ path: path.join(outDir, `${name}.png`), clip: { x: 0, y: 0, width: f.w, height: f.h } });

        const note = fit.overflow
          ? `  ⚠ DESBORDA (${fit.offenders.join(', ') || 'contenido'}) — acorta el texto`
          : fit.fit < 0.6
            ? '  · texto muy reducido, considera acortarlo'
            : '';
        console.log(`  ${name}  ${slide.type.padEnd(8)} ${variant.padEnd(7)} fit ${fit.fit.toFixed(2)}${note}`);
        if (fit.overflow) problems.push(`${format} slide ${name}: el texto no cabe incluso al tamaño mínimo.`);
        if (fit.fontError) problems.push(`${format} slide ${name}: error cargando fuentes (${fit.fontError}).`);
      }

      if (!args.only) {
        const images = selected.map(({ index }) => fileUrl(path.join(outDir, `${String(index).padStart(2, '0')}.png`)));
        const sheet = contactSheetDocument({ brand, colors, title: spec.title, slug, format, images, assets });
        const sheetFile = path.join(buildDir, 'contact-sheet.html');
        await writeFile(sheetFile, sheet.html);
        await page.setViewportSize({ width: sheet.width, height: 800 });
        await page.goto(fileUrl(sheetFile), { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: path.join(outDir, 'contact-sheet.png'), fullPage: true });
        console.log(`  ✓ contact-sheet.png`);
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }

  const caption = buildCaption(spec);
  if (caption) {
    await writeFile(path.join(outRoot, 'caption.txt'), caption + '\n');
    console.log(`\n✓ ${rel(path.join(outRoot, 'caption.txt'))}`);
  }

  for (const w of warnings) console.warn(`⚠ ${w}`);
  for (const p of problems) console.warn(`⚠ ${p}`);
  console.log(problems.length ? '\nTerminado con avisos.' : '\nListo.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
