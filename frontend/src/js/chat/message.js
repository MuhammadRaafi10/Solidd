import { call } from '../api/api.js';
import { PLACES } from '../meet/places.js';
import { loadOverview } from '../notification/notification.js';
import { toast } from '../ui/toast.js';
import { ICON, interestLabel } from '../utils/constants.js';
import { dayKey, dayLabel, fmt, iso, parseWIB, timeOf } from '../utils/formatter.js';
import { $, avHtml, esc, nick } from '../utils/helpers.js';
import { S } from '../utils/storage.js';

export const msgState = (id) =>
  S.msgs[id] || (S.msgs[id] = { list: [], lastId: 0, hasMore: false, loaded: false });

export async function loadMsgs(id, older) {
  const ms = msgState(id);
  const payload = { conv_id: id };
  if (older) payload.before_id = ms.list.length ? ms.list[0].id : 0;
  else payload.after_id = ms.lastId;
  const r = await call('msg_list', payload);
  Object.assign(S.users, r.users || {});
  let plansChanged = false;
  (r.plans || []).forEach((p) => {
    const was = JSON.stringify(S.plans[p.id]);
    S.plans[p.id] = p;
    if (was !== JSON.stringify(p)) plansChanged = true;
  });
  let added = 0;
  if (older) {
    ms.list = r.messages.concat(ms.list);
    ms.hasMore = r.has_more;
    added = r.messages.length;
  } else {
    const seen = new Set(ms.list.map((m) => m.id));
    r.messages.forEach((m) => {
      if (!seen.has(m.id)) {
        ms.list.push(m);
        added++;
      }
    });
    if (!ms.loaded) {
      ms.hasMore = r.has_more;
      ms.loaded = true;
    }
  }
  ms.lastId = ms.list.length ? ms.list[ms.list.length - 1].id : 0;
  return { added, plansChanged };
}

export function planCard(m) {
  const p = S.plans[m.plan_id];
  if (!p) return '<li class="sys">Rencana ini sudah tidak ada.</li>';
  const place = PLACES.find((x) => x.key === p.place_key);
  const map = place
    ? PLACES.mapUrl(place)
    : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.place_name);
  const names = (p.going_names || []).join(', ');
  return `<li class="plan-wrap"><article class="plan">
      <header><span>Rencana ketemu</span><span>${esc(dayLabel(p.starts_at))}</span></header>
      <div class="pb"><h3>${esc(p.title)}</h3>
        <p class="pl">${ICON.clock}<time datetime="${iso(p.starts_at)}">${esc(fmt(parseWIB(p.starts_at), { weekday: 'long', day: 'numeric', month: 'long' }))}, ${esc(timeOf(p.starts_at))} WIB</time></p>
        <p class="pl">${ICON.pin}<span>${esc(p.place_name)} · <a href="${esc(map)}" target="_blank" rel="noopener">peta</a></span></p>
        ${p.note ? `<p class="muted">${esc(p.note)}</p>` : ''}</div>
      <footer>
        <button class="btn sm rsvp ${p.mine === 'going' ? 'on' : 'paper'}" data-act="rsvp" data-plan="${p.id}" data-status="going">Ikut (${p.going})</button>
        <button class="btn sm rsvp no ${p.mine === 'no' ? 'on' : 'paper'}" data-act="rsvp" data-plan="${p.id}" data-status="no">Ga bisa (${p.no})</button>
        ${names ? `<p class="who-go">Ikut: ${esc(names)}${p.going > (p.going_names || []).length ? ' dan lainnya' : ''}</p>` : ''}</footer></article></li>`;
}

// Tiga kalimat pembuka untuk obrolan kosong. Isinya ikut minat dan fakultas lawan bicara.
export function openersFor(other) {
  const mine = S.me.interests || [];
  const common = (other.interests || []).filter((i) => mine.includes(i));
  const list = [];
  if (common.length) {
    list.push(
      `Eh, kamu suka ${interestLabel(common[0]).toLowerCase()} juga ya? Biasanya di mana?`,
    );
  }
  if (other.faculty !== S.me.faculty) {
    list.push(`Anak ${other.faculty} ya? Lagi sibuk apa semester ini?`);
  }
  list.push(`Halo, aku ${nick(S.me)} dari ${S.me.faculty}. Boleh kenalan?`);
  list.push('Besok ada kelas apa aja? Siapa tahu bisa ngopi bareng.');
  return list.slice(0, 3);
}

