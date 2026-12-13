export const TZ = 'Asia/Jakarta';

export const FACULTIES = [
  { code: 'FEB', name: 'Ekonomi dan Bisnis', color: '#E8C78A' },
  { code: 'FH', name: 'Hukum', color: '#A9B5A4' },
  { code: 'FIKES', name: 'Ilmu Kesehatan', color: '#E9A8A0' },
  { code: 'FT', name: 'Teknik', color: '#9C9A93' },
  { code: 'FIK', name: 'Ilmu Komputer', color: '#8FD3B5' },
  { code: 'FK', name: 'Kedokteran', color: '#F0D58C' },
  { code: 'FISIP', name: 'Ilmu Sosial dan Ilmu Politik', color: '#B6CDA8' },
];
export const INTERESTS = [
  { code: 'ngoding', label: 'Ngoding' },
  { code: 'desain', label: 'Desain' },
  { code: 'musik', label: 'Musik' },
  { code: 'film', label: 'Film' },
  { code: 'gaming', label: 'Gaming' },
  { code: 'futsal', label: 'Futsal' },
  { code: 'basket', label: 'Basket' },
  { code: 'kuliner', label: 'Kuliner' },
  { code: 'kopi', label: 'Kopi' },
  { code: 'foto', label: 'Fotografi' },
  { code: 'baca', label: 'Baca buku' },
  { code: 'traveling', label: 'Jalan-jalan' },
];
export const INTEREST_MAX = 5;
export const interestLabel = (code) => (INTERESTS.find((i) => i.code === code) || { label: code }).label;
export const fac = (code) =>
  FACULTIES.find((f) => f.code === code) || {
    code,
    name: code,
    color: '#A9B5A4',
  };

// Semua ikon: garis 1.75, ujung membulat, warna ikut teks.
export const icon = (paths) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" ' +
  'stroke-linecap="round" stroke-linejoin="round">' +
  paths +
  '</svg>';

export const ICON = {
  chat: icon('<path d="M4 5h16v11H9l-5 4z"/>'),
  people: icon(
    '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.5" cy="9" r="2.6"/><path d="M17 14.2c2.7.1 4.5 2 4.5 4.8"/>',
  ),
  cal: icon(
    '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  ),
  user: icon(
    '<rect x="5" y="3.5" width="14" height="10" rx="4"/><path d="M4 21c0-3.8 3.6-6 8-6s8 2.2 8 6"/>',
  ),
  plus: icon('<path d="M12 5v14M5 12h14"/>'),
  send: icon('<path d="M4 12 20 4l-4 16-4.5-6.5z"/>'),
  pin: icon(
    '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/>',
  ),
  clock: icon('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>'),
  back: icon('<path d="M15 5l-7 7 7 7"/>'),
  info: icon('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/>'),
  group: icon(
    '<circle cx="9" cy="8.5" r="3"/><path d="M3 19c0-3 2.6-5 6-5s6 2 6 5"/><path d="M18 8v6M15 11h6"/>',
  ),
  key: icon('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>'),
  cube: '<svg viewBox="0 0 64 64" fill="none" stroke="#66635C" stroke-width="1.75" stroke-linejoin="round"><path d="M32 6 56 19v26L32 58 8 45V19z" fill="#E6E0D4"/><path d="M8 19l24 13 24-13M32 32v26" /><path d="M32 6 56 19 32 32 8 19z" fill="#B6DFCB"/></svg>',
  x: icon('<path d="M6 6l12 12M18 6 6 18"/>'),
  map: icon('<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/>'),
  bell: icon('<path d="M6 17v-6a6 6 0 0 1 12 0v6l1.5 2h-15z"/><path d="M10 21a2 2 0 0 0 4 0"/>'),
  eye: icon('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
  eyeOff: icon(
    '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>',
  ),
  edit: icon('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
};
