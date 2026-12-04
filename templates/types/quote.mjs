// quote — cita o testimonio + autor + cargo. Avatar con iniciales (sin fotos).
import { esc, rich, when, initials } from '../helpers.mjs';

export const required = ['text'];

export default function quote(s) {
  return `
  <div class="layout quote">
    <div class="quote-mark display" aria-hidden="true" data-bleed><span class="metal">“</span></div>
    <blockquote class="quote-text display">${rich(s.text)}</blockquote>
    ${when(
      s.author,
      `<div class="quote-author">
        <span class="avatar">${esc(initials(s.author))}</span>
        <span class="who"><b>${esc(s.author)}</b>${when(s.role, `<small>${esc(s.role)}</small>`)}</span>
      </div>`,
    )}
  </div>`;
}
