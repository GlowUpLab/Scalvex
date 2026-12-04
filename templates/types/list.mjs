// list — título + 3 a 5 viñetas numeradas.
import { rich, kicker, pad2 } from '../helpers.mjs';

export const required = ['title', 'bullets'];

export default function list(s) {
  return `
  <div class="layout list">
    <div class="list-head">
      ${kicker(s.kicker)}
      <h2 class="title display">${rich(s.title)}</h2>
    </div>
    <ol class="bullets">
      ${s.bullets
        .map((b, i) => `<li><span class="b-idx metal">${pad2(i + 1)}</span><span class="b-text">${rich(b)}</span></li>`)
        .join('')}
    </ol>
  </div>`;
}
