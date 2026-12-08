import { call } from '../api/api.js';
import { confirmBox } from '../ui/dialog.js';
import { modal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';
import { $, $$, avHtml, esc, facChip, need, nick, node } from '../utils/helpers.js';
import { S } from '../utils/storage.js';
import { loadMsgs, paintMsgs } from './message.js';

function friendPicker(excludeIds = []) {
  const excluded = new Set((excludeIds || []).map(Number));

  const friends = (
    S.friends && Array.isArray(S.friends.friends)
      ? S.friends.friends
      : []
  ).filter((friend) => !excluded.has(Number(friend.id)));

  if (!friends.length) {
    return '<p class="muted">Belum ada teman lain yang bisa dipilih.</p>';
  }

  return `<ul class="pick" aria-label="Pilih teman">
    ${friends
      .map(
        (friend) => `<li>
          <label>
            ${avHtml(friend.avatar, 'sm')}
            <span class="grow"><b>${esc(nick(friend))}</b> <span class="muted">@${esc(friend.username || '')}</span></span>
            ${facChip(friend.faculty)}
            <input type="checkbox" name="groupMember" value="${Number(friend.id)}">
          </label>
        </li>`,
      )
      .join('')}
  </ul>`;
}

function selectedMemberIds(container) {
  return $$('input[name="groupMember"]:checked', container)
    .map((input) => Number(input.value))
    .filter((id) => Number.isSafeInteger(id) && id > 0);
}

export function openNewGroup(handlers = {}) {
  const body = node(`<div class="group-form">
    <label class="field">
      <span>Nama grup</span>
      <input class="in" id="gName" maxlength="40" autocomplete="off" placeholder="mis. Geng Futsal Lintas Fakultas">
    </label>
    <label class="field">
      <span>Deskripsi (opsional)</span>
      <input class="in" id="gDesc" maxlength="120" autocomplete="off" placeholder="Tentang grup ini">
    </label>
    <p class="cap">Ajak teman (maksimal 49 orang)</p>
    ${friendPicker()}
  </div>`);

  modal({
    title: 'Grup baru',
    body,
    actions: [
      { label: 'Batal', cls: 'paper', run: () => {} },
      {
        label: 'Buat grup',
        cls: 'coral',
        run: async () => {
          const nameInput = $('#gName', body);
          const name = nameInput ? nameInput.value.trim() : '';

          need(name.length >= 3, 'Nama grup minimal 3 huruf.', nameInput);

          const memberIds = selectedMemberIds(body);

          need(
            memberIds.length <= 49,
            'Maksimal 49 teman dapat diajak saat membuat grup.',
          );

          const conversation = await call('group_create', {
            name,
            description: $('#gDesc', body).value.trim(),
            member_ids: memberIds,
          });

          if (typeof handlers.loadOverview === 'function') {
            await handlers.loadOverview(true);
          }

          if (typeof handlers.openConv === 'function') {
            await handlers.openConv(conversation.id);
          }
        },
      },
    ],
  });
}

export function openJoinGroup(handlers = {}) {
  const body = node(`<div>
    <label class="field">
      <span>Kode grup</span>
      <input class="in" id="jCode" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="6 karakter">
    </label>
    <p class="muted">Masukkan kode undangan yang dibagikan oleh anggota grup.</p>
  </div>`);

  modal({
    title: 'Gabung grup',
    body,
    actions: [
      { label: 'Batal', cls: 'paper', run: () => {} },
      {
        label: 'Gabung',
        cls: 'coral',
        run: async () => {
          const codeInput = $('#jCode', body);
          const code = codeInput ? codeInput.value.trim().toUpperCase() : '';

          need(
            /^[A-Z0-9]{6}$/.test(code),
            'Kode grup terdiri dari 6 huruf atau angka.',
            codeInput,
          );

          const conversation = await call('group_join', { code });

          if (typeof handlers.loadOverview === 'function') {
            await handlers.loadOverview(true);
          }

          if (typeof handlers.openConv === 'function') {
            await handlers.openConv(conversation.id);
          }
        },
      },
    ],
  });
}

export async function openGroupInfo(conversationId, handlers = {}) {
  const id = Number(conversationId);

  if (!Number.isSafeInteger(id) || id <= 0) return;

  let group;

  try {
    group = await call('group_info', { conv_id: id });
  } catch (error) {
    toast(error.message, true);
    return;
  }

  const body = node('<div class="group-info"></div>');

  const paint = () => {
    const members = Array.isArray(group.members) ? group.members : [];

    body.innerHTML = `${group.description ? `<p class="muted group-description">${esc(group.description)}</p>` : ''}
      <div class="code-box">
        <span class="muted">Kode undangan</span>
        <b>${esc(group.invite_code || '')}</b>
        <button type="button" class="btn sm paper flat" id="cpCode">Salin</button>
      </div>
      <h3>${members.length} anggota</h3>
      <ul class="group-members">
        ${members
          .map(
            (member) => `<li class="mem">
              ${avHtml(member.avatar, 'sm')}
              <span class="grow"><b>${esc(nick(member))}</b> <span class="muted">@${esc(member.username || '')}</span></span>
              ${facChip(member.faculty)}
            </li>`,
          )
          .join('')}
      </ul>
      <h3>Tambah teman</h3>
      <div id="addBox">${friendPicker(members.map((member) => member.id))}</div>`;

    const copyButton = $('#cpCode', body);

    if (copyButton) {
      copyButton.addEventListener('click', async () => {
        try {
          if (!navigator.clipboard || !navigator.clipboard.writeText) {
            throw new Error('Clipboard tidak tersedia.');
          }

          await navigator.clipboard.writeText(String(group.invite_code || ''));
          toast('Kode undangan disalin.');
        } catch (error) {
          toast(`Salin kode ini secara manual: ${group.invite_code || ''}`);
        }
      });
    }
  };

  paint();

  modal({
    title: group.name || 'Info grup',
    body,
    wide: true,
    actions: [
      {
        label: 'Keluar grup',
        cls: 'paper',
        run: async () => {
          const confirmed = await confirmBox(
            'Kamu yakin ingin keluar dari grup ini?',
            'Keluar',
          );

          if (!confirmed) return false;

          await call('group_leave', { conv_id: id });

          if (typeof handlers.loadOverview === 'function') {
            await handlers.loadOverview(true);
          }

          if (typeof handlers.closeConv === 'function') {
            handlers.closeConv();
          } else if (Number(S.active) === id) {
            S.active = null;
          }
        },
      },
      {
        label: 'Tambahkan',
        cls: 'coral',
        run: async () => {
          const addBox = $('#addBox', body);

          const memberIds = addBox
            ? selectedMemberIds(addBox)
            : [];

          if (!memberIds.length) {
            throw new Error('Pilih teman yang ingin ditambahkan terlebih dahulu.');
          }

          await call('group_add', {
            conv_id: id,
            user_ids: memberIds,
          });

          group = await call('group_info', { conv_id: id });
          paint();

          await loadMsgs(id);

          if (Number(S.active) === id) {
            paintMsgs(true);
          }

          if (typeof handlers.loadOverview === 'function') {
            await handlers.loadOverview(true);
          }

          if (typeof handlers.refreshChatPane === 'function') {
            handlers.refreshChatPane();
          }

          toast('Anggota berhasil ditambahkan.');
          return false;
        },
      },
    ],
  });
}