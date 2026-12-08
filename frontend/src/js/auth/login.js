import { API } from '../api/api.js';
import { startApp } from '../app.js';
import { validateLogin } from './validator.js';
import { S } from '../utils/storage.js';

export function loginFormHtml() {
  return `
    <label class="field"><span>ID atau email</span><input class="in" name="id" autocomplete="username" autocapitalize="none" required></label>
    <label class="field"><span>Password</span><input class="in" name="password" type="password" autocomplete="current-password" required></label>
    <p class="err" id="authErr" role="alert"></p>
    <button class="btn block coral" type="submit">Masuk</button>`;
}

export async function login(data, f) {
  validateLogin(data, f);
  const res = await API.call('login', data);
  S.me = res.user;
  await startApp(false);
}
