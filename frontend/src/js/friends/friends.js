import { call } from '../api/api.js';
import { viewUser } from '../profile/profile.js';
import { toast } from '../ui/toast.js';
import { FACULTIES, INTERESTS, ICON } from '../utils/constants.js';
import { $, esc, nick } from '../utils/helpers.js';
import { S } from '../utils/storage.js';

import { friendAct } from './request.js';

import {
  bindFriendSearch,
  loadSuggest,
  renderUserCard,
  runSearch,
} from './search.js';

import {
  bellMenuHtml,
  loadNotif,
  onBellClick,
  toggleBell,
} from '../notification/notification.js';

function paintFriendCount() {
  const count = $('#frCount');

  if (count) {
    count.textContent = String(
      (S.friends.friends || []).length
    );
  }

  const badge = $('#bFr');

  if (badge) {
    badge.hidden = !S.incomingCount;

    badge.textContent =
      S.incomingCount > 99
        ? '99+'
        : String(S.incomingCount || '');
  }
}

export async function loadFriends(quiet = false) {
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

    paintFriendCount();

    return S.friends;

  } catch (error) {
    if (!quiet) {
      toast(error.message, true);
    }

    throw error;
  }
}

export async function openDM(userId) {
  const id = Number(userId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    toast('Teman yang dipilih tidak valid.', true);
    return null;
  }

  try {
    const conversation = await call('dm_open', {
      user_id: id,
    });

    const overview = await call('overview');

    S.convs = Array.isArray(overview.convs)
      ? overview.convs
      : [];

    S.incomingCount = Number(overview.incoming || 0);

    S.notif.unseen = Number(
      overview.notif_unseen || 0
    );

    S.active = Number(conversation.id);

    // Modul Chat diisi pada branch feat/chat.
    const chatModule = await import('../chat/chat.js');

    await chatModule.openConv(conversation.id);

    return conversation;

  } catch (error) {
    toast(error.message, true);
    return null;
  }
}

async function onUserCardClick(event) {
  const target =
    event.target instanceof Element
      ? event.target
      : null;

  if (!target) return;

  const actionButton = target.closest('[data-fa]');

  if (actionButton) {
    event.preventDefault();
    event.stopPropagation();

    const id = Number(actionButton.dataset.id);
    const action = actionButton.dataset.fa;

    if (!Number.isSafeInteger(id) || id <= 0) {
      return;
    }

    if (action === 'chat') {
      await openDM(id);
      return;
    }

    const success = await friendAct(action, id);

    if (!success) return;

    await loadFriends(true).catch(() => {});
    paintFriendCount();

    if (S.tab === 'friends') {
      await Promise.all([
        runSearch(),
        loadSuggest(),
      ]);

      const menu = $('#bellMenu');

      if (menu && !menu.hidden) {
        await loadNotif(6).catch(() => {});
        menu.innerHTML = bellMenuHtml();
      }

    } else if (S.tab === 'myfriends') {
      renderMyFriendsTab();
    }

    return;
  }

  const card = target.closest('.ucard[data-uid]');

  if (card) {
    const id = Number(card.dataset.uid);

    if (Number.isSafeInteger(id) && id > 0) {
      viewUser(id);
    }
  }
}

