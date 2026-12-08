import { Avatar } from '../profile/avatar.js';
import { INTEREST_MAX, fac, interestLabel } from './constants.js';
import { S } from './storage.js';

export const root = document.getElementById('app');

export const $ = (sel, el) => (el || document).querySelector(sel);

export const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));

export const esc = (s) =>
  String(s == null ? '' : s).replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c],
  );

export const node = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};

export function avHtml(cfg, cls, body) {
  return `<div class="av ${cls || ''}">${Avatar.svg(cfg, { head: !body })}</div>`;
}

// Minat yang sama dengan akunku diberi tanda supaya kelihatan.
export function interestChips(list, max) {
  const mine = (S.me && S.me.interests) || [];
  return (list || [])
    .slice(0, max || INTEREST_MAX)
    .map(
      (c) =>
        `<span class="chip ${mine.includes(c) ? 'match' : ''}">${esc(interestLabel(c))}</span>`,
    )
    .join('');
}

export function facChip(code) {
  const f = fac(code);
  return `<span class="chip" title="${esc(f.name)}"><span class="dot" style="background:${f.color}"></span>${esc(f.code)}</span>`;
}

export const nick = (u) => (u && (u.nickname || u.name)) || 'Pengguna';

// validasi sisi klien: lempar error + tandai field. Server tetap memvalidasi ulang.
export function need(ok, msg, el) {
  if (ok) return;
  if (el) {
    el.setAttribute('aria-invalid', 'true');
    el.addEventListener('input', () => el.removeAttribute('aria-invalid'), {
      once: true,
    });
    el.focus();
  }
  throw new Error(msg);
}
