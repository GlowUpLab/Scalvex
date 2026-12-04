// Decoración generada con código (SVG + CSS). Sin imágenes externas salvo el monograma de la
// marca (brand.monogram), que se usa como marca de agua en portada y cierre.
// Todo se pinta con variables CSS (--line, --line-strong, --hl, --gold-*) para seguir la paleta de
// brand.json y la variante de cada slide: filetes finos, arcos y escalas en dorado, brillos suaves.

const r1 = (n) => Math.round(n * 10) / 10;

/** Degradados dorados del SVG. Los colores salen de variables CSS (style="stop-color:var(...)"). */
function defs(id) {
  return `<defs>
    <linearGradient id="${id}-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color:var(--metal-hi)"/>
      <stop offset=".45" style="stop-color:var(--metal-mid)"/>
      <stop offset="1" style="stop-color:var(--metal-lo)"/>
    </linearGradient>
  </defs>`;
}

/**
 * Órbitas: circunferencias finas concéntricas y un arco dorado sobre una de ellas.
 * `arc`: { ring, from, len } en grados, medidos en sentido horario desde las 3 en punto.
 */
function orbits({ id, cx, cy, radii, dashed = [], arc, dot = true }) {
  let out = radii
    .map(
      (rr, i) =>
        `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(rr)}" class="d-line" fill="none" stroke-width="1.5"${
          dashed.includes(i) ? ' stroke-dasharray="2 9"' : ''
        }/>`,
    )
    .join('');
  if (arc) {
    const r = radii[arc.ring];
    out += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="none" stroke="url(#${id}-gold)" stroke-width="2.5" pathLength="360" stroke-dasharray="${arc.len} 360" stroke-dashoffset="${-arc.from}"/>`;
    if (dot) {
      const a = ((arc.from + arc.len) * Math.PI) / 180;
      out += `<circle cx="${r1(cx + Math.cos(a) * r)}" cy="${r1(cy + Math.sin(a) * r)}" r="6" class="d-fill"/>`;
    }
  }
  return out;
}

/** Dial / regla circular: marcas finas alrededor de un círculo. Motivo de "escala". */
function dial({ cx, cy, r, ticks = 72, major = 6, len = 12, hlFrom = 0, hlTo = 0.3, start = -90, sweep = 360 }) {
  let out = '';
  const full = sweep >= 360;
  const count = full ? ticks : ticks + 1; // un arco abierto incluye la marca final
  for (let i = 0; i < count; i++) {
    const t = i / ticks;
    const a = ((start + t * sweep) * Math.PI) / 180;
    const isMajor = i % major === 0;
    const l = isMajor ? len * 2.2 : len;
    const x1 = cx + Math.cos(a) * r;
    const y1 = cy + Math.sin(a) * r;
    const x2 = cx + Math.cos(a) * (r - l);
    const y2 = cy + Math.sin(a) * (r - l);
    const on = t >= hlFrom && t < hlTo;
    out += `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" class="${on ? 'd-hl' : isMajor ? 'd-strong' : 'd-line'}" stroke-width="${isMajor ? 2 : 1.5}"/>`;
  }
  return out;
}

/** Regla vertical en el margen derecho; el tramo dorado indica la posición en el carrusel. */
function ruler({ x, y1, y2, index, total, step = 16 }) {
  const n = Math.floor((y2 - y1) / step);
  const segStart = (index - 1) / total;
  const segEnd = index / total;
  let out = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const yy = y1 + i * step;
    const major = i % 5 === 0;
    const on = t >= segStart && t <= segEnd;
    const l = major ? 18 : 8;
    out += `<line x1="${x}" y1="${r1(yy)}" x2="${x - l}" y2="${r1(yy)}" class="${on ? 'd-hl' : major ? 'd-strong' : 'd-line'}" stroke-width="1.5"/>`;
  }
  return out;
}

/**
 * Devuelve el HTML de la capa decorativa para un slide.
 * @param {{type:string, w:number, h:number, index:number, total:number, format:string,
 *          padTop:number, padBottom:number, monogram:boolean}} ctx
 */
