import { $, esc, node } from '../utils/helpers.js';

/* feedback */
export function toast(msg, bad) {
  let box = $('.toast-box');
  if (!box) {
    box = node('<div class="toast-box"></div>');
    document.body.appendChild(box);
  }
  const t = node(`<output class="toast ${bad ? 'bad' : ''}">${esc(msg)}</output>`);
  box.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}
