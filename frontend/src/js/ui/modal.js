import { forceLogin } from '../auth/auth.js';
import { toast } from './toast.js';
import { ICON } from '../utils/constants.js';
import { $, esc, node } from '../utils/helpers.js';

export function modal(opts) {
  const dlg = node(`<dialog class="modal ${opts.wide ? 'wide' : ''}" aria-labelledby="modalTitle">
      <header><h2 id="modalTitle">${esc(opts.title)}</h2>
        <button class="icon-btn" data-x aria-label="Tutup">${ICON.x}</button></header>
      <div class="modal-b"></div>${opts.actions ? '<footer></footer>' : ''}</dialog>`);
  const body = $('.modal-b', dlg);
  if (typeof opts.body === 'string') body.innerHTML = opts.body;
  else if (opts.body) body.appendChild(opts.body);
  const m = {
    el: dlg,
    body,
    close() {
      dlg.close();
    },
  };
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) m.close();
  });
  $('[data-x]', dlg).addEventListener('click', () => m.close());
  if (opts.actions) {
    opts.actions.forEach((a) => {
      const b = node(`<button class="btn ${a.cls || ''}">${esc(a.label)}</button>`);
      b.addEventListener('click', async () => {
        b.disabled = true;
        try {
          const keep = await a.run(m, b);
          if (keep !== false) m.close();
        } catch (e) {
          if (e.code === 'AUTH') return forceLogin();
          toast(e.message, true);
        }
        b.disabled = false;
      });
      $('footer', dlg).appendChild(b);
    });
  }
  document.body.appendChild(dlg);
  dlg.showModal();
  return m;
}