export function decoration(ctx) {
  const { type, w, h, index, total, format } = ctx;
  const story = format === 'story';
  const square = format === 'square';
  const id = `d${index}`;
  const headerH = 56;

  // Brillo cálido: rota entre esquinas para dar ritmo al carrusel.
  const corners = [
    [w * 0.88, h * 0.04],
    [w * 0.06, h * 0.98],
    [w * 0.1, h * 0.04],
    [w * 0.96, h * 0.92],
  ];
  const [gx, gy] = corners[(index - 1) % corners.length];
  const glowSize = Math.max(w, h) * 1.1;
  const glow = `<div class="glow" style="left:${r1(gx - glowSize / 2)}px;top:${r1(gy - glowSize / 2)}px;width:${r1(glowSize)}px;height:${r1(glowSize)}px"></div>`;

  let svg = '';
  let watermark = '';
  switch (type) {
    case 'cover':
    case 'cta': {
      // Portada y cierre comparten composición (sujetalibros): el monograma como marca de agua,
      // a sangre por la derecha, en el hueco que deja el texto (anclado abajo).
      if (ctx.monogram) {
        const ww = w * (square ? 0.62 : story ? 0.9 : 0.8);
        const wh = ww * 0.632; // proporción del monograma (424×268)
        const top = ctx.padTop + headerH + (story ? 120 : square ? 0 : 20);
        const left = w - ww * (type === 'cover' ? 0.84 : 0.88);
        watermark = `<div class="watermark" style="left:${r1(left)}px;top:${r1(top)}px;width:${r1(ww)}px;height:${r1(wh)}px"></div>`;
      }
      break;
    }
    case 'point': {
      // Órbitas en el hueco superior derecho, junto al número (el texto va abajo). El anillo
      // exterior empieza justo bajo la cabecera para no cruzar el contador.
      const r = w * (square ? 0.17 : 0.21);
      const outer = r * 1.32;
      const cy = ctx.padTop + headerH + 24 + outer;
      svg = orbits({ id, cx: w * 0.97, cy, radii: [r * 0.56, r, outer], dashed: [2], arc: { ring: 1, from: 100, len: 62 } });
      break;
    }
    case 'problem':
    case 'list':
    case 'compare': {
      // Regla en el margen derecho, fuera de la caja de texto: el tramo dorado marca la posición.
      svg = ruler({ x: w - 34, y1: ctx.padTop, y2: h - ctx.padBottom, index, total });
      break;
    }
    case 'stat': {
      // Indicador tipo "gauge" abierto por abajo (ahí van el texto y la fuente).
      // Se dibuja en el origen y templates/fit.js lo centra sobre la cifra (--ax, --ay).
      const inner = h - ctx.padTop - ctx.padBottom;
      const r = Math.min(w * 0.36, inner * (square ? 0.33 : 0.36));
      svg = `<g class="gauge">${
        orbits({ id, cx: 0, cy: 0, radii: [r * 1.13], dashed: [0] }) +
        dial({ cx: 0, cy: 0, r, ticks: 88, major: 8, len: 10, hlFrom: 0, hlTo: 0.62, start: 160, sweep: 220 })
      }</g>`;
      break;
    }
    case 'quote': {
      // Órbitas desde la esquina superior derecha, lejos del texto de la cita. Los radios esquivan
      // el contador de la cabecera (pasan por fuera de él) y el arco dorado va en el anillo exterior.
      const cy = ctx.padTop - 84;
      const radii = square ? [w * 0.245, w * 0.315] : [w * 0.27, w * 0.38];
      svg = orbits({ id, cx: w, cy, radii, dashed: [0], arc: { ring: 1, from: 100, len: 42 } });
      break;
    }
    default:
      break;
  }

  return `
  <div class="deco" aria-hidden="true">
    ${glow}
    ${watermark}
    ${svg ? `<svg class="deco-svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${defs(id)}${svg}</svg>` : ''}
    <div class="grain"></div>
  </div>`;
}
