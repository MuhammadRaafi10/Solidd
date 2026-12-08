import { call } from '../api/api.js';
import { confirmBox } from '../ui/dialog.js';
import { toast } from '../ui/toast.js';
import { S } from '../utils/storage.js';

function paintIncomingBadge() {
  const badge = document.querySelector('#bFr');
  if (!badge) return;

  badge.hidden = !S.incomingCount;

  badge.textContent =
    S.incomingCount > 99
      ? '99+'
      : String(S.incomingCount || '');
}

async function refreshFriendState() {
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

  paintIncomingBadge();

  return S.friends;
}

export async function friendAct(kind, userId) {
  const id = Number(userId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    toast('Pengguna yang dipilih tidak valid.', true);
    return false;
  }

  const actions = [
    'add',
    'cancel',
    'decline',
    'accept',
    'remove',
  ];

  if (!actions.includes(kind)) {
    toast('Aksi pertemanan tidak dikenal.', true);
    return false;
  }

  if (kind === 'remove') {
    const confirmed = await confirmBox(
      'Hapus orang ini dari daftar teman?',
      'Hapus teman'
    );

    if (!confirmed) return false;
  }

  try {
    if (kind === 'add') {
      await call('friend_request', {
        user_id: id,
      });

      toast('Permintaan pertemanan terkirim.');

    } else if (kind === 'accept') {
      await call('friend_respond', {
        user_id: id,
        accept: true,
      });

      toast('Kalian sekarang berteman.');

    } else if (
      kind === 'cancel' ||
      kind === 'decline' ||
      kind === 'remove'
    ) {
      await call('friend_remove', {
        user_id: id,
      });

      if (kind === 'cancel') {
        toast('Permintaan pertemanan dibatalkan.');
      } else if (kind === 'decline') {
        toast('Permintaan pertemanan ditolak.');
      } else {
        toast('Teman dihapus dari daftar.');
      }
    }

    await refreshFriendState();

    // Perbarui daftar chat dan jumlah notifikasi.
    try {
      const overview = await call('overview');

      S.convs = Array.isArray(overview.convs)
        ? overview.convs
        : S.convs;

      S.notif.unseen = Number(
        overview.notif_unseen || 0
      );

    } catch (error) {
      // Aksi pertemanan sudah berhasil.
      // Kegagalan refresh overview tidak membatalkannya.
    }

    document.dispatchEvent(
      new CustomEvent('solid:friends-updated')
    );

    return true;

  } catch (error) {
    toast(error.message, true);
    return false;
  }
}