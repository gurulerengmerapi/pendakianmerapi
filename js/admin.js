// Panel guru Pendakian Merapi: pengaturan dan daftar pendaki. Semua lewat fungsi server bertoken admin.
import * as server from './server.js';
const $ = id => document.getElementById(id), KUNCI = ['detik', 'benar', 'poin_pos', 'poin_puncak', 'puncak_min_detik', 'npc'];
let token = sessionStorage.getItem('pd-token') || '', daftar = [];
const pesan = t => { $('pesan').textContent = t || ''; };
function tampil(masuk) { $('login').hidden = masuk; $('panel').hidden = !masuk; }

async function muat() {
  try {
    const d = await server.rpc('pendakian_admin', { p_token: token });
    for (const k of KUNCI) $('a-' + k).value = d.atur[k];
    daftar = d.daftar; gambar(); tampil(true);
  } catch (e) { token = ''; sessionStorage.removeItem('pd-token'); tampil(false); pesan(e.message); }
}
function gambar() {
  const q = $('cari').value.trim().toLowerCase(), tb = $('isi'); tb.replaceChildren();
  for (const p of daftar.filter(x => x.nama.toLowerCase().includes(q))) {
    const tr = document.createElement('tr');
    for (const v of [p.nama, p.summit, p.pos_aman + '/6', p.poin_total, p.terakhir ? new Date(p.terakhir).toLocaleString('id-ID') : '-']) { const td = document.createElement('td'); td.textContent = v; tr.append(td); }
    const td = document.createElement('td');
    for (const [teks, semua] of [['Ulang pos', false], ['Nol-kan summit', true]]) { const b = document.createElement('button'); b.className = 'kecil'; b.textContent = teks; b.onclick = () => ulang(p, semua); td.append(b); }
    tr.append(td); tb.append(tr);
  }
  $('jumlah').textContent = '(' + daftar.length + ' orang)';
}
async function ulang(p, semua) {
  if (!confirm((semua ? 'Nol-kan pos DAN hitungan summit ' : 'Ulang pendakian (pos aman dikosongkan) ') + p.nama + '?')) return;
  try { await server.rpc('pendakian_admin_reset', { p_token: token, p_profil: p.id, p_semua: semua }); pesan(p.nama + ' sudah diulang.'); muat(); } catch (e) { pesan(e.message); }
}
$('form-login').onsubmit = async e => {
  e.preventDefault();
  try {
    const h = await server.rpc('admin_login', { p_username: $('u').value, p_sandi: $('s').value });
    if (!h.ok) return pesan(h.pesan);
    token = h.token; sessionStorage.setItem('pd-token', token); $('s').value = ''; pesan(''); muat();
  } catch (er) { pesan(er.message); }
};
$('form-atur').onsubmit = async e => {
  e.preventDefault(); const data = {}; for (const k of KUNCI) data[k] = Number($('a-' + k).value);
  try { await server.rpc('pendakian_atur', { p_token: token, p_data: data }); pesan('Pengaturan tersimpan.'); } catch (er) { pesan(er.message); }
};
$('cari').oninput = gambar;
$('keluar').onclick = () => { token = ''; sessionStorage.removeItem('pd-token'); tampil(false); pesan(''); };
if (!server.aktif) pesan('Koneksi ke database belum diatur (js/config.js).');
else if (token) muat(); else tampil(false);
