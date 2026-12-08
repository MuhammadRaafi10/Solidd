// State aplikasi (di memori) dan akses localStorage yang aman.
export const S = {
  me: null,
  tab: 'chat',
  convs: [],
  active: null,
  msgs: {},
  users: {},
  plans: {},
  friends: { friends: [], incoming: [], outgoing: [] },
  incomingCount: 0,
  timers: [],
  convQ: '',
  search: { q: '', faculty: '', angkatan: '', interest: '', ukm: '', ksm: '', seq: 0 },
  notif: { items: [], requests: [], unseen: 0 },
  world: null,
  sched: null,
};

export const store = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {}
  },
};
