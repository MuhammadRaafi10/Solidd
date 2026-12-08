import { setTab } from '../app.js';
import { convPreview, openConv, renderChatPane } from './conversation.js';
import { openJoinGroup, openNewGroup } from './group.js';
import { loadFriends, openDM } from '../friends/friends.js';
import { toast } from '../ui/toast.js';
import { ICON } from '../utils/constants.js';
import { shortStamp } from '../utils/formatter.js';
import { $, $$, avHtml, esc, nick } from '../utils/helpers.js';
import { S } from '../utils/storage.js';

/* chat tab */
export function renderChatTab() {
  $('#content').innerHTML = `<div class="split ${S.active ? 'has-chat' : ''}" id="split">
      <aside class="list">
        <header class="list-head"><h1>Chat</h1><div class="list-tools">
          <button class="icon-btn" id="btnJoin" title="Gabung pakai kode" aria-label="Gabung pakai kode">${ICON.key}</button>
          <button class="icon-btn" id="btnGroup" title="Grup baru" aria-label="Grup baru">${ICON.group}</button></div></header>
        <form class="conv-search" role="search"><input class="in" id="convQ" type="search" placeholder="Cari nama di chat" aria-label="Cari nama di chat" autocomplete="off" value="${esc(S.convQ)}"></form>
        <div class="list-body" id="convList"></div>
      </aside>
      <section class="chat" id="chatPane"></section></div>`;
  $('#btnGroup').addEventListener('click', openNewGroup);
  $('#btnJoin').addEventListener('click', openJoinGroup);
  $('.conv-search').addEventListener('submit', (e) => e.preventDefault());
  $('#convQ').addEventListener('input', (e) => {
    S.convQ = e.target.value;
    paintConvList();
  });
  paintConvList();
  loadFriends()
    .then(() => S.convQ && paintConvList())
    .catch(() => {});
  if (S.active) renderChatPane();
  else paintNoChat();
  $('#shell').classList.toggle('in-chat', !!S.active);
}

export function paintNoChat() {
  const p = $('#chatPane');
  if (!p) return;
  p.innerHTML = `<div class="no-chat"><div>
      <svg class="art" viewBox="0 0 190 120" aria-hidden="true"><rect x="10" y="30" width="70" height="70" rx="18" fill="#B6DFCB" stroke="#66635C" stroke-width="1.75"/><rect x="60" y="10" width="70" height="70" rx="18" fill="#F3CFC9" stroke="#66635C" stroke-width="1.75"/><rect x="110" y="40" width="70" height="70" rx="18" fill="#E6E0D4" stroke="#66635C" stroke-width="1.75"/></svg>
      <h2>Pilih obrolan</h2><p class="muted">Atau cari teman baru dari fakultas lain.</p>
      <button class="btn coral" id="goFriends">Cari teman</button></div></div>`;
  $('#goFriends').addEventListener('click', () => setTab('friends'));
}

export function paintConvList() {
  const box = $('#convList');
  if (!box) return;
  if (!S.convs.length && !S.friends.friends.length) {
    box.innerHTML = `<div class="empty"><h2>Belum ada obrolan</h2>
        <p>Tambah teman dulu, atau bikin grup dan ajak yang lain.</p>
        <button class="btn coral" id="emptyFind">Cari teman</button></div>`;
    $('#emptyFind').addEventListener('click', () => setTab('friends'));
    return;
  }
  const q = S.convQ.trim().toLowerCase();
  const shown = q ? S.convs.filter((c) => c.name.toLowerCase().includes(q)) : S.convs;
  // teman yang cocok dengan pencarian tapi belum pernah diajak chat
  const chatted = new Set(S.convs.filter((c) => c.type === 'dm' && c.other).map((c) => c.other.id));
  const friendHits = S.friends.friends.filter(
    (u) =>
      !chatted.has(u.id) &&
      (!q || [u.name, u.nickname, u.username].some((v) => String(v || '').toLowerCase().includes(q))),
  );
  if (!shown.length && !friendHits.length) {
    box.innerHTML = `<div class="empty"><p>Tidak ada teman atau chat dengan nama "${esc(S.convQ.trim())}".</p></div>`;
    return;
  }
  const friendRows = friendHits.length
    ? '<h2 class="list-sub">Teman, belum ada chat</h2><ul>' +
      friendHits
        .map(
          (u) => `<li><button class="conv" data-friend="${u.id}">${avHtml(u.avatar)}
        <div class="meta"><div class="top"><span class="nm">${esc(nick(u))}</span></div>
        <div class="pv"><span>${esc(u.faculty)} · @${esc(u.username)}</span></div></div></button></li>`,
        )
        .join('') +
      '</ul>'
    : '';
  box.innerHTML =
    (shown.length ? '<ul>' : '<ul hidden>') +
    shown
      .map((c) => {
        const av =
          c.type === 'group'
            ? `<div class="av group">${esc((c.name || '?').trim().slice(0, 2).toUpperCase())}</div>`
            : avHtml(c.avatar);
        return `<li><button class="conv ${c.id === S.active ? 'on' : ''}" data-id="${c.id}">${av}
        <div class="meta"><div class="top"><span class="nm">${esc(c.name)}</span><span class="tm">${esc(shortStamp(c.last ? c.last.created_at : c.created_at))}</span></div>
        <div class="pv"><span>${esc(convPreview(c))}</span>${c.unread ? `<span class="badge">${c.unread}</span>` : ''}</div></div></button></li>`;
      })
      .join('') +
    '</ul>' +
    friendRows;
  $$('.conv[data-id]', box).forEach((b) =>
    b.addEventListener('click', () => openConv(Number(b.dataset.id))),
  );
  $$('.conv[data-friend]', box).forEach((b) =>
    b.addEventListener('click', () => openDM(Number(b.dataset.friend)).catch((e) => toast(e.message, true))),
  );
}
