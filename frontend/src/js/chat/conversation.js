import { setTab, updateBadges } from '../app.js';
import { paintConvList, paintNoChat } from './chat.js';
import { openGroupInfo } from './group.js';
import { loadMsgs, onMsgClick, paintMsgs, sendMsg } from './message.js';
import { openRoom } from '../meet/meetup.js';
import { openSchedule } from '../meet/scheduler.js';
import { viewUser } from '../profile/profile.js';
import { toast } from '../ui/toast.js';
import { ICON, fac } from '../utils/constants.js';
import { $, avHtml, esc } from '../utils/helpers.js';
import { S } from '../utils/storage.js';

export function convPreview(c) {
  const l = c.last;
  if (!l) return 'Belum ada pesan';
  if (l.kind === 'plan') return 'Rencana: ' + l.body;
  const mine = l.user_id === S.me.id;
  const pre = mine ? 'Kamu: ' : c.type === 'group' && l.nick ? l.nick + ': ' : '';
  return pre + l.body;
}

export async function openConv(id) {
  S.active = id;
  const c = S.convs.find((x) => x.id === id);
  if (c) {
    c.unread = 0;
    updateBadges();
  }
  if (S.tab !== 'chat') setTab('chat');
  else {
    $('#split').classList.add('has-chat');
    $('#shell').classList.add('in-chat');
    paintConvList();
    renderChatPane();
  }
  try {
    await loadMsgs(id);
    if (S.active === id) paintMsgs(true);
  } catch (e) {
    toast(e.message, true);
  }
}

export function closeConv() {
  S.active = null;
  $('#split').classList.remove('has-chat');
  $('#shell').classList.remove('in-chat');
  paintConvList();
  paintNoChat();
}

export function renderChatPane() {
  const c = S.convs.find((x) => x.id === S.active);
  const p = $('#chatPane');
  if (!c || !p) return;
  const av =
    c.type === 'group'
      ? `<div class="av group sm">${esc((c.name || '?').slice(0, 2).toUpperCase())}</div>`
      : avHtml(c.avatar, 'sm');
  const sub =
    c.type === 'group'
      ? `${c.members_count} anggota`
      : c.other
        ? `${fac(c.other.faculty).name} · ${c.other.angkatan}`
        : '';
  p.innerHTML = `<header class="chat-head">
        <button class="icon-btn back-btn" id="chBack" aria-label="Kembali">${ICON.back}</button>${av}
        <button class="t t-btn" id="chName" title="Lihat info" aria-label="Info ${esc(c.name)}"><h2>${esc(c.name)}</h2><p>${esc(sub)} <span aria-hidden="true">›</span></p></button>
        <button class="icon-btn" id="chRoom" title="Map ${c.type === 'group' ? 'grup' : 'berdua'}" aria-label="Map">${ICON.map}</button>
        <button class="icon-btn" id="chPlan" title="Jadwal" aria-label="Jadwal">${ICON.cal}</button>
      </header>
      <ol class="msgs" id="msgs" aria-label="Pesan" aria-live="polite"></ol>
      <form class="composer" id="composer"><textarea id="msgIn" rows="1" maxlength="1000" placeholder="Tulis pesan" aria-label="Tulis pesan"></textarea>
        <button class="btn coral" type="submit" aria-label="Kirim">${ICON.send}</button></form>`;
  $('#chBack').addEventListener('click', closeConv);
  $('#chRoom').addEventListener('click', () => openRoom(c.id));
  $('#chPlan').addEventListener('click', () => openSchedule(c.id));
  $('#chName').addEventListener('click', () =>
    c.type === 'group' ? openGroupInfo(c.id) : c.other && viewUser(c.other.id),
  );
  const ta = $('#msgIn');
  ta.addEventListener('input', () => {
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
  });
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(pointer:fine)').matches) {
      e.preventDefault();
      $('#composer').requestSubmit();
    }
  });
  $('#composer').addEventListener('submit', sendMsg);
  $('#msgs').addEventListener('click', onMsgClick);
  paintMsgs(true);
}
