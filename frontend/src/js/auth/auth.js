import { login, loginFormHtml } from './login.js';
import { register, registerFormHtml } from './register.js';
import { leaveWorld } from '../meetup/meetup.js';
import { stopPolling } from '../notification/notification.js';
import { setBusy } from '../ui/loading.js';
import { $, $$, avHtml, root } from '../utils/helpers.js';
import { S } from '../utils/storage.js';

export const AUTH_CREW = [
  { skin: 2, hairStyle: 2, hairColor: 1, outfit: 2, outfitColor: 0, face: 2, acc: 1 },
  { skin: 1, hairStyle: 4, hairColor: 5, outfit: 1, outfitColor: 2, face: 0, acc: 0 },
  { skin: 3, hairStyle: 3, hairColor: 0, outfit: 0, outfitColor: 3, face: 0, acc: 3 },
];

export function forceLogin() {
  stopPolling();
  leaveWorld();
  S.me = null;
  renderAuth('login');
}

export function renderAuth(tab) {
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
      <div class="hero-crew" aria-hidden="true">${AUTH_CREW.map((c) => avHtml(c, '', false)).join('')}</div>
    </section>
    <section class="auth-card-wrap"><div class="auth-card">
      <div class="tabs" role="tablist"><button role="tab" data-t="login">Masuk</button>
        <button role="tab" data-t="register">Daftar</button></div>
      <form id="authForm" novalidate></form>
    </div></section></main>`;

  const form = $('#authForm');
  function paint(t) {
    $$('.tabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.t === t));
    form.innerHTML = t === 'login' ? loginFormHtml() : registerFormHtml();
    form.dataset.mode = t;
  }
  paint(tab);
  $$('.tabs button').forEach((b) => b.addEventListener('click', () => paint(b.dataset.t)));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#authErr');
    const btn = $('button[type=submit]', form);
    const data = Object.fromEntries(new FormData(form).entries());
    err.textContent = '';
    setBusy(btn, true);
    try {
      if (form.dataset.mode === 'register') await register(data, form.elements);
      else await login(data, form.elements);
    } catch (ex) {
      err.textContent = ex.message;
      setBusy(btn, false);
    }
  });
}
