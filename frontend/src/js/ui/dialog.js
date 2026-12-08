import { modal } from './modal.js';
import { esc } from '../utils/helpers.js';

export function confirmBox(text, okLabel) {
  return new Promise((res) => {
    const m = modal({
      title: 'Yakin?',
      body: `<p>${esc(text)}</p>`,
      actions: [
        { label: 'Batal', cls: 'paper', run: () => res(false) },
        {
          label: okLabel || 'Lanjut',
          cls: /^Hapus/.test(okLabel || '') ? 'danger' : 'coral',
          run: () => res(true),
        },
      ],
    });
    m.el.addEventListener('close', () => res(false));
  });
}
