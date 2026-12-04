// Utilidades compartidas por las plantillas.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapa texto plano para insertarlo en HTML. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

/**
 * Texto con marcado mínimo, siempre escapado primero:
 *   *texto*   -> resaltado con el color de acento
 *   **texto** -> negrita
 *   \n        -> salto de línea
 */
export function rich(value) {
  return esc(value)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<span class="hl">$1</span>')
    .replace(/\r?\n/g, '<br>');
}

/** Número con dos cifras: 1 -> "01". */
export const pad2 = (n) => String(n).padStart(2, '0');

/** Renderiza `html` solo si `value` tiene contenido. */
export const when = (value, html) => (value === undefined || value === null || value === '' ? '' : html);

/** Etiqueta pequeña (versalitas espaciadas) precedida de un filete de metal. */
export const kicker = (text) =>
  when(text, `<div class="kicker"><i class="kicker-rule"></i><span>${rich(text)}</span></div>`);

/** Iniciales para el avatar generado (sin fotos). */
export function initials(name) {
  const clean = String(name ?? '').replace(/[[\]().,·]/g, ' ').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (!parts.length) return '··';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Iconos mínimos en SVG, de trazo fino (trazo = currentColor). */
export const icons = {
  arrow: `<svg viewBox="0 0 56 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"><path d="M1 12h52M43 3l10 9-10 9"/></svg>`,
  cross: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><path d="M5 5l14 14M19 5L5 19"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square"><path d="M3.5 12.5l5.5 5.5L20.5 6.5"/></svg>`,
  bookmark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="miter"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>`,
};
