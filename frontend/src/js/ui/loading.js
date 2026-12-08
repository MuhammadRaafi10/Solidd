// Tombol sibuk: dipakai saat menunggu balasan server supaya tidak terkirim dua kali.
export function setBusy(btn, busy) {
  if (!btn) return;
  btn.disabled = !!busy;
  if (busy) btn.setAttribute('aria-busy', 'true');
  else btn.removeAttribute('aria-busy');
}

export async function withBusy(btn, fn) {
  setBusy(btn, true);
  try {
    return await fn();
  } finally {
    setBusy(btn, false);
  }
}
