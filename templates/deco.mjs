// Decoración geométrica generada con código (SVG + CSS). Sin imágenes externas.
// Todas las formas usan variables CSS (--hl, --line, --line-strong) para adaptarse
// a la paleta de brand.json y a la variante de cada slide.

const r1 = (n) => Math.round(n * 10) / 10;

/** Dial / regla circular: marcas alrededor de un círculo. Motivo de "escala". */
function dial({ cx, cy, r, ticks = 72, major = 6, len = 16, hlFrom = 0, hlTo = 0.3, start = -90, sweep = 360 }) {
  let out = '';
  const full = sweep >= 360;
  const count = full ? ticks : ticks + 1; // un arco abierto incluye la marca final
  for (let i = 0; i < count; i++) {
    const t = i / ticks;
    const a = ((start + t * sweep) * Math.PI) / 180;
    const isMajor = i % major === 0;
    const l = isMajor ? len * 2 : len;
    const x1 = cx + Math.cos(a) * r;
    const y1 = cy + Math.sin(a) * r;
    const x2 = cx + Math.cos(a) * (r - l);
    const y2 = cy + Math.sin(a) * (r - l);
    const on = t >= hlFrom && t < hlTo;
    out += `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" class="${on ? 'd-hl' : isMajor ? 'd-strong' : 'd-line'}" stroke-width="${isMajor ? 3 : 2}"/>`;
  }
  return out;
}

function rings({ cx, cy, radii, dashed = [] }) {
  return radii
    .map(
      (rr, i) =>
        `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(rr)}" class="d-ring" fill="none" stroke-width="2"${dashed.includes(i) ? ' stroke-dasharray="4 10"' : ''}/>`,
    )
    .join('');
}

/** Punto en órbita sobre un círculo. */
function orbitDot({ cx, cy, r, angle, size = 14 }) {
  const a = (angle * Math.PI) / 180;
  return `<circle cx="${r1(cx + Math.cos(a) * r)}" cy="${r1(cy + Math.sin(a) * r)}" r="${size}" class="d-fill"/>`;
}

/** Campo de pequeñas cruces (×) en retícula, se desvanece con una máscara. */
function crossField({ x, y, w, h, step = 54, size = 7, id }) {
  let marks = '';
  for (let yy = y; yy <= y + h; yy += step) {
    for (let xx = x; xx <= x + w; xx += step) {
      marks += `<path d="M${xx - size} ${yy - size}L${xx + size} ${yy + size}M${xx + size} ${yy - size}L${xx - size} ${yy + size}"/>`;
    }
  }
  return `
    <defs>
      <radialGradient id="${id}-g" cx="1" cy="0.35" r="1">
        <stop offset="0" stop-color="#fff" stop-opacity="1"/>
        <stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </radialGradient>
      <mask id="${id}-m"><rect x="${x - step}" y="${y - step}" width="${w + step * 2}" height="${h + step * 2}" fill="url(#${id}-g)"/></mask>
    </defs>
    <g mask="url(#${id}-m)" class="d-strong" stroke-width="2" stroke-linecap="square">${marks}</g>`;
}

/** Regla vertical en el margen derecho; el tramo resaltado indica la posición en el carrusel. */
function ruler({ x, y1, y2, index, total, step = 18 }) {
  const n = Math.floor((y2 - y1) / step);
  const segStart = (index - 1) / total;
  const segEnd = index / total;
  let out = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const yy = y1 + i * step;
    const major = i % 5 === 0;
    const on = t >= segStart && t <= segEnd;
    const l = major ? 22 : 11;
    out += `<line x1="${x}" y1="${r1(yy)}" x2="${x - l}" y2="${r1(yy)}" class="${on ? 'd-hl' : major ? 'd-strong' : 'd-line'}" stroke-width="2"/>`;
  }
  return out;
}

/**
 * Devuelve el HTML de la capa decorativa para un slide.
 * @param {{type:string, w:number, h:number, index:number, total:number, format:string, padTop:number, padBottom:number}} ctx
 */
