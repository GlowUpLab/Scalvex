// point — idea numerada: número grande + título + texto.
import { esc, rich, when, kicker, pad2 } from '../helpers.mjs';

export const required = ['title'];

export default function point(s, ctx) {
  const number = s.number ?? pad2(ctx.index - 1);
  return `
  <div class="layout point">
    <div class="point-num display" data-fit-line data-bleed><span class="metal">${esc(number)}</span></div>
    <div class="point-main">
      ${kicker(s.kicker)}
      <h2 class="title display">${rich(s.title)}</h2>
      ${when(s.body, `<p class="body">${rich(s.body)}</p>`)}
    </div>
  </div>`;
}
