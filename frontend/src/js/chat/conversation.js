import { call } from '../api/api.js';
import { $, avHtml, esc, nick } from '../utils/helpers.js';
import { shortStamp } from '../utils/formatter.js';
import { S } from '../utils/storage.js';

function normalized(value) {
  return String(value == null ? '' : value).trim().toLocaleLowerCase('id-ID');
}

function matchesFriend(user, query) {
  if (!user) return false;

  const q = normalized(query);

  if (!q) return true;

  return [user.name, user.nickname, user.username].some((value) =>
    normalized(value).includes(q),
  );
}

function conversationPreview(conversation) {
  const last = conversation.last;

  if (!last) return 'Belum ada pesan';

  if (last.kind === 'plan') {
    return `Rencana: ${last.body || ''}`;
  }

  const mine = Number(last.user_id) === Number(S.me && S.me.id);

  const prefix = mine
    ? 'Kamu: '
    : conversation.type === 'group' && last.nick
      ? `${last.nick}: `
      : '';

  return prefix + String(last.body || '');
}

export function paintConvList(handlers = {}) {
  const box = $('#convList');

  if (!box) return;

  const conversations = Array.isArray(S.convs) ? S.convs : [];

  const friends =
    S.friends && Array.isArray(S.friends.friends)
      ? S.friends.friends
      : [];

  const query = String(S.convQ || '').trim();
  const normalizedQuery = normalized(query);

  // Pencarian pada daftar Chat hanya mencari teman/DM, bukan nama grup.
  const visibleConversations = normalizedQuery
    ? conversations.filter(
        (conversation) =>
          conversation.type === 'dm' &&
          matchesFriend(conversation.other, normalizedQuery),
      )
    : conversations;

  const chattedIds = new Set(
    conversations
      .filter(
        (conversation) => conversation.type === 'dm' && conversation.other,
      )
      .map((conversation) => Number(conversation.other.id)),
  );

  const friendHits = friends.filter(
    (friend) =>
      !chattedIds.has(Number(friend.id)) &&
      (!normalizedQuery || matchesFriend(friend, normalizedQuery)),
  );

  if (!conversations.length && !friends.length) {
    box.innerHTML = `<div class="empty">
      <h2>Belum ada obrolan</h2>
      <p>Tambah teman dulu, atau buat grup dan ajak temanmu.</p>
      <button class="btn coral" type="button" data-go-friends> Cari teman </button>
    </div>`;
  } else if (!visibleConversations.length && !friendHits.length) {
    box.innerHTML = `<div class="empty"><p>Tidak ada teman atau chat yang cocok dengan "${esc(query)}".</p></div>`;
  } else {
    const conversationRows = visibleConversations
      .map((conversation) => {
        const isGroup = conversation.type === 'group';

        const avatar = isGroup
          ? `<div class="av group">${esc((conversation.name || '?').trim().slice(0, 2).toUpperCase())}</div>`
          : avHtml(conversation.avatar, '');

        const stamp = shortStamp(
          conversation.last
            ? conversation.last.created_at
            : conversation.created_at,
        );

        const unread = Number(conversation.unread || 0);

        return `<li>
          <button type="button" class="conv ${Number(conversation.id) === Number(S.active) ? 'on' : ''}"
            data-conversation-id="${Number(conversation.id)}">
            ${avatar}
            <span class="meta">
              <span class="top">
                <span class="nm">${esc(conversation.name || 'Obrolan')}</span>
                <time class="tm">${esc(stamp)}</time>
              </span>
              <span class="pv">
                <span>${esc(conversationPreview(conversation))}</span>
                ${unread ? `<span class="badge">${unread > 99 ? '99+' : unread}</span>` : ''}
              </span>
            </span>
          </button>
        </li>`;
      })
      .join('');

    const friendRows = friendHits.length
      ? `<section class="friend-hits">
          <h2 class="list-sub">Teman, belum ada chat</h2>
          <ul>${friendHits
            .map(
              (friend) => `<li>
                <button type="button" class="conv" data-friend-id="${Number(friend.id)}">
                  ${avHtml(friend.avatar, '')}
                  <span class="meta">
                    <span class="top"><span class="nm">${esc(nick(friend))}</span></span>
                    <span class="pv"><span>${esc(friend.faculty || '')} · @${esc(friend.username || '')}</span></span>
                  </span>
                </button>
              </li>`,
            )
            .join('')}</ul>
        </section>`
      : '';

    box.innerHTML = `${conversationRows ? `<ul>${conversationRows}</ul>` : ''}${friendRows}`;
  }

  // Handler didelegasikan pada kontainer agar tidak membuat listener ganda.
  box.onclick = (event) => {
    const target = event.target instanceof Element ? event.target : null;

    if (!target) return;

    const conversationButton = target.closest('[data-conversation-id]');

    if (conversationButton && box.contains(conversationButton)) {
      const id = Number(conversationButton.dataset.conversationId);

      if (
        Number.isSafeInteger(id) &&
        id > 0 &&
        typeof handlers.openConv === 'function'
      ) {
        handlers.openConv(id);
      }

      return;
    }

    const friendButton = target.closest('[data-friend-id]');

    if (friendButton && box.contains(friendButton)) {
      const id = Number(friendButton.dataset.friendId);

      if (
        Number.isSafeInteger(id) &&
        id > 0 &&
        typeof handlers.openDM === 'function'
      ) {
        handlers.openDM(id);
      }

      return;
    }

    if (
      target.closest('[data-go-friends]') &&
      typeof handlers.goFriends === 'function'
    ) {
      handlers.goFriends();
    }
  };
}

export async function openDirectMessage(userId, handlers = {}) {
  const id = Number(userId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error('Teman yang dipilih tidak valid.');
  }

  const conversation = await call('dm_open', { user_id: id });

  if (typeof handlers.loadOverview === 'function') {
    await handlers.loadOverview(true);
  }

  if (typeof handlers.openConv === 'function') {
    await handlers.openConv(conversation.id);
  }

  return conversation;
}