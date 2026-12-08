import { call } from '../api/api.js';
import { setTab } from '../app.js';
import { need } from '../auth/validator.js';
import { openConv, renderChatPane } from './conversation.js';
import { loadMsgs, paintMsgs } from './message.js';
import { loadOverview } from '../notification/notification.js';
import { confirmBox } from '../ui/dialog.js';
import { modal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';
import { $, $$, avHtml, esc, facChip, nick, node } from '../utils/helpers.js';
import { S } from '../utils/storage.js';

/* groups */
export function friendPicker(excludeIds) {
  const list = S.friends.friends.filter((f) => !(excludeIds || []).includes(f.id));
  if (!list.length) return '<p class="muted">Belum ada teman yang bisa dipilih.</p>';
  return `<ul class="pick" aria-label="Pilih teman">${list.map((f) => `<li><label>${avHtml(f.avatar, 'sm')}<span class="grow"><b>${esc(nick(f))}</b> <span class="muted">@${esc(f.username)}</span></span>${facChip(f.faculty)}<input type="checkbox" value="${f.id}"></label></li>`).join('')}</ul>`;
}

export function openNewGroup() {
  const b =
    node(`<div><label class="field"><span>Nama grup</span><input class="in" id="gName" maxlength="40" placeholder="mis. Geng Futsal Lintas Fakultas"></label>
      <label class="field"><span>Deskripsi (opsional)</span><input class="in" id="gDesc" maxlength="120"></label>
      <p class="cap">Ajak teman</p>${friendPicker()}</div>`);
  modal({
    title: 'Grup baru',
    body: b,
    actions: [
      { label: 'Batal', cls: 'paper', run: () => {} },
      {
        label: 'Buat grup',
        cls: 'coral',
        run: async () => {
          const name = $('#gName', b).value.trim();
          need(name.length >= 3, 'Nama grup minimal 3 huruf.', $('#gName', b));
          const ids = $$('input:checked', b).map((i) => Number(i.value));
          const c = await call('group_create', {
            name,
            description: $('#gDesc', b).value.trim(),
            member_ids: ids,
          });
          await loadOverview(true);
          setTimeout(() => {
            setTab('chat');
            openConv(c.id);
          }, 0);
        },
      },
    ],
  });
}

export function openJoinGroup() {
  const b = node(
    '<div><label class="field"><span>Kode grup</span><input class="in" id="jCode" maxlength="8" autocapitalize="characters" placeholder="6 karakter"></label></div>',
  );
  modal({
    title: 'Gabung grup',
    body: b,
    actions: [
      { label: 'Batal', cls: 'paper', run: () => {} },
      {
        label: 'Gabung',
        cls: 'coral',
        run: async () => {
          const code = $('#jCode', b).value.trim().toUpperCase();
          need(
            /^[A-Z0-9]{6}$/.test(code),
            'Kode grup terdiri dari 6 huruf atau angka.',
            $('#jCode', b),
          );
          const c = await call('group_join', { code });
          await loadOverview(true);
          setTimeout(() => {
            setTab('chat');
            openConv(c.id);
          }, 0);
        },
      },
    ],
  });
}

export async function openGroupInfo(id) {
  let g;
  try {
    g = await call('group_info', { conv_id: id });
  } catch (e) {
    return toast(e.message, true);
  }
  const b = node('<div></div>');
  const paint = () => {
    b.innerHTML = `${g.description ? `<p class="muted">${esc(g.description)}</p>` : ''}
        <div class="code-box"><span class="muted">Kode</span><b>${esc(g.invite_code)}</b><button class="btn sm paper flat" id="cpCode">Salin</button></div>
        <h3>${g.members.length} anggota</h3>
        <ul>${g.members.map((m) => `<li class="mem">${avHtml(m.avatar, 'sm')}<span class="grow"><b>${esc(nick(m))}</b> <span class="muted">@${esc(m.username)}</span></span>${facChip(m.faculty)}</li>`).join('')}</ul>
        <h3>Tambah teman</h3><div id="addBox">${friendPicker(g.members.map((m) => m.id))}</div>`;
    $('#cpCode', b).addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(g.invite_code);
        toast('Kode disalin.');
      } catch (e) {
        toast('Salin manual: ' + g.invite_code);
      }
    });
  };
  paint();
  modal({
    title: g.name,
    body: b,
    actions: [
      {
        label: 'Keluar grup',
        cls: 'paper',
        run: async () => {
          if (!(await confirmBox('Keluar dari grup ini?', 'Keluar'))) return false;
          await call('group_leave', { conv_id: id });
          S.active = null;
          await loadOverview(true);
          setTab('chat');
        },
      },
      {
        label: 'Tambahkan',
        cls: 'coral',
        run: async () => {
          const ids = $$('#addBox input:checked', b).map((i) => Number(i.value));
          if (!ids.length) throw new Error('Pilih teman dulu.');
          await call('group_add', { conv_id: id, user_ids: ids });
          await loadMsgs(id);
          paintMsgs(true);
          await loadOverview(true);
          renderChatPane();
          toast('Anggota ditambahkan.');
        },
      },
    ],
  });
}
