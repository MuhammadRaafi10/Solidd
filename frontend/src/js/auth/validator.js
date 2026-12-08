import { need } from '../utils/helpers.js';

// Validasi sisi klien. Server tetap memvalidasi ulang.
export function validateLogin(data, f) {
  need(data.id.trim() !== '', 'Isi ID atau emailmu.', f.id);
  need(data.password !== '', 'Isi passwordmu.', f.password);
}

export function validateRegister(data, f) {
  need(data.name.trim().length >= 2, 'Nama lengkap minimal 2 huruf.', f.name);
  need(
    /^[a-z0-9_.]{3,20}$/.test(data.username.trim().toLowerCase()),
    'ID cuma boleh huruf kecil, angka, titik, underscore (3-20 karakter).',
    f.username,
  );
  need(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email.trim()), 'Format email belum benar.', f.email);
  need(data.password.length >= 8, 'Password minimal 8 karakter.', f.password);
}
