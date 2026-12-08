import { API } from './api/api.js';
import { forceLogin, renderAuth } from './auth/auth.js';
import { renderChatTab } from './chat/chat.js';
import { msgState, paintMsgs } from './chat/message.js';
import { loadFriends, renderFriendsTab, renderMyFriendsTab } from './friends/friends.js';
import { leaveWorld, renderMapTab } from './meet/meetup.js';
import { loadOverview, renderNotifTab } from './notification/notification.js';
import { openAvatarEditor, renderProfileTab } from './profile/profile.js';
import { toast } from './ui/toast.js';
import { ICON } from './utils/constants.js';
import { $, $$, root } from './utils/helpers.js';
import { S } from './utils/storage.js';

/* shell */
export async function startApp(firstRun) {
  S.tab = 'chat';
  S.active = null;
  S.msgs = {};
  S.convs = [];
  root.innerHTML = `<div class="shell" id="shell">
      <nav class="rail" aria-label="Menu utama">
        <span class="logo" aria-hidden="true">S<b>+</b></span>
        <button class="nav-btn" data-tab="chat">${ICON.chat}<span>Chat</span><span class="badge" id="bChat" hidden></span></button>
        <button class="nav-btn" data-tab="friends">${ICON.people}<span>Teman</span><span class="badge" id="bFr" hidden></span></button>
        <button class="nav-btn" data-tab="map">${ICON.map}<span>Map</span></button>
        <button class="nav-btn" data-tab="me">${ICON.user}<span>Profil</span></button>
      </nav>
      <main class="content" id="content"></main></div>`;
  $$('.nav-btn').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
  await Promise.all([loadOverview(true), loadFriends(true)]);
  setTab('chat');
  startPolling();
  if (firstRun) {
    toast('Akun jadi. Pilih avatarmu dulu.');
    openAvatarEditor();
  }
}

export function setTab(tab) {
  leaveWorld();
  S.tab = tab;
  // halaman notifikasi dibuka dari Teman, jadi menu Teman yang menyala
  const nav = tab === 'notif' || tab === 'myfriends' ? 'friends' : tab;
  $$('.nav-btn').forEach((b) =>
    b.dataset.tab === nav
      ? b.setAttribute('aria-current', 'page')
      : b.removeAttribute('aria-current'),
  );
  const c = $('#content');
  c.innerHTML = '';
  $('#shell').classList.toggle('in-chat', tab === 'chat' && !!S.active);
  if (tab === 'chat') renderChatTab();
  else if (tab === 'friends') renderFriendsTab();
  else if (tab === 'notif') renderNotifTab();
  else if (tab === 'myfriends') renderMyFriendsTab();
  else if (tab === 'map') renderMapTab();
  else renderProfileTab();
}

export function updateBadges() {
  const un = S.convs.reduce((n, c) => n + (c.unread || 0), 0);
  const b1 = $('#bChat'),
    b2 = $('#bFr');
  if (b1) {
    b1.hidden = !un;
    b1.textContent = un > 99 ? '99+' : un;
  }
  if (b2) {
    b2.hidden = !S.incomingCount;
    b2.textContent = S.incomingCount;
  }
}

// Saat keyboard HP terbuka, tinggi aplikasi mengikuti area yang terlihat supaya kolom ketik tidak tertutup.
if (window.visualViewport) {
  const fitHeight = () => {
    document.documentElement.style.setProperty('--app-h', window.visualViewport.height + 'px');
    if (window.visualViewport.height < window.innerHeight) window.scrollTo(0, 0);
  };
  window.visualViewport.addEventListener('resize', fitHeight);
  fitHeight();
}

/* polling */
export function startPolling() {
  stopPolling();
  S.timers.push(setInterval(pollChat, 3500), setInterval(pollOverview, 9000));
  document.addEventListener('visibilitychange', onVisible);
}
export function stopPolling() {
  S.timers.forEach(clearInterval);
  S.timers = [];
  document.removeEventListener('visibilitychange', onVisible);
}
export function onVisible() {
  if (!document.hidden && S.me) {
    pollChat();
    pollOverview();
  }
}
export async function pollChat() {
  if (document.hidden || !S.me || S.tab !== 'chat' || !S.active || S.room) return;
  const id = S.active;
  try {
    const r = await API.call('msg_list', {
      conv_id: id,
      after_id: msgState(id).lastId,
    }).then(
      (res) => res,
      (e) => {
        if (e.code === 'AUTH') forceLogin();
        throw e;
      },
    );
    const ms = msgState(id);
    Object.assign(S.users, r.users || {});
    let changed = false;
    (r.plans || []).forEach((p) => {
      if (JSON.stringify(S.plans[p.id]) !== JSON.stringify(p)) changed = true;
      S.plans[p.id] = p;
    });
    const seen = new Set(ms.list.map((m) => m.id));
    r.messages.forEach((m) => {
      if (!seen.has(m.id)) {
        ms.list.push(m);
        changed = true;
      }
    });
    ms.lastId = ms.list.length ? ms.list[ms.list.length - 1].id : 0;
    if (changed && S.active === id) {
      paintMsgs(false);
      loadOverview().catch(() => {});
    }
  } catch (e) {
    /* next tick retries */
  }
}
export async function pollOverview() {
  if (document.hidden || !S.me) return;
  try {
    await loadOverview();
    if (S.tab === 'chat' && S.active) {
      const c = S.convs.find((x) => x.id === S.active);
      if (c && c.unread) {
        c.unread = 0;
        updateBadges();
      }
    }
  } catch (e) {
    /* next tick retries */
  }
}

/* boot */
export async function boot() {
  try {
    const r = await API.call('me');
    S.me = r.user;
    await startApp(false);
  } catch (e) {
    renderAuth('login');
  }
}

window.SOLID_APP = { boot };
boot();
