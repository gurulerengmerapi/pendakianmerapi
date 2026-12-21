// Penghubung ke Supabase (login Google yang sama dengan Ular Tangga). Tanpa config: mode tamu.
const C = window.APP_CONFIG || {};
export const aktif = !!window.__PD_MOCK || !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY && window.supabase);
const sb = !window.__PD_MOCK && aktif ? window.supabase.createClient(C.SUPABASE_URL.replace(/\/+$/, ''), C.SUPABASE_ANON_KEY) : null;
const pesan = e => { const m = (e && e.message) || String(e); return /Failed to fetch|NetworkError|Load failed/i.test(m) ? 'Koneksi internet terputus. Coba lagi.' : m; };

export async function rpc(nama, args) {
  if (window.__PD_MOCK) return window.__PD_MOCK(nama, args || {});
  const { data, error } = await sb.rpc(nama, args || {});
  if (error) throw new Error(pesan(error));
  return data;
}
export async function pengguna() { return window.__PD_MOCK ? { email: 'uji' } : (await sb.auth.getSession()).data.session?.user || null; }
export async function login() {
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } });
  if (error) throw new Error(pesan(error));
}

// Pendaki lain yang baru aktif (paling baru dulu, maksimal 15 agar HP tetap lancar).
export async function pendaki() {
  if (window.__PD_MOCK) return window.__PD_MOCK('pendaki', {});
  const { data, error } = await sb.from('pendakian_papan').select('profil_id,nama,tampilan,x,y,z,hadap,diperbarui').order('diperbarui', { ascending: false }).limit(15);
  if (error) throw new Error(pesan(error));
  return data;
}
