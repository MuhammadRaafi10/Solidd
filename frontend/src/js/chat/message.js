import { call } from '../api/api.js';
import { toast } from '../ui/toast.js';
import { ICON, interestLabel } from '../utils/constants.js';
import { $, avHtml, esc, nick } from '../utils/helpers.js';
import { dayKey, dayLabel, fmt, iso, parseWIB, timeOf } from '../utils/formatter.js';
import { S } from '../utils/storage.js';

export function msgState(conversationId) {
  const id = Number(conversationId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error('ID percakapan tidak valid.');
  }

  if (!S.msgs || typeof S.msgs !== 'object') {
    S.msgs = {};
  }

  return (
    S.msgs[id] ||
    (S.msgs[id] = {
      list: [],
      lastId: 0,
      hasMore: false,
      loaded: false,
    })
  );
}

function mergeMessageData(result) {
  if (result.users && typeof result.users === 'object') {
    Object.assign(S.users, result.users);
  }

  let plansChanged = false;

  (Array.isArray(result.plans) ? result.plans : []).forEach((plan) => {
    const previous = S.plans[plan.id];

    if (JSON.stringify(previous) !== JSON.stringify(plan)) {
      plansChanged = true;
    }

    S.plans[plan.id] = plan;
  });

  return plansChanged;
}

export async function loadMsgs(conversationId, older = false) {
  const id = Number(conversationId);
  const state = msgState(id);
  const payload = { conv_id: id };

  if (older) {
    payload.before_id = state.list.length
      ? state.list[0].id
      : 0;
  } else if (state.lastId > 0) {
    payload.after_id = state.lastId;
  }

  const result = await call('msg_list', payload);
  const plansChanged = mergeMessageData(result);

  const received = Array.isArray(result.messages)
    ? result.messages
    : [];

  if (older) {
    const existing = new Set(
      state.list.map((message) => Number(message.id)),
    );

    const previousMessages = received.filter(
      (message) => !existing.has(Number(message.id)),
    );

    state.list = previousMessages.concat(state.list);
    state.hasMore = Boolean(result.has_more);
  } else {
    const existing = new Set(
      state.list.map((message) => Number(message.id)),
    );

    received.forEach((message) => {
      if (!existing.has(Number(message.id))) {
        state.list.push(message);
        existing.add(Number(message.id));
      }
    });

    if (!state.loaded) {
      state.hasMore = Boolean(result.has_more);
    }

    state.loaded = true;
  }

  state.lastId = state.list.length
    ? Number(state.list[state.list.length - 1].id)
    : 0;

  return {
    count: received.length,
    plansChanged,
  };
}

