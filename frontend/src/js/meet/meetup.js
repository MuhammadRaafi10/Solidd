import { API, call } from '../api/api.js';
import { forceLogin } from '../auth/auth.js';
import { loadMsgs, msgState, paintMsgs } from '../chat/message.js';
import { loadOverview } from '../notification/notification.js';
import { viewUser } from '../profile/profile.js';
import { Room3D } from '../room/room3D.js';
import { toast } from '../ui/toast.js';
import { ICON } from '../utils/constants.js';
import { $, $$, esc, nick, node } from '../utils/helpers.js';
import { S } from '../utils/storage.js';

/* ruang 3D */
export function openRoom(convId) {
  const c = S.convs.find((x) => x.id === convId);
  if (!c || S.room) return;
  const ov = node(`<section class="room" aria-label="Ruang 3D">
      <header class="room-head"><button class="icon-btn" data-back aria-label="Keluar ruangan">${ICON.back}</button>
        <div class="t"><h2>Ruang 3D · ${esc(c.name)}</h2>
          <p id="roomCount">1 orang di ruangan</p></div></header>
      <canvas class="room-cv" aria-label="Ruang 3D. Ketuk lantai untuk berjalan."></canvas>
      <div class="room-tools"><div class="emotes" role="group" aria-label="Emote">
        <button type="button" class="chip" data-emote="wave" title="Tombol 1">Lambai</button>
        <button type="button" class="chip" data-emote="dance" title="Tombol 2">Joget</button>
        <button type="button" class="chip" data-emote="jump" title="Tombol 3">Lompat</button></div>
        <select class="theme-sel" aria-label="Tema ruangan"></select></div>
      <p class="room-hint">Ketuk lantai untuk jalan, ketuk avatar untuk profil.</p>
      <form class="composer room-comp"><textarea rows="1" maxlength="200" placeholder="Ketik, muncul di atas kepalamu" aria-label="Pesan"></textarea><button class="btn coral" type="submit" aria-label="Kirim">${ICON.send}</button></form></section>`);
  document.body.appendChild(ov);
  const KEYMAP = { 1: 'wave', 2: 'dance', 3: 'jump', ' ': 'jump' };
  let pendingEmote = '';
  const hooks = {
    onPick: (id) => {
      if (S.users[id]) viewUser(id);
    },
    onKey: (k) => {
      const t = document.activeElement;
      if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.tagName === 'SELECT'))
        return false;
      if (!KEYMAP[k]) return false;
      doEmote(KEYMAP[k]);
      return true;
    },
  };
  const R = Room3D.create($('canvas', ov), hooks);
  function doEmote(type) {
    R.emote(type);
    pendingEmote = type;
    sync();
  }
  $$('[data-emote]', ov).forEach((b) =>
    b.addEventListener('click', () => doEmote(b.dataset.emote)),
  );
  const sel = $('.theme-sel', ov);
  sel.innerHTML = R.themes()
    .map((t) => `<option value="${t.key}">${esc(t.label)}</option>`)
    .join('');
  try {
    const saved = localStorage.getItem('solid_room_theme');
    if (saved && R.themes().some((t) => t.key === saved)) {
      sel.value = saved;
      R.setTheme(saved);
    }
  } catch (e) {}
  sel.addEventListener('change', () => {
    R.setTheme(sel.value);
    try {
      localStorage.setItem('solid_room_theme', sel.value);
    } catch (e) {}
  });
  R.setSelf({
    id: S.me.id,
    name: nick(S.me),
    cfg: S.me.avatar,
    x: Math.round((Math.random() * 6 - 3) * 10) / 10,
    z: 5 + Math.round(Math.random() * 10) / 10,
  });
  const room = { id: convId, R, ov, timer: 0, busy: false };
  S.room = room;
  const ms = msgState(convId);

  async function sync() {
    if (room.busy || S.room !== room) return;
    room.busy = true;
    try {
      const st = R.self();
      const em = pendingEmote;
      pendingEmote = '';
      const r = await API.call('room_sync', {
        conv_id: convId,
        x: st.x,
        z: st.z,
        ry: st.ry,
        after_id: ms.lastId,
        emote: em,
      });
      if (S.room !== room) return;
      Object.assign(S.users, r.users || {});
      (r.plans || []).forEach((p) => {
        S.plans[p.id] = p;
      });
      R.syncPeers(r.peers);
      const seen = new Set(ms.list.map((m) => m.id));
      r.messages.forEach((m) => {
        if (seen.has(m.id)) return;
        ms.list.push(m);
        if (m.kind === 'text' && m.user_id !== S.me.id) R.say(m.user_id, m.body);
      });
      ms.lastId = ms.list.length ? ms.list[ms.list.length - 1].id : 0;
      const n = R.count();
      $('#roomCount', ov).textContent = n + ' orang di ruangan · ' + R.onlineCount() + ' online';
    } catch (e) {
      if (e.code === 'AUTH') {
        closeRoom();
        forceLogin();
      }
    } finally {
      room.busy = false;
    }
  }

  function closeRoom() {
    if (S.room !== room) return;
    clearInterval(room.timer);
    document.removeEventListener('keydown', onEsc);
    R.destroy();
    ov.remove();
    S.room = null;
    API.call('room_leave', { conv_id: convId }).catch(() => {});
    if (S.tab === 'chat' && S.active === convId) {
      paintMsgs(true);
      loadOverview().catch(() => {});
    }
  }
  const onEsc = (e) => {
    if (e.key === 'Escape' && !$('dialog[open]')) closeRoom();
  };
  document.addEventListener('keydown', onEsc);
  $('[data-back]', ov).addEventListener('click', closeRoom);

  const ta = $('textarea', ov);
  $('form', ov).addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = ta.value.trim();
    if (!body) return;
    ta.value = '';
    try {
      await call('msg_send', { conv_id: convId, body });
      R.say(S.me.id, body);
      await loadMsgs(convId);
    } catch (er) {
      ta.value = body;
      toast(er.message, true);
    }
  });
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      $('form', ov).requestSubmit();
    }
  });
  R.resize();
  sync();
  room.timer = setInterval(sync, 1100);
}

