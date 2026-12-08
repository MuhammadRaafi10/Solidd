import { API, call } from '../api/api.js';
import { forceLogin } from '../auth/auth.js';
import { need } from '../auth/validator.js';
import { openDM } from '../friends/friends.js';
import { friendAct } from '../friends/request.js';
import { Avatar as A } from './avatar.js';
import { badgeHtml } from './badge.js';
import { modal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';
import { FACULTIES, ICON, INTERESTS, INTEREST_MAX } from '../utils/constants.js';
import { $, $$, esc, facChip, interestChips, nick, node } from '../utils/helpers.js';
import { S } from '../utils/storage.js';

export function orgHtml(u) {
  const rows = [
    ['UKM', u.ukm],
    ['KSM', u.ksm],
    ['Ormawa', u.ormawa],
  ].filter((r) => r[1]);
  if (!rows.length) return '';
  return `<dl class="org">${rows.map((r) => `<dt>${r[0]}</dt><dd>${r[1].split(',').map((x) => `<span class="chip">${esc(x.trim())}</span>`).join(' ')}</dd>`).join('')}</dl>`;
}

export async function viewUser(id) {
  let u;
  try {
    u = await call('user_get', { user_id: id });
  } catch (e) {
    return toast(e.message, true);
  }
  const vis = u.friend_status === 'friends' || u.friend_status === 'self';
  const b = node(`<article class="vprof">
      <div class="vp-top"><div class="av lg">${A.svg(u.avatar, { head: true })}</div>
        <div><h3>${esc(nick(u))}</h3>
          <p class="muted">${esc(u.name)} · @${esc(u.username)}</p>
          <p>${facChip(u.faculty)} <span class="chip">Angkatan ${esc(u.angkatan)}</span></p>
          ${u.bio ? `<p>${esc(u.bio)}</p>` : ''}</div></div>
      ${badgeHtml(u.badge, u.friend_status === 'self')}
      <div class="vp-rest">${u.interests && u.interests.length ? `<p class="minat">${interestChips(u.interests)}</p>` : ''}
        ${orgHtml(u)}
        ${vis ? `<dl><dt>Roblox</dt><dd>${esc(u.roblox || '-')}</dd><dt>Instagram</dt><dd>${u.instagram ? '@' + esc(u.instagram) : '-'}</dd></dl>` : '<p class="muted">Roblox dan Instagram baru kelihatan setelah berteman.</p>'}
      </div></article>`);
  const actions = [];
  if (u.friend_status === 'none')
    actions.push({
      label: 'Tambah teman',
      cls: 'coral',
      run: async () => {
        await friendAct('add', u.id);
      },
    });
  if (u.friend_status === 'sent')
    actions.push({
      label: 'Batalkan permintaan',
      cls: 'paper',
      run: async () => {
        await friendAct('cancel', u.id);
      },
    });
  if (u.friend_status === 'received') {
    actions.push({
      label: 'Tolak',
      cls: 'paper',
      run: async () => {
        await friendAct('decline', u.id);
      },
    });
    actions.push({
      label: 'Terima',
      cls: 'sage',
      run: async () => {
        await friendAct('accept', u.id);
      },
    });
  }
  if (u.friend_status === 'friends') {
    actions.push({
      label: 'Hapus teman',
      cls: 'paper',
      run: async () => {
        await friendAct('remove', u.id);
      },
    });
    actions.push({
      label: 'Kirim chat',
      cls: 'coral',
      run: async () => {
        await openDM(u.id);
      },
    });
  }
  modal({
    title: 'Profil',
    body: b,
    actions: actions.length ? actions : null,
  });
}

/* profile */
export function renderProfileTab() {
  const u = S.me;
  const val = (k) => esc(u[k] || '');
  $('#content').innerHTML = `<section class="page"><div class="page-in">
      <header class="page-head"><div><h1>Profil</h1>
        <p>Begini kamu kelihatan di mata temen-temenmu.</p></div></header>
      <div class="prof">
        <div class="prof-side"><div class="av xl">${A.svg(u.avatar, { head: true })}</div>
          <div><h2 id="profNick">${esc(nick(u))}</h2><p class="muted">@${esc(u.username)}</p></div>
          ${badgeHtml(u.badge)}
          <button class="btn coral" id="editAv">Ubah avatar</button></div>
        <form class="card" id="profForm" novalidate>
          <div class="card-head"><h2>Data diri</h2>
            <button class="icon-btn" type="button" id="editBtn" title="Edit profil" aria-label="Edit profil">${ICON.edit}</button></div>
          <fieldset id="profFields" disabled>
          <div class="row"><label class="field"><span>Nama panggilan</span><input class="in" name="nickname" maxlength="20" value="${val('nickname')}"></label>
            <label class="field"><span>Nama lengkap</span><input class="in" name="name" maxlength="60" value="${val('name')}"></label></div>
          <div class="row"><label class="field"><span>Nickname Roblox</span><input class="in" name="roblox" maxlength="40" value="${val('roblox')}"></label>
            <label class="field"><span>Instagram</span><input class="in" name="instagram" maxlength="30" placeholder="tanpa @" value="${val('instagram')}"></label></div>
          <p class="hint">Roblox dan Instagram cuma kelihatan oleh teman yang sudah kamu terima.</p>
          <div class="row"><label class="field"><span>Fakultas</span><select class="in" name="faculty">${FACULTIES.map((f) => `<option value="${f.code}" ${f.code === u.faculty ? 'selected' : ''}>${esc(f.code)} · ${esc(f.name)}</option>`).join('')}</select></label>
            <label class="field"><span>Angkatan</span><input class="in" name="angkatan" type="number" min="2000" max="2100" value="${val('angkatan')}"></label></div>
          <div class="row three"><label class="field"><span>UKM</span><input class="in" name="ukm" maxlength="300" placeholder="pisahkan dengan koma" value="${val('ukm')}"></label>
            <label class="field"><span>KSM</span><input class="in" name="ksm" maxlength="300" placeholder="pisahkan dengan koma" value="${val('ksm')}"></label>
            <label class="field"><span>Ormawa</span><input class="in" name="ormawa" maxlength="300" placeholder="pisahkan dengan koma" value="${val('ormawa')}"></label></div>
          <label class="field"><span>Bio singkat</span><textarea class="in" name="bio" maxlength="160" rows="2" placeholder="mis. suka futsal, lagi cari temen belajar statistik">${val('bio')}</textarea></label>
          <fieldset class="minat-set" id="minatSet"><legend>Minat (maksimal ${INTEREST_MAX})</legend>
            <div class="opt-row">${INTERESTS.map((i) => `<label class="opt-check"><input type="checkbox" name="interests" value="${i.code}" ${(u.interests || []).includes(i.code) ? 'checked' : ''}><span>${esc(i.label)}</span></label>`).join('')}</div>
          </fieldset></fieldset>
          <p class="err" id="profErr" role="alert"></p>
          <div class="btn-row"><button class="btn coral" type="submit" id="saveBtn" hidden>Simpan</button>
            <button class="btn paper" type="button" id="cancelBtn" hidden>Batal</button>
            <button class="btn paper" type="button" id="logout">Keluar</button></div>
        </form></div>
      <aside class="teaser">${ICON.cube}<div><h2>Map kampus</h2>
        <p>Ketemu pakai avatarmu di Map kampus, atau buka Map khusus grup lewat ikon peta di dalam chat.</p></div></aside>
    </div></section>`;
  $('#editAv').addEventListener('click', openAvatarEditor);
  // Isian terkunci sampai ikon edit ditekan, jadi tidak ada yang berubah karena salah pencet.
  const setEdit = (on) => {
    $('#profFields').disabled = !on;
    $('#saveBtn').hidden = !on;
    $('#cancelBtn').hidden = !on;
    $('#editBtn').hidden = on;
    $('#logout').hidden = on;
    if (on) $('#profForm').elements.nickname.focus();
  };
  $('#editBtn').addEventListener('click', () => setEdit(true));
  $('#cancelBtn').addEventListener('click', renderProfileTab);
  call('me')
    .then((r) => {
      S.me = r.user;
      const box = $('#badgeBox');
      if (box) box.outerHTML = badgeHtml(r.user.badge);
    })
    .catch(() => {});
  $('#logout').addEventListener('click', async () => {
    try {
      await API.call('logout');
    } catch (e) {
      /* session may be gone already */
    }
    forceLogin();
  });
  $('#profForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#profErr');
    err.textContent = '';
    const data = Object.fromEntries(new FormData(e.target).entries());
    data.interests = $$('input[name=interests]:checked', e.target).map((i) => i.value);
    try {
      const f = e.target.elements;
      need(
        data.interests.length <= INTEREST_MAX,
        `Pilih maksimal ${INTEREST_MAX} minat.`,
        $('#minatSet input'),
      );
      need(data.nickname.trim().length >= 2, 'Nama panggilan minimal 2 huruf.', f.nickname);
      need(data.name.trim().length >= 2, 'Nama lengkap minimal 2 huruf.', f.name);
      need(
        data.instagram === '' ||
          /^[A-Za-z0-9_.]{1,30}$/.test(data.instagram.trim().replace(/^@/, '')),
        'Username Instagram tidak valid.',
        f.instagram,
      );
      const r = await call('profile_update', data);
      S.me = r.user;
      toast('Profil tersimpan.');
      renderProfileTab();
    } catch (ex) {
      err.textContent = ex.message;
    }
  });
}