function planCard(message) {
  const plan = S.plans[message.plan_id];

  if (!plan) {
    return '<li class="sys">Rencana ini sudah tidak tersedia.</li>';
  }

  const mapUrl =
    'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(plan.place_name || '');

  const goingNames = Array.isArray(plan.going_names)
    ? plan.going_names
    : [];

  const date = parseWIB(plan.starts_at);

  const dateText = fmt(date, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const mineGoing = plan.mine === 'going';
  const mineNo = plan.mine === 'no';

  return `<li class="plan-wrap">
    <article class="plan">
      <header class="plan-header"><span>Rencana ketemu</span><span>${esc(dayLabel(plan.starts_at))}</span></header>
      <div class="plan-body">
        <h3>${esc(plan.title || 'Rencana')}</h3>
        <p class="plan-line">${ICON.clock}<time datetime="${esc(iso(plan.starts_at))}">${esc(dateText)}, ${esc(timeOf(plan.starts_at))} WIB</time></p>
        <p class="plan-line">${ICON.pin}<span>${esc(plan.place_name || '')} · <a href="${esc(mapUrl)}" target="_blank" rel="noopener noreferrer">peta</a></span></p>
        ${plan.note ? `<p class="muted">${esc(plan.note)}</p>` : ''}
      </div>
      <footer class="plan-actions">
        <button type="button" class="btn sm rsvp ${mineGoing ? 'on' : 'paper'}" data-act="rsvp" data-plan="${Number(plan.id)}" data-status="going">Ikut (${Number(plan.going || 0)})</button>
        <button type="button" class="btn sm rsvp no ${mineNo ? 'on' : 'paper'}" data-act="rsvp" data-plan="${Number(plan.id)}" data-status="no">Tidak bisa (${Number(plan.no || 0)})</button>
        ${goingNames.length ? `<p class="who-go">Ikut: ${esc(goingNames.join(', '))}${Number(plan.going || 0) > goingNames.length ? ' dan lainnya' : ''}</p>` : ''}
      </footer>
    </article>
  </li>`;
}

function openersFor(other) {
  const mine =
    S.me && Array.isArray(S.me.interests)
      ? S.me.interests
      : [];

  const common = (
    other && Array.isArray(other.interests)
      ? other.interests
      : []
  ).filter((item) => mine.includes(item));

  const suggestions = [];

  if (common.length) {
    suggestions.push(
      `Eh, kamu suka ${interestLabel(common[0]).toLowerCase()} juga ya? Biasanya di mana?`,
    );
  }

  if (
    other &&
    other.faculty &&
    S.me &&
    other.faculty !== S.me.faculty
  ) {
    suggestions.push(
      `Anak ${other.faculty} ya? Lagi sibuk apa semester ini?`,
    );
  }

  suggestions.push(
    `Halo, aku ${nick(S.me)} dari ${(S.me && S.me.faculty) || 'UPNVJ'}. Boleh kenalan?`,
  );

  suggestions.push(
    'Besok ada kelas apa aja? Siapa tahu bisa ngopi bareng.',
  );

  return suggestions.slice(0, 3);
}

function openersHtml(other) {
  const buttons = openersFor(other)
    .map(
      (text) => `<button type="button" class="opt" data-opener="${esc(text)}">${esc(text)}</button>`,
    )
    .join('');

  return `<li class="openers">
    <p class="muted">Belum ada pesan. Pilih pembuka atau tulis pesan sendiri.</p>
    <div class="opt-row">${buttons}</div>
  </li>`;
}

export function paintMsgs(stick = false) {
  const box = $('#msgs');

  const conversation = (Array.isArray(S.convs) ? S.convs : []).find(
    (item) => Number(item.id) === Number(S.active),
  );

  if (!box || !conversation) return;

  const state = msgState(conversation.id);

  const nearBottom =
    box.scrollHeight - box.scrollTop - box.clientHeight < 90;

  let html = state.hasMore
    ? '<li class="more-btn"><button type="button" class="btn sm paper flat" data-act="older">Muat pesan lama</button></li>'
    : '';

  if (!state.loaded && !state.list.length) {
    html += '<li class="sys">Memuat pesan...</li>';
  } else if (state.loaded && !state.list.length) {
    html +=
      conversation.type === 'dm' && conversation.other
        ? openersHtml(conversation.other)
        : '<li class="sys">Belum ada pesan. Sapa duluan.</li>';
  }

  let currentDay = '';
  let previousMessage = null;

  state.list.forEach((message) => {
    const key = dayKey(message.created_at);

    if (key !== currentDay) {
      html += `<li class="day-sep"><time datetime="${esc(key)}">${esc(dayLabel(message.created_at))}</time></li>`;
      currentDay = key;
      previousMessage = null;
    }

    if (message.kind === 'plan') {
      html += planCard(message);
      previousMessage = null;
      return;
    }

    if (message.kind === 'system') {
      html += `<li class="sys">${esc(message.body)}</li>`;
      previousMessage = null;
      return;
    }

    const mine =
      Number(message.user_id) === Number(S.me && S.me.id);

    const firstInRun =
      !previousMessage ||
      Number(previousMessage.user_id) !== Number(message.user_id);

    const sender = S.users[message.user_id] || {};

    const senderName =
      !mine && firstInRun && conversation.type === 'group'
        ? `<span class="who">${esc(nick(sender))}</span>`
        : '';

    const avatar = mine ? '' : avHtml(sender.avatar, 'sm');

    html += `<li class="m ${mine ? 'me' : ''} ${firstInRun ? 'first' : 'cont'}">
      ${avatar}
      <p class="bub">${senderName}${esc(message.body)}
        <time class="ts" datetime="${esc(iso(message.created_at))}">${esc(timeOf(message.created_at))}</time>
      </p>
    </li>`;

    previousMessage = message;
  });

  box.innerHTML = html;

  if (stick || nearBottom) {
    box.scrollTop = box.scrollHeight;
  }
}

async function updateRsvp(planId, status) {
  try {
    const plan = S.plans[planId];

    const nextStatus =
      plan && plan.mine === status
        ? 'none'
        : status;

    const updated = await call('plan_rsvp', {
      plan_id: planId,
      status: nextStatus,
    });

    S.plans[planId] = Object.assign(
      S.plans[planId] || {},
      updated,
    );

    if (S.tab === 'chat') {
      paintMsgs(false);
    }

    if (S.sched && typeof S.sched.repaint === 'function') {
      S.sched.repaint();
    }
  } catch (error) {
    toast(error.message, true);
  }
}

export async function onMsgClick(event) {
  const target = event.target instanceof Element
    ? event.target
    : null;

  if (!target) return;

  const opener = target.closest('[data-opener]');

  if (opener) {
    const textarea = $('#msgIn');

    if (textarea) {
      textarea.value = opener.dataset.opener || '';
      textarea.focus();
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }

    return;
  }

  const button = target.closest('[data-act]');

  if (!button) return;

  if (button.dataset.act === 'older') {
    const id = Number(S.active);
    const messagesBox = $('#msgs');

    if (!id || !messagesBox) return;

    const previousHeight = messagesBox.scrollHeight;

    button.disabled = true;

    try {
      await loadMsgs(id, true);
      paintMsgs(false);

      const updatedBox = $('#msgs');

      if (updatedBox) {
        updatedBox.scrollTop = updatedBox.scrollHeight - previousHeight;
      }
    } catch (error) {
      toast(error.message, true);
    } finally {
      if (button.isConnected) {
        button.disabled = false;
      }
    }

    return;
  }

  if (button.dataset.act === 'rsvp') {
    const planId = Number(button.dataset.plan);
    const status = button.dataset.status;

    if (
      Number.isSafeInteger(planId) &&
      planId > 0 &&
      ['going', 'no'].includes(status)
    ) {
      await updateRsvp(planId, status);
    }
  }
}

export async function sendMsg(event, afterSend) {
  event.preventDefault();

  const form = event.currentTarget;

  const textarea = $('#msgIn', form);
  const submitButton = $('button[type="submit"]', form);

  const id = Number(S.active);
  const body = textarea ? textarea.value.trim() : '';

  if (!body || !Number.isSafeInteger(id) || id <= 0) {
    return;
  }

  if (submitButton) {
    submitButton.disabled = true;
  }

  try {
    await call('msg_send', {
      conv_id: id,
      body,
    });

    if (textarea) {
      textarea.value = '';
      textarea.style.height = 'auto';
    }

    try {
      await loadMsgs(id);

      if (Number(S.active) === id) {
        paintMsgs(true);
      }
    } catch (refreshError) {
      toast(
        'Pesan terkirim, tetapi daftar pesan belum berhasil diperbarui.',
        true,
      );
    }

    if (typeof afterSend === 'function') {
      Promise.resolve(afterSend()).catch(() => {});
    }
  } catch (error) {
    if (textarea) {
      textarea.value = body;
      textarea.focus();
    }

    toast(error.message, true);
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
    }
  }
}

