import { call } from '../api/api.js';
import { need } from '../auth/validator.js';
import { paintConvList } from '../chat/chat.js';
import { loadMsgs, paintMsgs, rsvp } from '../chat/message.js';
import { PLACES } from './places.js';
import { loadOverview } from '../notification/notification.js';
import { confirmBox } from '../ui/dialog.js';
import { modal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';
import { TZ } from '../utils/constants.js';
import { fmt, iso, parseWIB, timeOf, todayWIB } from '../utils/formatter.js';
import { $, $$, esc, node } from '../utils/helpers.js';
import { S } from '../utils/storage.js';

/* jadwal: dibuka dari ikon kalender di dalam chat */
export function paintPlanList(box, list, refresh) {
  if (!list.length) {
    box.innerHTML =
      '<div class="empty card"><h2>Belum ada rencana</h2><p>Buat rencana di tab sebelah, nanti muncul di sini dan di chat.</p></div>';
    return;
  }
  box.innerHTML =
    '<ul>' +
    list
      .map((p) => {
        const d = parseWIB(p.starts_at);
        const place = PLACES.find((x) => x.key === p.place_key);
        const map = place
          ? PLACES.mapUrl(place)
          : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.place_name);
        return `<li><article class="pitem"><time class="dateblock" datetime="${iso(p.starts_at)}"><small>${esc(fmt(d, { month: 'short' }))}</small><b>${esc(fmt(d, { day: 'numeric' }))}</b></time>
        <div class="pi"><h3>${esc(p.title)}</h3>
          <p class="muted">${esc(fmt(d, { weekday: 'long' }))}, ${esc(timeOf(p.starts_at))} WIB · <a href="${esc(map)}" target="_blank" rel="noopener">${esc(p.place_name)}</a></p>
          <p class="muted">${p.going} ikut${p.no ? ', ' + p.no + ' ga bisa' : ''}</p>
          ${p.note ? `<p class="muted">${esc(p.note)}</p>` : ''}
          <div class="acts"><button class="btn sm rsvp ${p.mine === 'going' ? 'on' : 'paper'}" data-rs="${p.id}" data-st="going">Ikut</button>
            <button class="btn sm rsvp no ${p.mine === 'no' ? 'on' : 'paper'}" data-rs="${p.id}" data-st="no">Ga bisa</button>
            ${
              p.creator_id === S.me.id
                ? `<button class="btn sm paper" data-edit="${p.id}">Ubah</button>
              <button class="btn sm danger" data-del="${p.id}">Hapus</button>`
                : ''
            }</div></div></article></li>`;
      })
      .join('') +
    '</ul>';
  $$('[data-rs]', box).forEach((b) =>
    b.addEventListener('click', () => rsvp(Number(b.dataset.rs), b.dataset.st)),
  );
  $$('[data-edit]', box).forEach((b) =>
    b.addEventListener('click', () =>
      openPlanModal({ plan: S.plans[b.dataset.edit], onDone: refresh }),
    ),
  );
  $$('[data-del]', box).forEach((b) =>
    b.addEventListener('click', async () => {
      if (!(await confirmBox('Rencana ini dihapus dari jadwal dan dari chat. Lanjut?', 'Hapus')))
        return;
      try {
        await call('plan_delete', { plan_id: Number(b.dataset.del) });
        toast('Rencana dihapus.');
        refresh();
      } catch (e) {
        toast(e.message, true);
      }
    }),
  );
}

export async function openSchedule(convId) {
  const c = S.convs.find((x) => x.id === convId);
  if (!c) return;
  const body = node(`<div class="sched">
      <div class="tabs" role="tablist"><button type="button" role="tab" data-t="new">Buat rencana</button>
        <button type="button" role="tab" data-t="list">Rencana mendatang</button></div>
      <div class="sched-body"></div></div>`);
  const box = $('.sched-body', body);
  let list = [];

  function show(t) {
    $$('.tabs button', body).forEach((b) => b.setAttribute('aria-selected', b.dataset.t === t));
    if (t === 'new') showNew();
    else showList();
  }

  function showNew() {
    const form = planForm({ convId });
    const send = node('<button class="btn coral block" type="button">Kirim rencana</button>');
    send.addEventListener('click', async () => {
      send.disabled = true;
      try {
        const data = readPlanForm(form);
        await call('plan_create', Object.assign({ conv_id: convId }, data));
        toast('Rencana terkirim ke chat.');
        await loadOverview(true);
        if (S.tab === 'chat' && S.active === convId) {
          await loadMsgs(convId);
          paintMsgs(true);
          paintConvList();
        }
        show('list');
      } catch (e) {
        toast(e.message, true);
        send.disabled = false;
      }
    });
    box.replaceChildren(form, send);
  }

  async function showList() {
    box.innerHTML = '<p class="muted">Memuat...</p>';
    try {
      const r = await call('plan_list');
      r.plans.forEach((p) => {
        S.plans[p.id] = p;
      });
      list = r.plans.filter((p) => p.conv_id === convId).map((p) => p.id);
      S.sched.repaint();
    } catch (e) {
      box.innerHTML = '';
      toast(e.message, true);
    }
  }

  S.sched = {
    repaint() {
      if (!$('.sched-body', body).isConnected) return;
      const tab = $('.tabs [aria-selected=true]', body);
      if (!tab || tab.dataset.t !== 'list') return;
      paintPlanList(
        box,
        list.map((id) => S.plans[id]).filter(Boolean),
        showList,
      );
    },
  };
  $$('.tabs button', body).forEach((b) => b.addEventListener('click', () => show(b.dataset.t)));
  const m = modal({ title: 'Jadwal · ' + c.name, body, wide: true });
  m.el.addEventListener('close', () => {
    S.sched = null;
  });
  show('new');
}

