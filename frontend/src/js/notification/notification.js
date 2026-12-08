import { call } from '../api/api.js';
import { friendAct } from '../friends/request.js';
import { renderUserCard } from '../friends/search.js';
import { toast } from '../ui/toast.js';
import {
  $,
  avHtml,
  esc,
  nick,
} from '../utils/helpers.js';
import { shortStamp } from '../utils/formatter.js';
import { S } from '../utils/storage.js';

let pollingOverview = false;
let pollingChat = false;

function updateBadges() {
  const unread = (S.convs || []).reduce(
    (total, conversation) =>
      total + Number(conversation.unread || 0),
    0
  );

  const chatBadge = $('#bChat');
  const friendBadge = $('#bFr');

  if (chatBadge) {
    chatBadge.hidden = unread === 0;

    chatBadge.textContent =
      unread > 99
        ? '99+'
        : String(unread);
  }

  if (friendBadge) {
    friendBadge.hidden = !S.incomingCount;

    friendBadge.textContent =
      S.incomingCount > 99
        ? '99+'
        : String(S.incomingCount || '');
  }

  paintBell();
}

export async function loadOverview(quiet = false) {
  const previousUnseen = Number(
    S.notif && S.notif.unseen
      ? S.notif.unseen
      : 0
  );

  const previousIncoming = Number(
    S.incomingCount || 0
  );

  try {
    const result = await call('overview');

    S.convs = Array.isArray(result.convs)
      ? result.convs
      : [];

    S.incomingCount = Number(result.incoming || 0);

    S.notif.unseen = Number(
      result.notif_unseen || 0
    );

    updateBadges();

    // Jika ada perubahan jumlah permintaan masuk,
    // muat ulang daftar teman agar state tetap konsisten.
    if (S.incomingCount !== previousIncoming) {
      await refreshFriendList();
    }

    // Aktivitas baru akan ditampilkan sebagai toast.
    if (S.notif.unseen > previousUnseen) {
      await handleNewActivity();
    }

    document.dispatchEvent(
      new CustomEvent('solid:overview-updated')
    );

    return result;

  } catch (error) {
    if (!quiet) {
      toast(error.message, true);
    }

    throw error;
  }
}

async function refreshFriendList() {
  try {
    const result = await call('friends_list');

    S.friends = {
      friends: Array.isArray(result.friends)
        ? result.friends
        : [],

      incoming: Array.isArray(result.incoming)
        ? result.incoming
        : [],

      outgoing: Array.isArray(result.outgoing)
        ? result.outgoing
        : [],
    };

    S.incomingCount = S.friends.incoming.length;

    updateBadges();

  } catch (error) {
    // Tidak perlu menghentikan polling hanya karena
    // refresh daftar teman gagal.
  }
}

async function handleNewActivity() {
  try {
    await loadNotif(6);

    const fresh = (S.notif.items || []).find(
      (item) => !item.seen
    );

    if (fresh) {
      const actor = fresh.actor
        ? nick(fresh.actor)
        : 'Seseorang';

      toast(`${actor} ${fresh.text}`);
    }

  } catch (error) {
    // Notifikasi akan dicoba dimuat kembali saat polling berikutnya.
  }
}

export async function loadNotif(limit = 6) {
  const safeLimit = Math.max(
    1,
    Math.min(100, Number(limit) || 6)
  );

  const result = await call('notif_list', {
    limit: safeLimit,
  });

  S.notif = {
    items: Array.isArray(result.items)
      ? result.items
      : [],

    requests: Array.isArray(result.requests)
      ? result.requests
      : [],

    unseen: Number(result.unseen || 0),
  };

  paintBell();

  return S.notif;
}

function paintBell() {
  const badge = $('#bellN');

  if (!badge) return;

  const unseen = Number(
    S.notif && S.notif.unseen
      ? S.notif.unseen
      : 0
  );

  badge.hidden = unseen === 0;

  badge.textContent =
    unseen > 99
      ? '99+'
      : String(unseen);
}

function activityHtml(item) {
  const actor = item.actor
    ? nick(item.actor)
    : 'Seseorang';

  const avatar = item.actor
    ? avHtml(item.actor.avatar, 'sm')
    : '';

  return `
    <li class="act-item ${item.seen ? '' : 'new'}">

      ${avatar}

      <div>
        <p>
          <b>${esc(actor)}</b>
          ${esc(item.text || '')}
        </p>

        <time
          class="muted"
          datetime="${esc(String(item.created_at || ''))}"
        >
          ${esc(shortStamp(item.created_at))}
        </time>
      </div>

    </li>`;
}

