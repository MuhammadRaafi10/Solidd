import { loadOverview } from '../notification/notification.js';
import { openRoom } from '../meet/meetup.js';
import { viewUser } from '../profile/profile.js';
import { toast } from '../ui/toast.js';
import { ICON, fac } from '../utils/constants.js';
import { $, avHtml, esc } from '../utils/helpers.js';
import { S } from '../utils/storage.js';
import { openNewGroup, openJoinGroup, openGroupInfo } from './group.js';
import { openDirectMessage, paintConvList } from './conversation.js';
import { loadMsgs, onMsgClick, paintMsgs, sendMsg } from './message.js';

function refreshChatBadge() {
  const badge = $('#bChat');
  if (!badge) return;

  const unread = (Array.isArray(S.convs) ? S.convs : []).reduce(
    (total, conversation) => total + Number(conversation.unread || 0),
    0,
  );

  badge.hidden = unread === 0;
  badge.textContent = unread > 99 ? '99+' : String(unread);
}

function goToTab(tab) {
  const button = document.querySelector(`.nav-btn[data-tab="${tab}"]`);
  if (button) button.click();
}

function listHandlers() {
  return {
    openConv,
    openDM: (userId) => openDM(userId),
    goFriends: () => goToTab('friends'),
  };
}

export function renderChatTab() {
  const content = $('#content');
  if (!content) return;

  content.innerHTML = `<div class="split ${S.active ? 'has-chat' : ''}" id="split">
    <aside class="list" aria-label="Daftar percakapan">
      <header class="list-head">
        <h1>Chat</h1>
        <div class="list-tools">
          <button type="button" class="icon-btn" id="btnJoin" title="Gabung pakai kode" aria-label="Gabung grup pakai kode">${ICON.key}</button>
          <button type="button" class="icon-btn" id="btnGroup" title="Grup baru" aria-label="Buat grup baru">${ICON.group}</button>
        </div>
      </header>
      <form class="conv-search" role="search" id="convSearch">
        <input class="in" id="convQ" type="search" placeholder="Cari nama atau ID teman" aria-label="Cari nama atau ID teman"
          autocomplete="off" value="${esc(S.convQ || '')}">
      </form>
      <div class="list-body" id="convList"></div>
    </aside>
    <section class="chat" id="chatPane" aria-label="Percakapan"></section>
  </div>`;

  $('#btnGroup').addEventListener('click', () =>
    openNewGroup({ loadOverview, openConv }),
  );

  $('#btnJoin').addEventListener('click', () =>
    openJoinGroup({ loadOverview, openConv }),
  );

  $('#convSearch').addEventListener('submit', (event) => event.preventDefault());

  $('#convQ').addEventListener('input', (event) => {
    S.convQ = event.target.value;
    paintConvList(listHandlers());
  });

  paintConvList(listHandlers());

  const activeExists = (Array.isArray(S.convs) ? S.convs : []).some(
    (conversation) => Number(conversation.id) === Number(S.active),
  );

  if (S.active && activeExists) {
    renderChatPane();
  } else {
    S.active = null;
    paintNoChat();
  }

  const shell = $('#shell');
  if (shell) shell.classList.toggle('in-chat', Boolean(S.active));

  refreshChatBadge();
}

function paintNoChat() {
  const pane = $('#chatPane');
  if (!pane) return;

  pane.innerHTML = `<div class="no-chat">
    <div>
      <svg class="art" viewBox="0 0 190 120" aria-hidden="true">
        <rect x="10" y="30" width="70" height="70" rx="18" fill="#B6DFCB" stroke="#66635C" stroke-width="1.75" />
        <rect x="60" y="10" width="70" height="70" rx="18" fill="#F3CFC9" stroke="#66635C" stroke-width="1.75" />
        <rect x="110" y="40" width="70" height="70" rx="18" fill="#E6E0D4" stroke="#66635C" stroke-width="1.75" />
      </svg>
      <h2>Pilih obrolan</h2>
      <p class="muted">Atau cari teman baru dari fakultas lain.</p>
      <button type="button" class="btn coral" id="goFriends">Cari teman</button>
    </div>
  </div>`;

  $('#goFriends').addEventListener('click', () => goToTab('friends'));
}

