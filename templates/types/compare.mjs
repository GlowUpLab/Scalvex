// compare — dos columnas: antes/después o nosotros/ellos. La derecha se resalta.
import { esc, rich, when, kicker, icons } from '../helpers.mjs';

export const required = ['left', 'right'];

const column = (col, side) => `
  <div class="col col-${side}">
    <div class="col-label">${side === 'right' ? '<i class="col-dot"></i>' : ''}${esc(col.label ?? (side === 'left' ? 'Antes' : 'Después'))}</div>
    <ul>
      ${(col.items ?? [])
        .map(
          (it) =>
            `<li><span class="mark ${side === 'left' ? 'mark-cross' : 'mark-check'}">${side === 'left' ? icons.cross : icons.check}</span><span>${rich(it)}</span></li>`,
        )
        .join('')}
    </ul>
  </div>`;

export default function compare(s) {
  return `
  <div class="layout compare">
    <div class="compare-head">
      ${kicker(s.kicker)}
      ${when(s.title, `<h2 class="title display">${rich(s.title)}</h2>`)}
    </div>
    <div class="columns">
      ${column(s.left, 'left')}
      ${column(s.right, 'right')}
    </div>
  </div>`;
}
