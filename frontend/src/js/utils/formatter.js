import { TZ } from './constants.js';

export const iso = (s) => String(s).replace(' ', 'T') + '+07:00';
export const parseWIB = (s) => new Date(iso(s));
export const fmt = (d, o) =>
  new Intl.DateTimeFormat('id-ID', Object.assign({ timeZone: TZ }, o)).format(d);
export const todayWIB = () => new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(new Date());
export const timeOf = (s) =>
  fmt(parseWIB(s), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).replace('.', ':');
export const dayKey = (s) => new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(parseWIB(s));
export function dayLabel(s) {
  const k = dayKey(s);
  const t = todayWIB();
  const y = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(
    new Date(Date.now() - 864e5),
  );
  if (k === t) return 'Hari ini';
  if (k === y) return 'Kemarin';
  return fmt(parseWIB(s), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}
export function shortStamp(s) {
  if (!s) return '';
  return dayKey(s) === todayWIB()
    ? timeOf(s)
    : fmt(parseWIB(s), { day: 'numeric', month: 'short' });
}
