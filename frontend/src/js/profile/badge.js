import { esc } from '../utils/helpers.js';

export const BADGE_STEPS = [
  { need: 1, name: 'Kenalan Baru', color: '#7C9473' },
  { need: 3, name: 'Penjelajah', color: '#D49837' },
  { need: 6, name: 'Satu UPN', color: '#D96868' },
];
export const BADGE_GLYPH = [
  '<circle cx="27" cy="27" r="5" fill="#F7F7F3"/><circle cx="37" cy="27" r="5" fill="#F7F7F3"/><path d="M22 33q10 11 20 0" fill="none" stroke="#F7F7F3" stroke-width="3" stroke-linecap="round"/>',
  '<path d="M32 15l6 13-6 13-6-13z" fill="#F7F7F3"/><circle cx="32" cy="28" r="3" fill="#3C3D37"/>',
  '<path d="M32 14l4.2 8.6 9.4 1.4-6.8 6.6 1.6 9.4-8.4-4.4-8.4 4.4 1.6-9.4-6.8-6.6 9.4-1.4z" fill="#F7F7F3"/>',
];

// Medali kecil bergambar. tier 0 sampai 2, on = sudah dicapai (kalau belum, abu-abu).
export function medalSvg(tier, on, size = 64) {
  const st = BADGE_STEPS[tier];
  const fill = on ? st.color : '#DCDCD3';
  return `<svg class="medal ${on ? 'on' : ''}" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${esc(st.name)}${on ? '' : ' (belum didapat)'}">
      <path d="M22 40l-6 18 10-5 6 7 4-20z M42 40l6 18-10-5-6 7-4-20z" fill="${on ? '#455C36' : '#C9C9BF'}" stroke="#3C3D37" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="32" cy="28" r="22" fill="${fill}" stroke="#3C3D37" stroke-width="3"/>
      <circle cx="32" cy="28" r="17" fill="none" stroke="#F7F7F3" stroke-opacity="${on ? 0.55 : 0.8}" stroke-width="2" stroke-dasharray="3 3"/>
      ${on ? BADGE_GLYPH[tier] : '<path d="M25 30h14v10H25z M28 30v-4a4 4 0 018 0v4" fill="none" stroke="#9A9A90" stroke-width="3" stroke-linejoin="round"/>'}
    </svg>`;
}

export function badgeChip(name) {
  const t = BADGE_STEPS.findIndex((x) => x.name === name);
  return t < 0 ? '' : `<span class="chip badge-chip">${medalSvg(t, true, 16)}${esc(name)}</span>`;
}

// Kartu badge di profil. own = true untuk profil sendiri, false saat melihat profil orang lain.
export function badgeHtml(b, own = true) {
  if (!b) return '';
  const who = own ? 'daftar temanmu' : 'daftar temannya';
  const tier = BADGE_STEPS.reduce((acc, st, k) => (b.faculties >= st.need ? k : acc), -1);
  const hero = tier >= 0 ? medalSvg(tier, true, 84) : medalSvg(0, false, 84);
  const pct = b.next ? Math.min(100, Math.round((b.faculties / b.next.need) * 100)) : 100;
  const progress = own
    ? b.next
      ? `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${b.next.need}" aria-valuenow="${b.faculties}"><i style="width:${pct}%"></i></div>
           <small>${b.faculties} dari ${b.next.need} fakultas menuju badge ${esc(b.next.name)}. Cari teman dari ${b.next.need - b.faculties} fakultas lain lagi.</small>`
      : '<small>Badge tertinggi: kamu punya teman dari semua fakultas.</small>'
    : '';
  const ladder = BADGE_STEPS.map(
    (st, k) => `<li class="${k <= tier ? 'on' : ''}">${medalSvg(k, k <= tier, 40)}<b>${esc(st.name)}</b><small>${st.need} fakultas</small></li>`,
  ).join('');
  return `<section id="badgeBox" class="bcard ${tier >= 0 ? 'has' : ''}" aria-label="Badge">
      <div class="bcard-top">${hero}<div><span class="bcard-k">Badge</span>
        <h3>${esc(b.name || 'Belum ada badge')}</h3>
        <p>${b.faculties} fakultas lain di ${who}</p></div></div>
      ${progress}<ol class="bladder" aria-label="Tingkat badge">${ladder}</ol></section>`;
}
