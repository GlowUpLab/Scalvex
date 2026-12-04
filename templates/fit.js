// Auto-ajuste de texto dentro de la página (se ejecuta en Chromium).
//
// 1) [data-fit-line]: elementos de una sola línea (cifras grandes). Reduce su
//    variable --line-fit hasta que el texto cabe en el ancho disponible.
// 2) .content: reduce --fit (escala global de la tipografía del slide) con una
//    búsqueda binaria hasta que nada desborda la caja de contenido.
//
// Resultado en window.__fit y <html data-fit-done="1"> para que el script de
// Node sepa cuándo puede hacer la captura.
(async () => {
  const MIN_FIT = 0.4;
  const STEPS = 14;
  const report = { fit: 1, lineFits: [], overflow: false, offenders: [] };

  try {
    document.body.getBoundingClientRect();
    const text = document.body.innerText;
    const css = getComputedStyle(document.documentElement);
    const families = ['--font-display', '--font-body', '--font-mono']
      .map((v) => css.getPropertyValue(v).split(',')[0].trim())
      .filter(Boolean);
    // Redonda y cursiva (los resaltados de los titulares van en cursiva).
    await Promise.all(
      families.flatMap((f) =>
        ['400', '700', 'italic 400', 'italic 700'].map((w) => document.fonts.load(`${w} 64px ${f}`, text).catch(() => {})),
      ),
    );
    await document.fonts.ready;
  } catch (e) {
    report.fontError = String(e);
  }

  const content = document.querySelector('.content');
  const EPS = 1;

  const describe = (el) =>
    el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '');

  function findOverflow() {
    // Se comprueban las cajas de bloque (no content.scrollHeight): el área de los glifos con
    // interlineado ajustado puede sobresalir unos px sin que haya un desborde visible.
    const box = content.getBoundingClientRect();
    for (const el of content.querySelectorAll('*')) {
      if (el.closest('[data-nofit]') || el.closest('svg')) continue;
      // Los elementos en línea (resaltados, negritas) pueden sobresalir verticalmente de su
      // línea con interlineados ajustados; su desborde real ya lo detecta el bloque padre.
      if (getComputedStyle(el).display === 'inline') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      // [data-bleed]: se permite un ligero sangrado a la izquierda (ajuste óptico).
      const leftTol = el.closest('[data-bleed]') ? parseFloat(getComputedStyle(el).fontSize) * 0.12 : 0;
      if (r.right > box.right + EPS || r.left < box.left - EPS - leftTol || r.bottom > box.bottom + EPS || r.top < box.top - EPS) return el;
      if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + EPS) return el;
    }
    return null;
  }

  // Paso 1: líneas únicas al ancho.
  for (const el of document.querySelectorAll('[data-fit-line]')) {
    el.style.setProperty('--line-fit', '1');
    const fits = () => el.scrollWidth <= el.clientWidth + EPS;
    if (!fits()) {
      let lo = 0.1;
      let hi = 1;
      for (let i = 0; i < STEPS; i++) {
        const mid = (lo + hi) / 2;
        el.style.setProperty('--line-fit', String(mid));
        if (fits()) lo = mid;
        else hi = mid;
      }
      el.style.setProperty('--line-fit', String(lo));
      report.lineFits.push(Math.round(lo * 1000) / 1000);
    }
  }

  // Paso 2: escala global del contenido.
  if (content) {
    const setFit = (v) => content.style.setProperty('--fit', String(v));
    setFit(1);
    if (findOverflow()) {
      let lo = MIN_FIT;
      let hi = 1;
      setFit(lo);
      if (findOverflow()) {
        report.overflow = true;
        hi = lo;
      } else {
        for (let i = 0; i < STEPS; i++) {
          const mid = (lo + hi) / 2;
          setFit(mid);
          if (findOverflow()) hi = mid;
          else lo = mid;
        }
      }
      setFit(lo);
      report.fit = Math.round(lo * 1000) / 1000;
      const bad = findOverflow();
      if (bad) {
        report.overflow = true;
        report.offenders.push(describe(bad));
      }
    }
  }

  // Paso 3: anclas para la decoración (p. ej. el gauge del slide "stat" se centra en la cifra).
  const slide = document.querySelector('.slide');
  const anchor = document.querySelector('[data-anchor]');
  if (slide && anchor) {
    const s = slide.getBoundingClientRect();
    const a = anchor.getBoundingClientRect();
    slide.style.setProperty('--ax', String(Math.round(a.left - s.left + a.width / 2)));
    slide.style.setProperty('--ay', String(Math.round(a.top - s.top + a.height / 2)));
  }

  window.__fit = report;
  document.documentElement.dataset.fitDone = '1';
})();
