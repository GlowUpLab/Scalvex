// stat — cifra grande + explicación + fuente (recomendado: datos verificables).
import { esc, rich, when, kicker } from '../helpers.mjs';

export const required = ['value', 'caption'];

export default function stat(s, ctx) {
  return `
  <div class="layout stat">
    ${kicker(s.kicker)}
    <div class="stat-main">
      <div class="stat-value display" data-fit-line><span class="metal" data-anchor>${rich(s.value)}</span></div>
      <p class="stat-caption">${rich(s.caption)}</p>
      ${when(s.source, `<p class="stat-source">${esc(ctx.labels.source)}: ${esc(s.source)}</p>`)}
    </div>
  </div>`;
}