export function openAvatarEditor() {
  const cfg = A.clampCfg(S.me.avatar);
  const b = node(
    '<div class="ed"><div class="ed-prev"><div class="av" id="edPrev"></div><button class="btn sm paper" id="edRand">Acak</button></div><div class="ed-opts" id="edOpts"></div></div>',
  );
  const swatchRow = (key, title, colors) =>
    `<div><h3>${title}</h3>
        <div class="opt-row">${colors.map((c, i) => `<button type="button" class="sw ${cfg[key] === i ? 'on' : ''}" aria-pressed="${cfg[key] === i}" style="background:${c}" data-k="${key}" data-v="${i}" aria-label="${title} ${i + 1}"></button>`).join('')}</div></div>`;
  const optRow = (key, title, names) =>
    `<div><h3>${title}</h3>
        <div class="opt-row">${names.map((n, i) => `<button type="button" class="opt ${cfg[key] === i ? 'on' : ''}" aria-pressed="${cfg[key] === i}" data-k="${key}" data-v="${i}">${n}</button>`).join('')}</div></div>`;
  const paint = () => {
    $('#edPrev', b).innerHTML = A.svg(cfg);
    $('#edOpts', b).innerHTML =
      swatchRow('skin', 'Warna kulit', A.SKINS) +
      optRow('hairStyle', 'Rambut', A.OPTIONS.hairStyle) +
      swatchRow('hairColor', 'Warna rambut', A.HAIR_COLORS) +
      optRow('face', 'Ekspresi', A.OPTIONS.face) +
      optRow('outfit', 'Baju', A.OPTIONS.outfit) +
      swatchRow('outfitColor', 'Warna baju', A.CLOTH_COLORS) +
      swatchRow('pants', 'Celana', A.PANTS) +
      optRow('acc', 'Aksesori', A.OPTIONS.acc);
  };
  paint();
  b.addEventListener('click', (e) => {
    const t = e.target.closest('[data-k]');
    if (t) {
      cfg[t.dataset.k] = Number(t.dataset.v);
      paint();
    }
  });
  $('#edRand', b).addEventListener('click', () => {
    Object.assign(cfg, A.random());
    paint();
  });
  modal({
    title: 'Avatar',
    body: b,
    wide: true,
    actions: [
      { label: 'Batal', cls: 'paper', run: () => {} },
      {
        label: 'Simpan avatar',
        cls: 'coral',
        run: async () => {
          const r = await call('profile_update', { avatar: cfg });
          S.me = r.user;
          if (S.tab === 'me') renderProfileTab();
          toast('Avatar tersimpan.');
        },
      },
    ],
  });
}
