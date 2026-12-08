import { call } from '../api/api.js';
import { loadFriends, loadSuggest, openDM, paintFriends, renderMyFriendsTab } from './friends.js';
import { runSearch } from './search.js';
import { loadNotif, loadOverview, renderNotifTab } from '../notification/notification.js';
import { confirmBox } from '../ui/dialog.js';
import { toast } from '../ui/toast.js';
import { S } from '../utils/storage.js';

export async function friendAct(kind, uid) {
  try {
    if (kind === 'chat') return openDM(uid);
    if (kind === 'add') {
      await call('friend_request', { user_id: uid });
      toast('Permintaan terkirim.');
    } else if (kind === 'cancel' || kind === 'decline')
      await call('friend_remove', { user_id: uid });
    else if (kind === 'accept') {
      await call('friend_respond', { user_id: uid, accept: true });
      toast('Kalian sekarang berteman.');
    } else if (kind === 'remove') {
      if (!(await confirmBox('Hapus dari daftar teman?', 'Hapus'))) return;
      await call('friend_remove', { user_id: uid });
    }
    await loadFriends();
    // teman baru (atau yang dihapus) langsung tercermin di daftar chat
    await loadOverview(true).catch(() => {});
    if (S.tab === 'friends') {
      paintFriends();
      runSearch();
      loadSuggest();
      loadNotif(6).catch(() => {});
    } else if (S.tab === 'notif') renderNotifTab();
    else if (S.tab === 'myfriends') renderMyFriendsTab();
  } catch (er) {
    toast(er.message, true);
  }
}