// Isian form rencana. Dipakai buat rencana baru (tab Jadwal di chat) dan ubah rencana.
export function planForm(pre) {
  const ed = pre.plan;
  const tmr = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(
    new Date(Date.now() + 864e5),
  );
  const known = ed && PLACES.some((x) => x.key === ed.place_key);
  const placeKey = ed ? (known ? ed.place_key : 'other') : pre.placeKey;
  const b = node(`<div>
      <label class="field"><span>Mau ngapain</span><input class="in" id="pTitle" maxlength="60" placeholder="mis. Makan siang bareng" value="${ed ? esc(ed.title) : ''}"></label>
      <label class="field"><span>Tempat</span><select class="in" id="pPlace">${PLACES.map((p) => `<option value="${p.key}" ${p.key === placeKey ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}<option value="other" ${placeKey === 'other' ? 'selected' : ''}>Tempat lain...</option></select></label>
      <label class="field" id="pOtherW" ${placeKey === 'other' ? '' : 'hidden'}><span>Nama tempat</span><input class="in" id="pOther" maxlength="60" value="${placeKey === 'other' && ed ? esc(ed.place_name) : ''}"></label>
      <div class="row"><label class="field"><span>Tanggal</span><input class="in" id="pDate" type="date" min="${todayWIB()}" value="${ed ? ed.starts_at.slice(0, 10) : tmr}"></label>
      <label class="field"><span>Jam (WIB)</span><input class="in" id="pTime" type="time" value="${ed ? ed.starts_at.slice(11, 16) : '15:00'}"></label></div>
      <label class="field"><span>Catatan (opsional)</span><input class="in" id="pNote" maxlength="120" placeholder="mis. kumpul di lobi jam 14.45" value="${ed ? esc(ed.note) : ''}"></label></div>`);
  const sel = $('#pPlace', b);
  sel.addEventListener('change', () => {
    $('#pOtherW', b).hidden = sel.value !== 'other';
  });
  return b;
}

export function readPlanForm(b) {
  const key = $('#pPlace', b).value;
  const place = PLACES.find((p) => p.key === key);
  const name = key === 'other' ? $('#pOther', b).value.trim() : place.name;
  const date = $('#pDate', b).value;
  const time = $('#pTime', b).value;
  need(
    $('#pTitle', b).value.trim().length >= 2,
    'Judul rencana minimal 2 huruf.',
    $('#pTitle', b),
  );
  need(name.length >= 2, 'Isi nama tempatnya.', $('#pOther', b));
  need(date && time, 'Isi tanggal dan jamnya.', $('#pDate', b));
  need(
    parseWIB(date + ' ' + time + ':00').getTime() > Date.now() - 3e5,
    'Waktunya sudah lewat. Pilih waktu yang akan datang.',
    $('#pDate', b),
  );
  return {
    title: $('#pTitle', b).value.trim(),
    place_key: key === 'other' ? '' : key,
    place_name: name,
    starts_at: date + ' ' + time + ':00',
    note: $('#pNote', b).value.trim(),
  };
}

export function openPlanModal(pre) {
  const ed = pre.plan;
  const b = planForm(pre);
  modal({
    title: 'Ubah rencana',
    body: b,
    actions: [
      { label: 'Batal', cls: 'paper', run: () => {} },
      {
        label: 'Simpan',
        cls: 'coral',
        run: async () => {
          await call('plan_update', Object.assign({ plan_id: ed.id }, readPlanForm(b)));
          toast('Rencana diperbarui.');
          if (pre.onDone) pre.onDone();
        },
      },
    ],
  });
}