export function renderFriendsTab() {
  const filter = S.search;

  const currentYear = new Date().getFullYear();
  const years = [];

  for (
    let year = currentYear;
    year >= currentYear - 8;
    year -= 1
  ) {
    years.push(year);
  }

  const facultyOptions = FACULTIES.map((faculty) => `
    <option
      value="${esc(faculty.code)}"
      ${filter.faculty === faculty.code ? 'selected' : ''}
    >
      ${esc(faculty.code)}
    </option>
  `).join('');

  const interestOptions = INTERESTS.map((interest) => `
    <option
      value="${esc(interest.code)}"
      ${filter.interest === interest.code ? 'selected' : ''}
    >
      ${esc(interest.label)}
    </option>
  `).join('');

  const yearOptions = years.map((year) => `
    <option
      value="${year}"
      ${String(filter.angkatan) === String(year) ? 'selected' : ''}
    >
      ${year}
    </option>
  `).join('');

  $('#content').innerHTML = `
    <section class="page">
      <div class="page-in">

        <header class="page-head">
          <div>
            <h1>Teman</h1>
            <p>
              Cari pakai ID atau nama, lalu saring
              sesuai yang kamu cari.
            </p>
          </div>

          <div class="head-tools">

            <button
              class="btn paper"
              type="button"
              id="seeFriends"
            >
              ${ICON.people}
              Lihat Teman
              <span class="chip" id="frCount">
                ${(S.friends.friends || []).length}
              </span>
            </button>

            <div class="bell-wrap">

              <button
                class="icon-btn"
                id="bell"
                type="button"
                aria-label="Notifikasi"
                aria-haspopup="true"
                aria-expanded="false"
              >
                ${ICON.bell}
                <span class="badge" id="bellN" hidden></span>
              </button>

              <div
                class="bell-menu"
                id="bellMenu"
                hidden
              ></div>

            </div>
          </div>
        </header>

        <form
          class="searchbar"
          role="search"
          id="sform"
        >

          <label class="field search-query">
            <span>Cari nama atau ID</span>

            <input
              class="in"
              id="q"
              type="search"
              aria-label="Cari ID atau nama"
              placeholder="Misalnya: rina atau rina_23"
              value="${esc(filter.q)}"
              autocomplete="off"
            >
          </label>

          <div class="filters">

            <label class="field">
              <span>Fakultas</span>
              <select class="in" id="qf">
                <option value="">Semua fakultas</option>
                ${facultyOptions}
              </select>
            </label>

            <label class="field">
              <span>Angkatan</span>
              <select class="in" id="qa">
                <option value="">Semua angkatan</option>
                ${yearOptions}
              </select>
            </label>

            <label class="field">
              <span>Minat</span>
              <select class="in" id="qi">
                <option value="">Semua minat</option>
                ${interestOptions}
              </select>
            </label>

            <label class="field">
              <span>UKM</span>
              <input
                class="in"
                id="qu"
                maxlength="60"
                placeholder="Nama UKM"
                value="${esc(filter.ukm)}"
              >
            </label>

            <label class="field">
              <span>KSM</span>
              <input
                class="in"
                id="qk"
                maxlength="60"
                placeholder="Nama KSM"
                value="${esc(filter.ksm)}"
              >
            </label>

          </div>

          <button
            class="btn sm paper"
            type="button"
            id="qreset"
            hidden
          >
            Reset pencarian
          </button>

        </form>

        <section id="resSec" hidden>
          <h2 class="sec-title" id="resTitle">
            Hasil pencarian
          </h2>

          <ul class="grid" id="resGrid"></ul>
        </section>

        <section aria-labelledby="sugTitle">
          <h2 class="sec-title" id="sugTitle">
            Disarankan buatmu
          </h2>

          <p class="hint">
            Diurutkan dari minat yang sama,
            lalu fakultas yang berbeda.
          </p>

          <ul class="grid" id="sugGrid"></ul>
        </section>

      </div>
    </section>
  `;

  const content = $('#content');

  content.onclick = onUserCardClick;

  $('#seeFriends').addEventListener('click', () => {
    const button = $('.nav-btn[data-tab="friends"]');

    S.tab = 'myfriends';

    if (button) {
      button.click();
    } else {
      renderMyFriendsTab();
    }
  });

  $('#bell').addEventListener('click', toggleBell);

  $('#bellMenu').onclick = onBellClick;

  bindFriendSearch();

  paintFriendCount();

  loadNotif(6).catch(() => {});
  loadFriends(true).catch(() => {});
}

export function renderMyFriendsTab() {
  $('#content').innerHTML = `
    <section class="page">
      <div class="page-in">

        <header class="page-head back-head">

          <button
            class="icon-btn"
            id="mfBack"
            type="button"
            aria-label="Kembali ke Teman"
            title="Kembali"
          >
            ${ICON.back}
          </button>

          <div>
            <h1>Teman kamu</h1>
            <p>
              <span id="mfCount">
                ${(S.friends.friends || []).length}
              </span>
              orang di daftar temanmu.
            </p>
          </div>

        </header>

        <ul class="grid" id="frGrid"></ul>

      </div>
    </section>
  `;

  $('#mfBack').addEventListener('click', () => {
    const button = $('.nav-btn[data-tab="friends"]');

    if (button) {
      button.click();
    } else {
      renderFriendsTab();
    }
  });

  $('#content').onclick = onUserCardClick;

  const paint = () => {
    const friends = S.friends.friends || [];

    const count = $('#mfCount');
    const grid = $('#frGrid');

    if (!count || !grid) return;

    count.textContent = String(friends.length);

    grid.innerHTML = friends.length
      ? friends.map((user) =>
          renderUserCard(
            Object.assign({}, user, {
              friend_status: 'friends',
            })
          )
        ).join('')
      : `
        <li class="empty">
          <h3>Belum ada teman</h3>
          <p>
            Cari lewat kolom pencarian di halaman Teman.
          </p>
        </li>`;
  };

  paint();

  loadFriends(true)
    .then(paint)
    .catch((error) => toast(error.message, true));
}