export function openersHtml(other) {
  const buttons = openersFor(other)
    .map((t) => `<button type="button" class="opt" data-opener="${esc(t)}">${esc(t)}</button>`)
    .join('');
  return `<li class="openers"><p class="muted">Belum ada pesan. Pilih pembuka atau tulis sendiri.</p>
      <div class="opt-row">${buttons}</div></li>`;
}

export function paintMsgs(stick) {
  const box = $('#msgs');
  const c = S.convs.find((x) => x.id === S.active);
  if (!box || !c) return;
  const ms = msgState(c.id);
  const near = box.scrollHeight - box.scrollTop - box.clientHeight < 90;
  let html = ms.hasMore
    ? '<li class="more-btn"><button class="btn sm paper flat" data-act="older">Muat pesan lama</button></li>'
    : '';
  let day = '',
    prev = null;
  if (ms.loaded && !ms.list.length) {
    html +=
      c.type !== 'group' && c.other
        ? openersHtml(c.other)
        : '<li class="sys">Belum ada pesan. Sapa duluan.</li>';
  }
  ms.list.forEach((m) => {
    const k = dayKey(m.created_at);
    if (k !== day) {
      html += `<li class="day-sep"><time datetime="${k}">${esc(dayLabel(m.created_at))}</time></li>`;
      day = k;
      prev = null;
    }
    if (m.kind === 'plan') {
      html += planCard(m);
      prev = null;
      return;
    }
    if (m.kind === 'system') {
      html += `<li class="sys">${esc(m.body)}</li>`;
      prev = null;
      return;
    }
    const mine = m.user_id === S.me.id;
    const first = !prev || prev.user_id !== m.user_id;
    const u = S.users[m.user_id] || {};
    const who =
      !mine && first && c.type === 'group' ? `<span class="who">${esc(nick(u))}</span>` : '';
    html += `<li class="m ${mine ? 'me' : ''} ${first ? 'first' : 'cont'}">${mine ? '' : avHtml(u.avatar, 'sm')}<p class="bub">${who}${esc(m.body)}<time class="ts" datetime="${iso(m.created_at)}">${esc(timeOf(m.created_at))}</time></p></li>`;
    prev = m;
  });
  box.innerHTML = html;
  if (stick || near) box.scrollTop = box.scrollHeight;
}

export async function onMsgClick(e) {
  const opener = e.target.closest('[data-opener]');
  if (opener) {
    const ta = $('#msgIn');
    ta.value = opener.dataset.opener;
    ta.focus();
    return;
  }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  if (b.dataset.act === 'older') {
    const box = $('#msgs');
    const h0 = box.scrollHeight;
    try {
      await loadMsgs(S.active, true);
      paintMsgs(false);
      box.scrollTop = box.scrollHeight - h0;
    } catch (er) {
      toast(er.message, true);
    }
  } else if (b.dataset.act === 'rsvp') {
    await rsvp(Number(b.dataset.plan), b.dataset.status);
  }
}

export async function rsvp(planId, status) {
  try {
    const p = S.plans[planId];
    const next = p && p.mine === status ? 'none' : status;
    const r = await call('plan_rsvp', { plan_id: planId, status: next });
    S.plans[planId] = Object.assign(S.plans[planId] || {}, r);
    if (S.tab === 'chat') paintMsgs(false);
    if (S.sched) S.sched.repaint();
  } catch (er) {
    toast(er.message, true);
  }
}

export async function sendMsg(e) {
  e.preventDefault();
  const ta = $('#msgIn');
  const body = ta.value.trim();
  if (!body || !S.active) return;
  const id = S.active;
  ta.value = '';
  ta.style.height = 'auto';
  try {
    await call('msg_send', { conv_id: id, body });
    await loadMsgs(id);
    if (S.active === id) paintMsgs(true);
    loadOverview().catch(() => {});
  } catch (er) {
    ta.value = body;
    toast(er.message, true);
  }
}
