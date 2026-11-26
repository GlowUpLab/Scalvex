// Documento HTML de cada slide: tokens de marca, cabecera, contenido, pie y decoración.
import { esc, pad2, icons } from './helpers.mjs';
import { decoration } from './deco.mjs';

/** Formatos de salida. Todas las medidas en px; márgenes de seguridad ≥ 80px. */
export const FORMATS = {
  // 4:5 — formato recomendado para carruseles de Instagram y LinkedIn.
  portrait: { w: 1080, h: 1350, padX: 88, padTop: 84, padBottom: 84, ts: 1, gap: 56 },
  // 1:1
  square: { w: 1080, h: 1080, padX: 84, padTop: 80, padBottom: 80, ts: 0.86, gap: 44 },
  // 9:16 — deja libres las zonas superior e inferior que tapa la interfaz de Stories.
  story: { w: 1080, h: 1920, padX: 96, padTop: 210, padBottom: 250, ts: 1.18, gap: 80 },
};

const fontStack = (font, fallback) => `'${font.family}', ${fallback}`;

function rootTokens({ brand, colors, format }) {
  const f = FORMATS[format];
  const fonts = brand.fonts;
  return `:root {
    --w: ${f.w}px; --h: ${f.h}px;
    --pad-x: ${f.padX}px; --pad-top: ${f.padTop}px; --pad-bottom: ${f.padBottom}px;
    --gap: ${f.gap}px; --ts: ${f.ts};
    --c-bg: ${colors.bg}; --c-surface: ${colors.surface}; --c-text: ${colors.text};
    --c-muted: ${colors.muted}; --c-accent: ${colors.accent}; --c-accent2: ${colors.accent2};
    --c-on-accent: ${colors.onAccent};
    --font-display: ${fontStack(fonts.display, "'Arial Black', 'Helvetica Neue', Arial, sans-serif")};
    --font-body: ${fontStack(fonts.body, "'Helvetica Neue', Arial, sans-serif")};
    --font-mono: ${fontStack(fonts.mono, "'DejaVu Sans Mono', Menlo, monospace")};
    --display-weight: ${fonts.display.weight ?? 800};
    --display-stretch: ${fonts.display.stretch ?? '100%'};
    --body-weight: ${fonts.body.weight ?? 400};
    --mono-weight: ${fonts.mono.weight ?? 500};
  }`;
}

/**
 * @param {object} o
 * @param {object} o.brand        brand.json normalizado
 * @param {object} o.colors       colores finales (incluye onAccent)
 * @param {string} o.format       portrait | square | story
 * @param {object} o.slide        objeto del slide (type, variant, accent...)
 * @param {string} o.slideStyle   variables CSS en línea (acento propio del slide)
 * @param {string} o.variant      default | light | accent
 * @param {number} o.index        1..total
 * @param {number} o.total
 * @param {string} o.inner        HTML del tipo de slide
 * @param {object} o.assets       { cssHref, fitHref, fontHrefs[], logoHtml }
 */
export function slideDocument(o) {
  const { brand, colors, format, slide, slideStyle, variant, index, total, inner, assets } = o;
  const f = FORMATS[format];
  const isLast = index === total;
  const labels = brand.labels;

  const progress = Array.from({ length: total }, (_, i) => {
    const cls = i + 1 === index ? 'now' : i + 1 < index ? 'done' : '';
    return `<i class="${cls}"></i>`;
  }).join('');

  const footRight = isLast
    ? `${icons.bookmark.replace('<svg', '<svg class="icon-bookmark"')}<span>${esc(labels.last)}</span>`
    : `<span>${esc(labels.swipe)}</span>${icons.arrow}`;

  const deco = decoration({
    type: slide.type,
    w: f.w,
    h: f.h,
    index,
    total,
    format,
    padTop: f.padTop,
    padBottom: f.padBottom,
  });

  return `<!doctype html>
<html lang="${esc(brand.lang ?? 'es')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=${f.w}, height=${f.h}">
<title>${esc(brand.name)} — ${pad2(index)}/${pad2(total)}</title>
${assets.fontHrefs.map((h) => `<link rel="stylesheet" href="${h}">`).join('\n')}
<link rel="stylesheet" href="${assets.cssHref}">
<style>${rootTokens({ brand, colors, format })}</style>
</head>
<body>
<div class="slide fmt-${format} type-${esc(slide.type)} v-${esc(variant)}${index === 1 ? ' is-first' : ''}${isLast ? ' is-last' : ''}" style="${slideStyle}">
  ${deco}
  <header class="chrome-top">
    <div class="logo">${assets.logoHtml}</div>
    <div class="counter"><b>${pad2(index)}</b><span>/</span><span>${pad2(total)}</span></div>
  </header>
  <main class="content">${inner}</main>
  <footer class="chrome-bottom">
    <div class="progress">${progress}</div>
    <div class="foot-row">
      <div class="foot-left"><span class="handle">${esc(brand.handle)}</span>${
        brand.footer ? `<span class="foot-sep">/</span><span class="foot-text">${esc(brand.footer)}</span>` : ''
      }</div>
      <div class="foot-right">${footRight}</div>
    </div>
  </footer>
</div>
<script src="${assets.fitHref}"></script>
</body>
</html>`;
}

/** Hoja de contactos: cuadrícula de miniaturas de todos los slides. Devuelve { html, width }. */
export function contactSheetDocument({ brand, colors, title, slug, format, images, assets }) {
  const f = FORMATS[format];
  const n = images.length;
  const cols = n <= 4 ? n : n <= 10 ? Math.ceil(n / 2) : 5;
  const thumbW = format === 'story' ? 300 : 360;
  const thumbH = Math.round((thumbW * f.h) / f.w);
  const gap = 28;
  const pad = 56;
  const width = pad * 2 + cols * thumbW + (cols - 1) * gap;

  const html = `<!doctype html>
<html><head><meta charset="utf-8">
${assets.fontHrefs.map((h) => `<link rel="stylesheet" href="${h}">`).join('\n')}
<style>
  ${rootTokens({ brand, colors, format })}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: ${width}px; background: #e9e7e2; }
  body { padding: ${pad}px; font-family: var(--font-mono); color: #1b1b1d; }
  header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 32px; gap: 24px; }
  h1 { font-family: var(--font-display); font-weight: var(--display-weight); font-stretch: var(--display-stretch); font-size: 40px; letter-spacing: -0.02em; }
  .meta { font-size: 18px; letter-spacing: 0.08em; text-transform: uppercase; color: #6b6964; white-space: nowrap; }
  .grid { display: grid; grid-template-columns: repeat(${cols}, ${thumbW}px); gap: ${gap}px; }
  figure { display: flex; flex-direction: column; gap: 12px; }
  img { width: ${thumbW}px; height: ${thumbH}px; display: block; border-radius: 10px; box-shadow: 0 1px 0 rgba(0,0,0,.08), 0 18px 40px -24px rgba(0,0,0,.45); }
  figcaption { font-size: 16px; letter-spacing: 0.08em; color: #6b6964; }
</style></head>
<body>
  <header>
    <h1>${esc(title || slug)}</h1>
    <div class="meta">${esc(brand.name)} · ${esc(slug)} · ${f.w}×${f.h} · ${n} slides</div>
  </header>
  <div class="grid">
    ${images.map((src, i) => `<figure><img src="${src}"><figcaption>${pad2(i + 1)} / ${pad2(n)}</figcaption></figure>`).join('')}
  </div>
</body></html>`;
  return { html, width };
}