function requestRows(users) {
  return users.map((user) => `
    <li class="req-item" data-uid="${Number(user.id)}">

      ${avHtml(user.avatar, 'sm')}

      <div class="rb">
        <b>${esc(nick(user))}</b>

        <span>
          ${esc(user.faculty || '')}
          · ${esc(user.angkatan || '')}
        </span>
      </div>

      <button
        type="button"
        class="btn sm sage"
        data-fa="accept"
        data-id="${Number(user.id)}"
      >
        Terima
      </button>

      <button
        type="button"
        class="btn sm paper"
        data-fa="decline"
        data-id="${Number(user.id)}"
      >
        Tolak
      </button>

    </li>
  `).join('');
}

export function bellMenuHtml() {
  const requests = Array.isArray(S.notif.requests)
    ? S.notif.requests
    : [];

  const items = Array.isArray(S.notif.items)
    ? S.notif.items
    : [];

  const requestSection = requests.length
    ? `
      <h3 class="menu-h">
        Permintaan pertemanan
      </h3>

      <ul>
        ${requestRows(requests.slice(0, 3))}
      </ul>`
    : '';

  const activitySection = items.length
    ? `
      <h3 class="menu-h">
        Aktivitas terbaru
      </h3>

      <ul>
        ${items.slice(0, 4).map(activityHtml).join('')}
      </ul>`
    : '';

  const empty =
    !requestSection && !activitySection
      ? `
        <p class="muted menu-empty">
          Belum ada notifikasi.
        </p>`
      : '';

  return `
    ${requestSection}
    ${activitySection}
    ${empty}

    <button
      type="button"
      class="menu-more"
      data-more
    >
      Selengkapnya
    </button>
  `;
}

export async function toggleBell() {
  const menu = $('#bellMenu');
  const button = $('#bell');

  if (!menu || !button) return;

  if (!menu.hidden) {
    closeBell();
    return;
  }

  try {
    await loadNotif(6);

  } catch (error) {
    toast(error.message, true);
    return;
  }

  menu.innerHTML = bellMenuHtml();
  menu.hidden = false;

  // Penyesuaian posisi dropdown di layar HP.
  menu.style.top = window.matchMedia('(max-width: 899px)').matches
    ? `${Math.round(button.getBoundingClientRect().bottom + 8)}px`
    : '';

  button.setAttribute('aria-expanded', 'true');

  try {
    await call('notif_seen');

    S.notif.unseen = 0;

    S.notif.items = (S.notif.items || []).map(
      (item) =>
        Object.assign({}, item, {
          seen: true,
        })
    );

    paintBell();

    menu.innerHTML = bellMenuHtml();

  } catch (error) {
    // Dropdown tetap bisa dibuka walaupun gagal menandai seen.
  }

  setTimeout(() => {
    document.addEventListener(
      'click',
      outsideBell
    );
  }, 0);

  document.addEventListener(
    'keydown',
    escBell
  );
}

function closeBell() {
  const menu = $('#bellMenu');
  const button = $('#bell');

  if (menu) {
    menu.hidden = true;
  }

  if (button) {
    button.setAttribute('aria-expanded', 'false');
  }

  document.removeEventListener(
    'click',
    outsideBell
  );

  document.removeEventListener(
    'keydown',
    escBell
  );
}

function outsideBell(event) {
  if (!event.target.closest('.bell-wrap')) {
    closeBell();
  }
}

function escBell(event) {
  if (event.key === 'Escape') {
    closeBell();
  }
}

export async function onBellClick(event) {
  event.stopPropagation();

  const target =
    event.target instanceof Element
      ? event.target
      : null;

  if (!target) return;

  const actionButton = target.closest('[data-fa]');

  if (actionButton) {
    const action = actionButton.dataset.fa;
    const id = Number(actionButton.dataset.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return;
    }

    await friendAct(action, id);

    await loadNotif(6).catch(() => {});

    const menu = $('#bellMenu');

    if (menu && !menu.hidden) {
      menu.innerHTML = bellMenuHtml();
    }

    return;
  }

  const moreButton = target.closest('[data-more]');

  if (moreButton) {
    closeBell();

    S.tab = 'notif';

    // Tetap memakai menu Teman sebagai menu aktif.
    const friendsButton = $('.nav-btn[data-tab="friends"]');

    if (friendsButton) {
      friendsButton.setAttribute(
        'aria-current',
        'page'
      );
    }

    await renderNotifTab();
  }
}