export function decoration(ctx) {
  const { type, w, h, index, total, format } = ctx;
  const story = format === 'story';
  const square = format === 'square';
  const id = `d${index}`;

  // Brillo de acento: rota entre esquinas para dar ritmo al carrusel.
  const corners = [
    [w * 0.92, h * 0.06],
    [w * 0.05, h * 0.95],
    [w * 0.08, h * 0.08],
    [w * 0.95, h * 0.9],
  ];
  const [gx, gy] = corners[(index - 1) % corners.length];
  const glowSize = Math.max(w, h) * 0.95;
  const glow = `<div class="glow" style="left:${r1(gx - glowSize / 2)}px;top:${r1(gy - glowSize / 2)}px;width:${r1(glowSize)}px;height:${r1(glowSize)}px"></div>`;
  const grid = `<div class="grid-bg" style="--gx:${r1((gx / w) * 100)}%;--gy:${r1((gy / h) * 100)}%"></div>`;

  let svg = '';
  switch (type) {
    case 'cover':
    case 'cta': {
      // Dial en la zona superior derecha, bajo la cabecera y fuera del texto principal.
      // La portada y el cierre comparten composición (sujetalibros visual).
      const r = square ? w * 0.15 : w * 0.2;
      const cx = w * (square ? 0.86 : 0.83);
      const top = ctx.padTop + 44 + (square ? 30 : 90);
      const cy = story ? h * 0.25 : top + r;
      const cover = type === 'cover';
      svg =
        rings({ cx, cy, radii: [r * 0.62, r * 1.42, r * 2.1], dashed: [1] }) +
        dial({ cx, cy, r, hlFrom: cover ? 0 : 0.5, hlTo: cover ? 0.32 : 0.82 }) +
        orbitDot({ cx, cy, r: r * 1.42, angle: cover ? 64 : -24, size: 12 });
      break;
    }
    case 'problem': {
      const top = ctx.padTop + 44 + 40;
      const fw = w * 0.46;
      const fh = (h - top - ctx.padBottom) * (story ? 0.4 : 0.55);
      svg = crossField({ x: w - fw, y: top, w: fw, h: fh, id });
      break;
    }
    case 'point':
    case 'list':
    case 'compare': {
      svg = ruler({ x: w - 34, y1: ctx.padTop, y2: h - ctx.padBottom, index, total });
      if (type === 'point') {
        // Anillos en el hueco superior derecho, al lado del número.
        const r = w * (square ? 0.2 : 0.24);
        const cy = ctx.padTop + 44 + (square ? r * 0.9 : r * 1.15);
        svg += rings({ cx: w * 0.94, cy, radii: [r * 0.55, r, r * 1.5], dashed: [2] });
      }
      break;
    }
    case 'stat': {
      // Indicador tipo "gauge" abierto por abajo (ahí van el texto y la fuente).
      // Se dibuja en el origen y templates/fit.js lo centra sobre la cifra (--ax, --ay).
      const inner = h - ctx.padTop - ctx.padBottom;
      const r = Math.min(w * 0.4, inner * 0.4);
      svg = `<g class="gauge">${
        rings({ cx: 0, cy: 0, radii: [r * 1.15], dashed: [0] }) +
        dial({ cx: 0, cy: 0, r, ticks: 72, major: 6, len: 14, hlFrom: 0, hlTo: 0.62, start: 160, sweep: 220 })
      }</g>`;
      break;
    }
    case 'quote': {
      // Anillos en la esquina superior derecha, lejos del texto de la cita.
      svg = rings({ cx: w, cy: 0, radii: [w * 0.26, w * 0.4, w * 0.54], dashed: [1] });
      break;
    }
    default:
      break;
  }

  return `
  <div class="deco" aria-hidden="true">
    ${glow}
    ${grid}
    ${svg ? `<svg class="deco-svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${svg}</svg>` : ''}
    <div class="grain"></div>
  </div>`;
}
