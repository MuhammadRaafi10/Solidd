import { call } from '../api/api.js';
import { setTab, updateBadges } from '../app.js';
import { openConv } from '../chat/conversation.js';
import { friendAct } from './request.js';
import { runSearch } from './search.js';
import { loadOverview, onBellClick, paintBell, toggleBell } from '../notification/notification.js';
import { badgeChip } from '../profile/badge.js';
import { viewUser } from '../profile/profile.js';
import { toast } from '../ui/toast.js';
import { FACULTIES, ICON, INTERESTS } from '../utils/constants.js';
import { $, avHtml, esc, facChip, interestChips, nick } from '../utils/helpers.js';
import { S } from '../utils/storage.js';

export async function loadFriends() {
  S.friends = await call('friends_list');
  S.incomingCount = S.friends.incoming.length;
  updateBadges();
}

/* friends */
export const isSearching = () => {
  const f = S.search;
  return !!(f.q.trim() || f.faculty || f.angkatan || f.interest || f.ukm.trim() || f.ksm.trim());
};

export function renderFriendsTab() {
  const f = S.search;
  const thisYear = new Date().getFullYear();
  const years = [];
  for (let i = thisYear; i >= thisYear - 8; i--) years.push(i);
  $('#content').innerHTML = `<section class="page"><div class="page-in">
      <header class="page-head"><div><h1>Teman</h1>
        <p>Cari pakai ID atau nama, lalu saring sesuai yang kamu cari.</p></div>
        <div class="head-tools"><button class="btn paper" type="button" id="seeFriends">${ICON.people} Lihat Teman <span class="chip" id="frCount">${S.friends.friends.length}</span></button>
          <div class="bell-wrap"><button class="icon-btn" id="bell" aria-label="Notifikasi" aria-haspopup="true" aria-expanded="false">${ICON.bell}<span class="badge" id="bellN" hidden></span></button>
            <div class="bell-menu" id="bellMenu" hidden></div></div></div></header>
      <form class="searchbar" role="search" id="sform">
        <input class="in" id="q" type="search" aria-label="Cari ID atau nama" placeholder="Cari ID atau nama, mis. rina" value="${esc(f.q)}" autocomplete="off">
        <div class="filters">
          <label class="field"><span>Fakultas</span><select class="in" id="qf"><option value="">Semua</option>${FACULTIES.map((x) => `<option value="${x.code}" ${f.faculty === x.code ? 'selected' : ''}>${esc(x.code)}</option>`).join('')}</select></label>
          <label class="field"><span>Angkatan</span><select class="in" id="qa"><option value="">Semua</option>${years.map((y) => `<option ${String(y) === String(f.angkatan) ? 'selected' : ''}>${y}</option>`).join('')}</select></label>
          <label class="field"><span>Minat</span><select class="in" id="qi"><option value="">Semua</option>${INTERESTS.map((x) => `<option value="${x.code}" ${f.interest === x.code ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select></label>
          <label class="field"><span>UKM</span><input class="in" id="qu" maxlength="60" placeholder="nama UKM" value="${esc(f.ukm)}"></label>
          <label class="field"><span>KSM</span><input class="in" id="qk" maxlength="60" placeholder="nama KSM" value="${esc(f.ksm)}"></label>
        </div>
        <button class="btn sm paper" type="button" id="qreset" hidden>Reset pencarian</button>
      </form>
      <section id="resSec" hidden><h2 class="sec-title" id="resTitle">Hasil pencarian</h2>
        <ul class="grid" id="resGrid"></ul></section>
      <section aria-labelledby="sugTitle"><h2 class="sec-title" id="sugTitle">Disarankan buatmu</h2>
        <p class="hint">Diurutkan dari minat yang sama, lalu fakultas yang beda dari kamu.</p>
        <ul class="grid" id="sugGrid"></ul></section>
    </div></section>`;
  $('#sform').addEventListener('submit', (e) => e.preventDefault());
  let t;
  const read = () => {
    f.q = $('#q').value;
    f.faculty = $('#qf').value;
    f.angkatan = $('#qa').value;
    f.interest = $('#qi').value;
    f.ukm = $('#qu').value;
    f.ksm = $('#qk').value;
    clearTimeout(t);
    t = setTimeout(runSearch, 250);
  };
  $('#sform').addEventListener('input', read);
  $('#qreset').addEventListener('click', () => {
    Object.assign(f, { q: '', faculty: '', angkatan: '', interest: '', ukm: '', ksm: '' });
    $('#sform').reset();
    runSearch();
  });
  $('#seeFriends').addEventListener('click', () => setTab('myfriends'));
  $('#bell').addEventListener('click', toggleBell);
  $('#bellMenu').addEventListener('click', onBellClick);
  $('#content').addEventListener('click', onUserCardClick);
  paintFriends();
  paintBell();
  runSearch();
  loadSuggest();
}

export async function loadSuggest() {
  try {
    const r = await call('suggest_users');
    const grid = $('#sugGrid');
    if (!grid) return;
    grid.innerHTML = r.users.length
      ? r.users.map((u) => ucard(Object.assign({}, u, { friend_status: 'none' }))).join('')
      : '<li class="empty"><h3>Belum ada saran</h3><p>Isi minat di profil atau ajak temanmu daftar.</p></li>';
  } catch (e) {
    toast(e.message, true);
  }
}

export function ucard(u, mode) {
  let act = '';
  const id = u.id;
  switch (u.friend_status) {
    case 'friends':
      act = `<button class="btn sm" data-fa="chat" data-id="${id}">Chat</button>`;
      break;
    case 'sent':
      act = `<button class="btn sm paper" data-fa="cancel" data-id="${id}">Batalkan</button>`;
      break;
    case 'received':
      act = `<button class="btn sm sage" data-fa="accept" data-id="${id}">Terima</button>
          <button class="btn sm paper" data-fa="decline" data-id="${id}">Tolak</button>`;
      break;
    case 'self':
      act = '';
      break;
    default:
      act = `<button class="btn sm coral" data-fa="add" data-id="${id}">Tambah</button>`;
  }
  return `<li><article class="ucard" data-uid="${id}">${avHtml(u.avatar)}<div class="ub"><strong>${esc(nick(u))}</strong><span class="un">@${esc(u.username)} · ${esc(u.angkatan)}</span>${facChip(u.faculty)}${u.badge_name ? badgeChip(u.badge_name) : ''}<span class="minat">${interestChips(u.interests, 3)}</span></div>
      <div class="ua">${act}</div></article></li>`;
}

export function paintFriends() {
  const f = S.friends;
  const count = $('#frCount');
  if (!count) return;
  count.textContent = f.friends.length;
}

export function renderMyFriendsTab() {
  $('#content').innerHTML = `<section class="page"><div class="page-in">
      <header class="page-head back-head">
        <button class="icon-btn" id="mfBack" aria-label="Kembali ke Teman" title="Kembali">${ICON.back}</button>
        <div><h1>Teman kamu</h1><p><span id="mfCount">0</span> orang di daftar temanmu.</p></div></header>
      <ul class="grid" id="frGrid"></ul></div></section>`;
  $('#mfBack').addEventListener('click', () => setTab('friends'));
  $('#content').addEventListener('click', onUserCardClick);
  const paint = () => {
    const f = S.friends.friends;
    $('#mfCount').textContent = f.length;
    $('#frGrid').innerHTML = f.length
      ? f.map((u) => ucard(Object.assign({}, u, { friend_status: 'friends' }))).join('')
      : '<li class="empty"><h3>Belum ada teman</h3><p>Cari lewat kolom pencarian di halaman Teman.</p></li>';
  };
  paint();
  loadFriends().then(() => $('#frGrid') && paint()).catch((e) => toast(e.message, true));
}

export async function onUserCardClick(e) {
  const btn = e.target.closest('[data-fa]');
  if (btn) {
    e.stopPropagation();
    return friendAct(btn.dataset.fa, Number(btn.dataset.id));
  }
  const card = e.target.closest('.ucard');
  if (card) viewUser(Number(card.dataset.uid));
}

export async function openDM(uid) {
  const c = await call('dm_open', { user_id: uid });
  await loadOverview(true);
  S.active = null;
  setTab('chat');
  openConv(c.id);
}
