import { call } from '../api/api.js';
import { toast } from '../ui/toast.js';
import { $, esc, avHtml, facChip, interestChips, nick } from '../utils/helpers.js';
import { S } from '../utils/storage.js';

export function renderUserCard(user) {
  const id = Number(user.id);
  let actions = '';

  switch (user.friend_status) {
    case 'friends':
      actions = `
        <button type="button" class="btn sm"
          data-fa="chat" data-id="${id}">
          Chat
        </button>`;
      break;

    case 'sent':
      actions = `
        <button type="button" class="btn sm paper"
          data-fa="cancel" data-id="${id}">
          Batalkan
        </button>`;
      break;

    case 'received':
      actions = `
        <button type="button" class="btn sm sage"
          data-fa="accept" data-id="${id}">
          Terima
        </button>
        <button type="button" class="btn sm paper"
          data-fa="decline" data-id="${id}">
          Tolak
        </button>`;
      break;

    case 'self':
      actions = '';
      break;

    default:
      actions = `
        <button type="button" class="btn sm coral"
          data-fa="add" data-id="${id}">
          Tambah
        </button>`;
  }

  return `
    <li>
      <article class="ucard" data-uid="${id}">
        ${avHtml(user.avatar, '')}

        <div class="ub">
          <strong>${esc(nick(user))}</strong>

          <span class="un">
            @${esc(user.username || '')}
            · ${esc(user.angkatan || '')}
          </span>

          ${facChip(user.faculty)}

          ${
            user.badge_name
              ? `<span class="chip badge-chip">${esc(user.badge_name)}</span>`
              : ''
          }

          <span class="minat">
            ${interestChips(user.interests || [], 3)}
          </span>
        </div>

        <div class="ua">
          ${actions}
        </div>
      </article>
    </li>`;
}

function isSearching(filter) {
  return Boolean(
    String(filter.q || '').trim() ||
    filter.faculty ||
    filter.angkatan ||
    filter.interest ||
    String(filter.ukm || '').trim() ||
    String(filter.ksm || '').trim()
  );
}

export async function runSearch() {
  const sequence = Number(S.search.seq || 0) + 1;
  S.search.seq = sequence;

  const section = $('#resSec');
  const grid = $('#resGrid');
  const reset = $('#qreset');

  if (!section || !grid || !reset) return;

  const active = isSearching(S.search);

  section.hidden = !active;
  reset.hidden = !active;

  if (!active) {
    grid.innerHTML = '';
    return;
  }

  const filter = S.search;

  try {
    const result = await call('search_users', {
      q: String(filter.q || '').trim(),
      faculty: filter.faculty || '',
      angkatan: filter.angkatan || '',
      interest: filter.interest || '',
      ukm: String(filter.ukm || '').trim(),
      ksm: String(filter.ksm || '').trim(),
    });

    // Mencegah hasil pencarian lama menimpa hasil pencarian terbaru.
    if (sequence !== S.search.seq || !$('#resGrid')) return;

    const users = Array.isArray(result.users)
      ? result.users
      : [];

    grid.innerHTML = users.length
      ? users.map(renderUserCard).join('')
      : `
        <li class="empty">
          <h3>Belum ada hasil</h3>
          <p>Coba periksa ejaan atau longgarkan filter pencarian.</p>
        </li>`;

  } catch (error) {
    if (sequence === S.search.seq) {
      toast(error.message, true);
    }
  }
}

export async function loadSuggest() {
  try {
    const result = await call('suggest_users');

    const grid = $('#sugGrid');
    if (!grid) return;

    const users = Array.isArray(result.users)
      ? result.users
      : [];

    grid.innerHTML = users.length
      ? users.map((user) =>
          renderUserCard(
            Object.assign({}, user, {
              friend_status: 'none',
            })
          )
        ).join('')
      : `
        <li class="empty">
          <h3>Belum ada saran</h3>
          <p>Isi minat di profil atau ajak temanmu bergabung.</p>
        </li>`;

  } catch (error) {
    toast(error.message, true);
  }
}

export function bindFriendSearch() {
  const form = $('#sform');
  if (!form) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
  });

  let debounce = 0;

  const readFilters = () => {
    S.search.q = $('#q').value;
    S.search.faculty = $('#qf').value;
    S.search.angkatan = $('#qa').value;
    S.search.interest = $('#qi').value;
    S.search.ukm = $('#qu').value;
    S.search.ksm = $('#qk').value;

    clearTimeout(debounce);

    debounce = setTimeout(() => {
      runSearch();
    }, 250);
  };

  form.addEventListener('input', readFilters);
  form.addEventListener('change', readFilters);

  $('#qreset').addEventListener('click', () => {
    Object.assign(S.search, {
      q: '',
      faculty: '',
      angkatan: '',
      interest: '',
      ukm: '',
      ksm: '',
    });

    form.reset();
    runSearch();
  });

  runSearch();
  loadSuggest();
}