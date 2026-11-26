// cta — cierre: título + acción + handle. Por defecto usa la variante "accent".
import { esc, rich, when, kicker, icons } from '../helpers.mjs';

export const required = ['title', 'action'];
export const defaultVariant = 'accent';

export default function cta(s, ctx) {
  return `
  <div class="layout cta">
    ${kicker(s.kicker)}
    <div class="cta-main">
      <h2 class="cta-title display">${rich(s.title)}</h2>
      ${when(s.body, `<p class="body">${rich(s.body)}</p>`)}
      <div class="cta-row">
        <div class="cta-action"><span>${rich(s.action)}</span>${icons.arrow}</div>
      </div>
      <div class="cta-handle">${esc(s.handle ?? ctx.brand.handle)}</div>
    </div>
  </div>`;
}
