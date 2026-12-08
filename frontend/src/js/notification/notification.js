import { call } from '../api/api.js';
import { setTab, updateBadges } from '../app.js';
import { paintConvList } from '../chat/chat.js';
import { loadFriends, loadSuggest, onUserCardClick, paintFriends, renderMyFriendsTab, ucard } from '../friends/friends.js';
import { friendAct } from '../friends/request.js';
import { toast } from '../ui/toast.js';
import { ICON } from '../utils/constants.js';
import { iso, shortStamp } from '../utils/formatter.js';
import { $, avHtml, esc, nick } from '../utils/helpers.js';
import { S } from '../utils/storage.js';

/* data loaders */
export async function loadOverview(quiet) {
  const r = await call('overview');
  const before = JSON.stringify(S.convs);
  S.convs = r.convs;
  S.incomingCount = r.incoming;
  const prevUnseen = S.notif.unseen;
  S.notif.unseen = r.notif_unseen || 0;
  updateBadges();
  paintBell();
  if (S.notif.unseen > prevUnseen) onNewActivity().catch(() => {});
  if (!quiet && S.tab === 'chat' && before !== JSON.stringify(S.convs)) paintConvList();
}
// Ada aktivitas baru (misalnya permintaanmu diterima): muat ulang daftar teman, lonceng, dan beri tahu.
export async function onNewActivity() {
  await Promise.all([loadFriends(), loadNotif(6)]);
  await loadOverview(true).catch(() => {});
  const fresh = S.notif.items.find((n) => !n.seen);
  if (fresh) toast(`${fresh.actor ? nick(fresh.actor) : 'Seseorang'} ${fresh.text}`);
  if (S.tab === 'friends') {
    paintFriends();
    loadSuggest();
    if ($('#bellMenu') && !$('#bellMenu').hidden) $('#bellMenu').innerHTML = bellMenuHtml();
  } else if (S.tab === 'myfriends') renderMyFriendsTab();
  else if (S.tab === 'chat') paintConvList();
}

/* lonceng: permintaan teman dan log aktivitas */
export async function loadNotif(limit) {
  S.notif = await call('notif_list', { limit: limit || 6 });
  paintBell();
}

export function paintBell() {
  const n = $('#bellN');
  if (n) {
    n.hidden = !S.notif.unseen;
    n.textContent = S.notif.unseen > 99 ? '99+' : S.notif.unseen;
  }
}

export function activityHtml(n) {
  const who = n.actor ? nick(n.actor) : 'Seseorang';
  const av = n.actor ? avHtml(n.actor.avatar, 'sm') : '';
  return `<li class="act-item ${n.seen ? '' : 'new'}">${av}<div><p><b>${esc(who)}</b> ${esc(n.text)}</p>
      <time class="muted" datetime="${iso(n.created_at)}">${esc(shortStamp(n.created_at))}</time></div></li>`;
}

export function requestRows(list) {
  return list
    .map(
      (u) => `<li class="req-item" data-uid="${u.id}">${avHtml(u.avatar, 'sm')}
        <div class="rb"><b>${esc(nick(u))}</b><span class="muted">${esc(u.faculty)} · ${esc(u.angkatan)}</span></div>
        <button class="btn sm sage" data-fa="accept" data-id="${u.id}">Terima</button>
        <button class="btn sm paper" data-fa="decline" data-id="${u.id}">Tolak</button></li>`,
    )
    .join('');
}

export function bellMenuHtml() {
  const { requests, items } = S.notif;
  const reqs = requests.length
    ? `<h3 class="menu-h">Permintaan pertemanan</h3><ul>${requestRows(requests.slice(0, 3))}</ul>`
    : '';
  const acts = items.length
    ? `<h3 class="menu-h">Aktivitas terbaru</h3><ul>${items.slice(0, 4).map(activityHtml).join('')}</ul>`
    : '';
  const none = !reqs && !acts ? '<p class="muted menu-empty">Belum ada notifikasi.</p>' : '';
  return `${reqs}${acts}${none}<button type="button" class="menu-more" data-more>Selengkapnya</button>`;
}

export async function toggleBell() {
  const menu = $('#bellMenu');
  const btn = $('#bell');
  if (!menu.hidden) return closeBell();
  try {
    await loadNotif(6);
  } catch (e) {
    return toast(e.message, true);
  }
  menu.innerHTML = bellMenuHtml();
  menu.hidden = false;
  // Di layar sempit menu dibuat selebar layar dan ditaruh tepat di bawah tombol lonceng.
  menu.style.top = window.matchMedia('(max-width: 899px)').matches
    ? Math.round(btn.getBoundingClientRect().bottom + 8) + 'px'
    : '';
  btn.setAttribute('aria-expanded', 'true');
  call('notif_seen')
    .then(() => {
      S.notif.unseen = 0;
      paintBell();
    })
    .catch(() => {});
  setTimeout(() => document.addEventListener('click', outsideBell), 0);
  document.addEventListener('keydown', escBell);
}

export function closeBell() {
  const menu = $('#bellMenu');
  if (menu) menu.hidden = true;
  const btn = $('#bell');
  if (btn) btn.setAttribute('aria-expanded', 'false');
  document.removeEventListener('click', outsideBell);
  document.removeEventListener('keydown', escBell);
}
export function outsideBell(e) {
  if (!e.target.closest('.bell-wrap')) closeBell();
}
export function escBell(e) {
  if (e.key === 'Escape') closeBell();
}

export async function onBellClick(e) {
  e.stopPropagation();
  const btn = e.target.closest('[data-fa]');
  if (btn) {
    await friendAct(btn.dataset.fa, Number(btn.dataset.id));
    if ($('#bellMenu') && !$('#bellMenu').hidden) {
      await loadNotif(6);
      $('#bellMenu').innerHTML = bellMenuHtml();
    }
    return;
  }
  if (e.target.closest('[data-more]')) {
    closeBell();
    setTab('notif');
  }
}

export async function renderNotifTab() {
  $('#content').innerHTML = `<section class="page"><div class="page-in">
      <header class="page-head back-head">
        <button class="icon-btn" id="notifBack" aria-label="Kembali ke Teman" title="Kembali">${ICON.back}</button>
        <div><h1>Notifikasi</h1><p>Permintaan pertemanan dan aktivitas terakhirmu.</p></div></header>
      <section><h2 class="sec-title">Permintaan pertemanan</h2><ul class="grid" id="nReq"></ul></section>
      <section><h2 class="sec-title">Log aktivitas</h2><ul class="act-list" id="nAct"></ul></section>
    </div></section>`;
  $('#notifBack').addEventListener('click', () => setTab('friends'));
  $('#content').addEventListener('click', onUserCardClick);
  try {
    await loadNotif(100);
    $('#nReq').innerHTML = S.notif.requests.length
      ? S.notif.requests.map((u) => ucard(Object.assign({}, u, { friend_status: 'received' }))).join('')
      : '<li class="empty"><p>Tidak ada permintaan yang menunggu.</p></li>';
    $('#nAct').innerHTML = S.notif.items.length
      ? S.notif.items.map(activityHtml).join('')
      : '<li class="empty"><p>Belum ada aktivitas.</p></li>';
    await call('notif_seen');
    S.notif.unseen = 0;
  } catch (e) {
    toast(e.message, true);
  }
}
