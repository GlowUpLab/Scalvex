// problem — el dolor del cliente: título + texto + síntomas opcionales (máx. 4).
import { rich, when, kicker, icons } from '../helpers.mjs';

export const required = ['title'];

export default function problem(s, ctx) {
  const points = Array.isArray(s.points) ? s.points : [];
  const head = `
      <h2 class="title display">${rich(s.title)}</h2>
      ${when(s.body, `<p class="body">${rich(s.body)}</p>`)}`;
  // Con síntomas: título arriba y lista abajo. Sin síntomas: etiqueta arriba y título abajo.
  return points.length
    ? `
  <div class="layout problem has-points">
    <div class="problem-head">
      ${kicker(s.kicker ?? ctx.labels.problem)}
      ${head}
    </div>
    <ul class="pains">${points
      .map((p) => `<li><span class="mark mark-cross">${icons.cross}</span><span>${rich(p)}</span></li>`)
      .join('')}</ul>
  </div>`
    : `
  <div class="layout problem">
    ${kicker(s.kicker ?? ctx.labels.problem)}
    <div class="problem-head">${head}</div>
  </div>`;
}
