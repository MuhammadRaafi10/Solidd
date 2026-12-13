import { API } from '../api/api.js';
import { startApp, stopPolling } from '../app.js';
import { need } from './validator.js';
import { leaveWorld } from '../meet/meetup.js';
import { FACULTIES, ICON } from '../utils/constants.js';
import { $, $$, avHtml, esc, root } from '../utils/helpers.js';
import { S } from '../utils/storage.js';

/* kolom password + tombol mata untuk lihat/sembunyikan isinya */
function pwInput(attrs) {
  return `<div class="pw-wrap"><input class="in" name="password" type="password" ${attrs}>
    <button type="button" class="pw-eye" aria-label="Tampilkan password" aria-pressed="false">${ICON.eye}</button></div>`;
}
function bindPwToggle(form) {
  $$('.pw-eye', form).forEach((b) => {
    const inp = b.previousElementSibling;
    b.addEventListener('click', () => {
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      b.innerHTML = show ? ICON.eyeOff : ICON.eye;
      b.setAttribute('aria-pressed', show);
      b.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password');
      inp.focus();
    });
  });
}

/* auth */
export function forceLogin() {
  stopPolling();
  leaveWorld();
  S.me = null;
  renderAuth('login');
}

export function renderAuth(tab) {
  const crew = [
    {
      skin: 2,
      hairStyle: 2,
      hairColor: 1,
      outfit: 2,
      outfitColor: 0,
      face: 2,
      acc: 1,
    },
    {
      skin: 1,
      hairStyle: 4,
      hairColor: 5,
      outfit: 1,
      outfitColor: 2,
      face: 0,
      acc: 0,
    },
    {
      skin: 3,
      hairStyle: 3,
      hairColor: 0,
      outfit: 0,
      outfitColor: 3,
      face: 0,
      acc: 3,
    },
  ];
  const years = [];
  const y = new Date().getFullYear();
  for (let i = y; i >= y - 6; i--) years.push(i);
  root.innerHTML = `<main class="auth">
      <section class="auth-hero">
        <header>
          <p class="wordmark">SOLID<span>+</span></p>
          <p class="kicker">Social Online Link for Inter-Department</p>
        </header>
        <div>
          <h1>Kenalan sama anak fakultas sebelah, mulai dari sini.</h1>
          <p>Cari temen pakai ID, ngobrol, bikin grup, lalu atur ketemuan di Blok M atau One Bell Park.</p>
        </div>
        <div class="hero-crew" aria-hidden="true">${crew.map((c) => avHtml(c, '', false)).join('')}</div>
      </section>
      <section class="auth-card-wrap"><div class="auth-card">
        <div class="tabs" role="tablist"><button role="tab" data-t="login">Masuk</button>
          <button role="tab" data-t="register">Daftar</button></div>
        <form id="authForm" novalidate></form>
      </div></section></main>`;

  const form = $('#authForm');
  function paint(t) {
    $$('.tabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.t === t));
    if (t === 'login') {
      form.innerHTML = `
          <label class="field"><span>ID atau email</span><input class="in" name="id" autocomplete="username" autocapitalize="none" required></label>
          <label class="field"><span>Password</span>${pwInput('autocomplete="current-password" required')}</label>
          <p class="err" id="authErr" role="alert"></p>
          <button class="btn block coral" type="submit">Masuk</button>`;
    } else {
      form.innerHTML = `
          <label class="field"><span>Nama lengkap</span><input class="in" name="name" autocomplete="name" maxlength="60" required></label>
          <label class="field"><span>ID kamu</span><input class="in" name="username" autocapitalize="none" maxlength="20" placeholder="mis. rina.fik" required><small>Huruf kecil, angka, titik, underscore. Ini yang dicari temen-temenmu.</small></label>
          <label class="field"><span>Email</span><input class="in" name="email" type="email" autocomplete="email" required></label>
          <div class="row">
            <label class="field"><span>Fakultas</span><select class="in" name="faculty" required>${FACULTIES.map((f) => `<option value="${f.code}">${esc(f.code)}</option>`).join('')}</select></label>
            <label class="field"><span>Angkatan</span><select class="in" name="angkatan">${years.map((v) => `<option>${v}</option>`).join('')}</select></label>
          </div>
          <fieldset class="org-set"><legend>Organisasi (boleh dikosongkan, lebih dari satu pisahkan dengan koma)</legend>
            <label class="field"><span>UKM</span><input class="in" name="ukm" maxlength="300" placeholder="mis. Paduan Suara, Futsal"></label>
            <label class="field"><span>KSM</span><input class="in" name="ksm" maxlength="300" placeholder="mis. KSM Programming, KSM Robotik"></label>
            <label class="field"><span>Ormawa</span><input class="in" name="ormawa" maxlength="300" placeholder="mis. BEM FIK, HIMA"></label>
            <small>Bisa diisi atau diubah nanti di profil.</small></fieldset>
          <label class="field"><span>Password</span>${pwInput('autocomplete="new-password" minlength="8" required')}<small>Minimal 8 karakter.</small></label>
          <p class="err" id="authErr" role="alert"></p>
          <button class="btn block coral" type="submit">Buat akun</button>`;
    }
    form.dataset.mode = t;
    bindPwToggle(form);
  }
  paint(tab);
  $$('.tabs button').forEach((b) => b.addEventListener('click', () => paint(b.dataset.t)));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#authErr');
    const btn = $('button[type=submit]', form);
    const mode = form.dataset.mode;
    const data = Object.fromEntries(new FormData(form).entries());
    err.textContent = '';
    btn.disabled = true;
    try {
      const f = form.elements;
      if (mode === 'register') {
        need(data.name.trim().length >= 2, 'Nama lengkap minimal 2 huruf.', f.name);
        need(
          /^[a-z0-9_.]{3,20}$/.test(data.username.trim().toLowerCase()),
          'ID cuma boleh huruf kecil, angka, titik, underscore (3-20 karakter).',
          f.username,
        );
        need(
          /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email.trim()),
          'Format email belum benar.',
          f.email,
        );
        need(data.password.length >= 8, 'Password minimal 8 karakter.', f.password);
      } else {
        need(data.id.trim() !== '', 'Isi ID atau emailmu.', f.id);
        need(data.password !== '', 'Isi passwordmu.', f.password);
      }
      const res = await API.call(mode, data);
      S.me = res.user;
      await startApp(mode === 'register');
    } catch (ex) {
      err.textContent = ex.message;
      btn.disabled = false;
    }
  });
}
