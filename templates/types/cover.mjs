// cover — gancho principal (hook) + subtítulo (subhook).
import { rich, when, kicker } from '../helpers.mjs';

export const required = ['hook'];

export default function cover(s) {
  return `
  <div class="layout cover">
    ${kicker(s.kicker)}
    <div class="cover-main">
      <h1 class="hook display">${rich(s.hook)}</h1>
      ${when(s.subhook, `<p class="subhook">${rich(s.subhook)}</p>`)}
    </div>
  </div>`;
}
