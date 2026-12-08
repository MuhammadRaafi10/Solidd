// validasi sisi klien: lempar error + tandai field. Server tetap memvalidasi ulang.
export function need(ok, msg, el) {
  if (ok) return;
  if (el) {
    el.setAttribute('aria-invalid', 'true');
    el.addEventListener('input', () => el.removeAttribute('aria-invalid'), {
      once: true,
    });
    el.focus();
  }
  throw new Error(msg);
}
