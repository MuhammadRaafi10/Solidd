import { API } from '../api/api.js';
import { startApp } from '../app.js';
import { validateRegister } from './validator.js';
import { FACULTIES } from '../utils/constants.js';
import { esc } from '../utils/helpers.js';
import { S } from '../utils/storage.js';

export function registerFormHtml() {
  const years = [];
  const y = new Date().getFullYear();
  for (let i = y; i >= y - 6; i--) years.push(i);
  return `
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
    <label class="field"><span>Password</span><input class="in" name="password" type="password" autocomplete="new-password" minlength="8" required><small>Minimal 8 karakter.</small></label>
    <p class="err" id="authErr" role="alert"></p>
    <button class="btn block coral" type="submit">Buat akun</button>`;
}

export async function register(data, f) {
  validateRegister(data, f);
  const res = await API.call('register', data);
  S.me = res.user;
  await startApp(true);
}