export async function renderNotifTab() {
  $('#content').innerHTML = `
    <section class="page">
      <div class="page-in">

        <header class="page-head back-head">

          <button
            class="icon-btn"
            id="notifBack"
            type="button"
            aria-label="Kembali ke Teman"
            title="Kembali"
          >
            <svg viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round">
              <path d="M15 5l-7 7 7 7"/>
            </svg>
          </button>

          <div>
            <h1>Notifikasi</h1>
            <p>
              Permintaan pertemanan dan aktivitas terakhirmu.
            </p>
          </div>

        </header>

        <section>
          <h2 class="sec-title">
            Permintaan pertemanan
          </h2>

          <ul
            class="grid"
            id="nReq"
          ></ul>
        </section>

        <section>
          <h2 class="sec-title">
            Log aktivitas
          </h2>

          <ul
            class="act-list"
            id="nAct"
          ></ul>
        </section>

      </div>
    </section>
  `;

  $('#notifBack').addEventListener('click', () => {
    const friendsButton = $('.nav-btn[data-tab="friends"]');

    if (friendsButton) {
      friendsButton.click();
    }
  });

  const content = $('#content');

  content.addEventListener('click', async (event) => {
    const target =
      event.target instanceof Element
        ? event.target
        : null;

    if (!target) return;

    const actionButton = target.closest('[data-fa]');

    if (!actionButton) return;

    event.preventDefault();
    event.stopPropagation();

    const action = actionButton.dataset.fa;
    const id = Number(actionButton.dataset.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return;
    }

    const success = await friendAct(action, id);

    if (success) {
      await renderNotifData();
    }
  });

  await renderNotifData();
}

async function renderNotifData() {
  const requestBox = $('#nReq');
  const activityBox = $('#nAct');

  if (!requestBox || !activityBox) return;

  requestBox.innerHTML = `
    <li class="empty">
      <p>Memuat permintaan...</p>
    </li>`;

  activityBox.innerHTML = `
    <li class="empty">
      <p>Memuat aktivitas...</p>
    </li>`;

  try {
    await loadNotif(100);

    const requests = S.notif.requests || [];
    const items = S.notif.items || [];

    requestBox.innerHTML = requests.length
      ? requests.map((user) =>
          renderUserCard(
            Object.assign({}, user, {
              friend_status: 'received',
            })
          )
        ).join('')
      : `
        <li class="empty">
          <p>Tidak ada permintaan yang menunggu.</p>
        </li>`;

    activityBox.innerHTML = items.length
      ? items.map(activityHtml).join('')
      : `
        <li class="empty">
          <p>Belum ada aktivitas.</p>
        </li>`;

    await call('notif_seen');

    S.notif.unseen = 0;

    S.notif.items = items.map(
      (item) =>
        Object.assign({}, item, {
          seen: true,
        })
    );

    paintBell();

  } catch (error) {
    requestBox.innerHTML = '';
    activityBox.innerHTML = '';

    toast(error.message, true);
  }
}

async function pollChat() {
  if (
    pollingChat ||
    document.hidden ||
    !S.me ||
    S.tab !== 'chat' ||
    !S.active ||
    S.room
  ) {
    return;
  }

  pollingChat = true;

  try {
    // Dynamic import karena modul Chat dikerjakan di branch terpisah.
    const chatMessages = await import('../chat/message.js');

    if (typeof chatMessages.pollChat === 'function') {
      await chatMessages.pollChat();
    }

  } catch (error) {
    // Polling berikutnya akan mencoba kembali.
  } finally {
    pollingChat = false;
  }
}

async function pollOverview() {
  if (
    pollingOverview ||
    document.hidden ||
    !S.me
  ) {
    return;
  }

  pollingOverview = true;

  try {
    await loadOverview(true);

  } catch (error) {
    // Tidak mengganggu penggunaan aplikasi.
  } finally {
    pollingOverview = false;
  }
}

export function startPolling() {
  stopPolling();

  if (!Array.isArray(S.timers)) {
    S.timers = [];
  }

  S.timers.push(
    setInterval(pollChat, 3500),
    setInterval(pollOverview, 9000)
  );

  document.addEventListener(
    'visibilitychange',
    onVisible
  );
}

export function stopPolling() {
  if (Array.isArray(S.timers)) {
    S.timers.forEach((timer) => {
      clearInterval(timer);
    });
  }

  S.timers = [];

  document.removeEventListener(
    'visibilitychange',
    onVisible
  );
}

function onVisible() {
  if (!document.hidden && S.me) {
    pollChat();
    pollOverview();
  }
}