// Dipanggil oleh pengelola polling aplikasi agar pembaruan Chat tidak membuat timer ganda.
export async function pollChat(afterChange) {
  if (
    document.hidden ||
    !S.me ||
    S.tab !== 'chat' ||
    !S.active ||
    S.room
  ) {
    return false;
  }

  const id = Number(S.active);
  const state = msgState(id);

  if (!state.loaded) return false;

  try {
    const result = await call('msg_list', {
      conv_id: id,
      after_id: state.lastId,
    });

    const plansChanged = mergeMessageData(result);

    const existing = new Set(
      state.list.map((message) => Number(message.id)),
    );

    let messagesChanged = false;

    (Array.isArray(result.messages) ? result.messages : []).forEach(
      (message) => {
        if (!existing.has(Number(message.id))) {
          state.list.push(message);
          existing.add(Number(message.id));
          messagesChanged = true;
        }
      },
    );

    state.lastId = state.list.length
      ? Number(state.list[state.list.length - 1].id)
      : 0;

    const changed = messagesChanged || plansChanged;

    if (changed && Number(S.active) === id) {
      paintMsgs(false);

      if (typeof afterChange === 'function') {
        await afterChange();
      }
    }

    return changed;
  } catch (error) {
    // Polling berikutnya akan mencoba kembali tanpa mengganggu pengguna.
    return false;
  }
}