function renderChatPane() {
  const conversation = (Array.isArray(S.convs) ? S.convs : []).find(
    (item) => Number(item.id) === Number(S.active),
  );

  const pane = $('#chatPane');

  if (!pane || !conversation) {
    paintNoChat();
    return;
  }

  const isGroup = conversation.type === 'group';

  const avatar = isGroup
    ? `<div class="av group sm">${esc((conversation.name || '?').slice(0, 2).toUpperCase())}</div>`
    : avHtml(conversation.avatar, 'sm');

  const subtitle = isGroup
    ? `${Number(conversation.members_count || 1)} anggota`
    : conversation.other
      ? `${esc(fac(conversation.other.faculty).name)} · ${Number(conversation.other.angkatan || 0)}`
      : '';

  pane.innerHTML = `<header class="chat-head">
      <button type="button" class="icon-btn back-btn" id="chBack" aria-label="Kembali ke daftar chat">${ICON.back}</button>
      ${avatar}
      <button type="button" class="t t-btn" id="chName" title="Lihat informasi" aria-label="Lihat informasi ${esc(conversation.name || 'obrolan')}">
        <h2>${esc(conversation.name || 'Obrolan')}</h2>
        <p>${subtitle}<span aria-hidden="true"> ›</span></p>
      </button>
      <button type="button" class="icon-btn" id="chRoom" title="Buka ruang 3D" aria-label="Buka ruang 3D">${ICON.map}</button>
    </header>
    <ol class="msgs" id="msgs" aria-label="Pesan" aria-live="polite"></ol>
    <form class="composer" id="composer">
      <textarea id="msgIn" rows="1" maxlength="1000" placeholder="Tulis pesan" aria-label="Tulis pesan"></textarea>
      <button type="submit" class="btn coral" aria-label="Kirim pesan">${ICON.send}</button>
    </form>`;

  $('#chBack').addEventListener('click', closeConv);

  $('#chRoom').addEventListener('click', () => {
    try {
      openRoom(conversation.id);
    } catch (error) {
      toast(error.message, true);
    }
  });

  $('#chName').addEventListener('click', () => {
    if (isGroup) {
      openGroupInfo(conversation.id, {
        loadOverview,
        closeConv,
        refreshChatPane: renderChatPane,
      });
    } else if (conversation.other) {
      viewUser(conversation.other.id);
    }
  });

  const textarea = $('#msgIn');

  textarea.addEventListener('input', () => {
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  });

  textarea.addEventListener('keydown', (event) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      window.matchMedia('(pointer:fine)').matches
    ) {
      event.preventDefault();
      $('#composer').requestSubmit();
    }
  });

  $('#composer').addEventListener('submit', (event) =>
    sendMsg(event, () => loadOverview()),
  );

  $('#msgs').addEventListener('click', onMsgClick);

  paintMsgs(true);
}

export async function openConv(conversationId) {
  const id = Number(conversationId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    toast('Percakapan yang dipilih tidak valid.', true);
    return;
  }

  S.active = id;

  const conversation = (Array.isArray(S.convs) ? S.convs : []).find(
    (item) => Number(item.id) === id,
  );

  if (conversation) conversation.unread = 0;

  refreshChatBadge();

  if (S.tab !== 'chat') {
    const chatButton = document.querySelector('.nav-btn[data-tab="chat"]');

    if (chatButton) {
      chatButton.click();
    } else {
      S.tab = 'chat';
      renderChatTab();
    }
  } else {
    const split = $('#split');
    const shell = $('#shell');

    if (split) split.classList.add('has-chat');
    if (shell) shell.classList.add('in-chat');

    paintConvList(listHandlers());
    renderChatPane();
  }

  try {
    await loadMsgs(id);

    if (Number(S.active) === id) paintMsgs(true);

    refreshChatBadge();
  } catch (error) {
    toast(error.message, true);
  }
}

export function closeConv() {
  S.active = null;

  const split = $('#split');
  const shell = $('#shell');

  if (split) split.classList.remove('has-chat');
  if (shell) shell.classList.remove('in-chat');

  paintConvList(listHandlers());
  paintNoChat();
  refreshChatBadge();
}

export async function openDM(userId) {
  try {
    return await openDirectMessage(userId, { loadOverview, openConv });
  } catch (error) {
    toast(error.message, true);
    return null;
  }
}