/* map kampus: semua pengguna bisa masuk, ketemu, dan usul berteman */
export function leaveWorld() {
  const w = S.world;
  if (!w) return;
  S.world = null;
  clearInterval(w.timer);
  clearInterval(w.near);
  w.R.destroy();
  API.call('world_leave').catch(() => {});
}

export function renderMapTab() {
  $('#content').innerHTML = `<section class="map-page">
      <header class="map-head"><div><h1>Map kampus</h1><p id="mapCount">1 orang di map</p></div>
        <p class="map-hint">Ketuk lantai untuk jalan, ketuk avatar untuk lihat profil dan usul berteman.</p></header>
      <div class="map-stage"><canvas class="room-cv" aria-label="Map kampus UPNVJ. Ketuk lantai untuk berjalan."></canvas>
        <button type="button" class="btn coral act-btn" id="actBtn" hidden></button>
        <div class="map-log" id="mapLog" aria-live="polite"></div></div>
      <form class="map-comp" id="mapComp"><input class="in" id="mapSay" maxlength="120" autocomplete="off" placeholder="Ketik pesan ke semua orang di map" aria-label="Pesan untuk semua orang di map"><button class="btn coral" type="submit" aria-label="Kirim">${ICON.send}</button></form>
      <div class="emotes map-emotes" role="group" aria-label="Emote">
        <button type="button" class="chip" data-emote="wave" title="Tombol 1">Lambai</button>
        <button type="button" class="chip" data-emote="dance" title="Tombol 2">Joget</button>
        <button type="button" class="chip" data-emote="jump" title="Tombol 3">Lompat</button></div>
    </section>`;
  const KEYMAP = { 1: 'wave', 2: 'dance', 3: 'jump', ' ': 'jump' };
  let pendingEmote = '';
  let pendingSay = '';
  let lastChatId = 0;
  const R = Room3D.create($('.map-stage canvas'), {
    onPick: (id) => viewUser(id),
    onKey: (k) => {
      if (!KEYMAP[k] || $('dialog[open]')) return false;
      doEmote(KEYMAP[k]);
      return true;
    },
  });
  R.setTheme('kampus');
  R.setSelf({
    id: S.me.id,
    name: nick(S.me),
    cfg: S.me.avatar,
    x: Math.round((Math.random() * 6 - 3) * 10) / 10,
    z: 2 + Math.round(Math.random() * 20) / 10,
  });
  const world = { R, timer: 0, near: 0, busy: false };
  const log = [];
  const paintLog = () => {
    const now = Date.now();
    while (log.length && now - log[0].at > 20000) log.shift();
    const box = $('#mapLog');
    if (box) box.innerHTML = log.slice(-5).map((m) => `<p><b>${esc(m.name)}</b> ${esc(m.body)}</p>`).join('');
  };
  $('#mapComp').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('#mapSay');
    const body = inp.value.trim();
    if (!body) return;
    inp.value = '';
    pendingSay = body;
    R.say(S.me.id, body);
    log.push({ name: nick(S.me), body, at: Date.now() });
    paintLog();
    sync();
  });
  S.world = world;

  function doEmote(type) {
    R.emote(type);
    pendingEmote = type;
    sync();
  }
  $$('[data-emote]').forEach((b) => b.addEventListener('click', () => doEmote(b.dataset.emote)));

  // tombol aktivitas muncul kalau avatarmu berdiri di dekat tempat yang punya kegiatan
  const act = $('#actBtn');
  let spot = null;
  act.addEventListener('click', () => {
    if (!spot) return;
    R.say(S.me.id, spot.label);
    doEmote(spot.emote);
  });
  world.near = setInterval(() => {
    const me = R.self();
    spot = R.spots().find((s) => Math.hypot(me.x - s.x, me.z - s.z) < s.r) || null;
    act.hidden = !spot;
    if (spot) act.textContent = spot.label;
    paintLog();
  }, 250);

  async function sync() {
    if (world.busy || S.world !== world) return;
    world.busy = true;
    try {
      const st = R.self();
      const em = pendingEmote;
      pendingEmote = '';
      const say = pendingSay;
      pendingSay = '';
      let r;
      try {
        r = await API.call('world_sync', { x: st.x, z: st.z, ry: st.ry, emote: em, say, after_id: lastChatId });
      } catch (er) {
        if (say) {
          toast(er.code === 'SERVER' ? 'Pesan Map gagal dikirim. Cek tabel world_chat sudah ada (lihat README).' : er.message, true);
          const inp = $('#mapSay');
          if (inp && !inp.value) inp.value = say;
        }
        throw er;
      }
      if (S.world !== world) return;
      R.syncPeers(r.peers);
      (r.chat || []).forEach((m) => {
        lastChatId = Math.max(lastChatId, m.id);
        if (m.user_id === S.me.id) return;
        R.say(m.user_id, m.body);
        log.push({ name: m.name, body: m.body, at: Date.now() });
      });
      paintLog();
      const n = $('#mapCount');
      if (n) n.textContent = R.count() + ' orang di map · ' + R.onlineCount() + ' online';
    } catch (e) {
      if (e.code === 'AUTH') forceLogin();
    } finally {
      world.busy = false;
    }
  }
  R.resize();
  sync();
  world.timer = setInterval(sync, 1100);
}
