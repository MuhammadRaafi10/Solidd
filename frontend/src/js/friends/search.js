import { call } from '../api/api.js';
import { isSearching, ucard } from './friends.js';
import { toast } from '../ui/toast.js';
import { $ } from '../utils/helpers.js';
import { S } from '../utils/storage.js';

export async function runSearch() {
  const seq = ++S.search.seq;
  const sec = $('#resSec');
  if (!sec) return;
  const on = isSearching();
  sec.hidden = !on;
  $('#qreset').hidden = !on;
  if (!on) return;
  try {
    const f = S.search;
    const r = await call('search_users', {
      q: f.q.trim(),
      faculty: f.faculty,
      angkatan: f.angkatan,
      interest: f.interest,
      ukm: f.ukm.trim(),
      ksm: f.ksm.trim(),
    });
    if (seq !== S.search.seq || !$('#resGrid')) return;
    $('#resGrid').innerHTML = r.users.length
      ? r.users.map((u) => ucard(u)).join('')
      : `<li class="empty"><h3>Ga ketemu</h3>
          <p>Coba cek ejaan ID-nya, atau longgarkan filternya.</p></li>`;
  } catch (e) {
    toast(e.message, true);
  }
}
