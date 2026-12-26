import * as T from './vendor/three.module.min.js';
import { buatAvatar, tambahRansel } from './avatar.js';
import * as server from './server.js';
import * as suara from './suara.js';
import { urlGambar, muatGambar, isiKaya, tanpaGambar } from './gambar.js';
import { Dunia, URUTAN_WAKTU, tinggiTanah as tinggiTanahKamera, tinggiAir, jarakSungai, lumpurDi, diTebing, lajurPaksa, anginFase, mdplZ, PUNCAK_S, POS_DATA } from './dunia.js';
import { ruteKeDunia } from './rute.js';
import { Pemain } from './pemain.js';
import { Kontrol } from './kontrol.js';

const $ = id => document.getElementById(id);
const BARANG = [
  { id: 'gender-1', model: 'laki', warna: '#3b82f6' }, { id: 'gender-2', model: 'perempuan', warna: '#ec4899' },
  { id: 'kulit', warna: '#fcd34d' }, { id: 'rambut', warna: '#171717' }, { id: 'wajah', model: 'senyum', warna: '#7f1d1d' },
  { id: 'baju', warna: '#ea580c' }, { id: 'celana', warna: '#1e293b' }, { id: 'topi', model: 'topi', warna: '#dc2626' }
];
const tampilan = gender => ({ gender, kulit: 'kulit', rambut: 'rambut', wajah: 'wajah', baju: 'baju', celana: 'celana', topi: 'topi' });

// ---------- renderer dan kualitas ----------
const kanvas = $('kanvas');
const renderer = new T.WebGLRenderer({ canvas: kanvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
renderer.outputColorSpace = T.SRGBColorSpace;
const kualitas = { tingkat: 0, rasio: [Math.min(devicePixelRatio, 2), 1.5, 1.25, 1], bayangan: true };
function terapkanKualitas() {
  renderer.setPixelRatio(kualitas.rasio[Math.min(kualitas.tingkat, 3)]);
  renderer.shadowMap.enabled = kualitas.tingkat < 3; dunia.matahari.castShadow = kualitas.tingkat < 3;
  renderer.setSize(innerWidth, innerHeight, false);
  scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); });
}

const dunia = new Dunia(), scene = dunia.scene;
const kamera = new T.PerspectiveCamera(58, innerWidth / innerHeight, .1, 220);
scene.add(kamera);

let namaKartu = 'Tamu', summitKartu = 0, sorotLama = null;
let gender = 'gender-1', avatar = null, pemain = null, KATALOG = BARANG;   // KATALOG diganti katalog barang asli dari database setelah masuk
function buatPemain(g, tamp) {
  if (avatar) { scene.remove(avatar); }
  avatar = buatAvatar(tamp || tampilan(g), KATALOG); tambahRansel(avatar);
  // senter: lampu sorot ke depan karakter
  const sorot = new T.SpotLight('#fff1b8', 140, 24, .55, .55, 1.2); sorot.position.set(.34, .55, .3); sorot.target.position.set(.34, -.2, 8);
  if (sorotLama) scene.remove(sorotLama, sorotLama.target);
  sorotLama = sorot; sorot.visible = senterNyala; scene.add(sorot, sorot.target); avatar.userData.lampu = sorot;
  avatar.userData.kartu = labelNama(namaKartu, summitKartu); avatar.add(avatar.userData.kartu);
  scene.add(avatar);
  const lama = pemain; pemain = new Pemain(avatar);
  if (lama) { pemain.pos.copy(lama.pos); pemain.sehat = lama.sehat; pemain.stamina = lama.stamina; pemain.hadap = lama.hadap; pemain.aman.copy(lama.aman); pemain.kembali = lama.kembali; }
}
let senterNyala = false;
buatPemain(gender);

// ---------- kontrol dan HUD ----------
const kontrol = new Kontrol($('hud'), { joystick: $('stik'), knob: $('knob'), tombolLompat: $('lompat') });
kontrol.yaw = 0; kontrol.pitch = .32;

let toastTimer = 0;
const dicapai = new Set(); let siklusAngin = -1, summit = 0, dipuncak = false, malamTadi = false, faseTadi = 'pagi';
function toast(teks, jenis = 'info') {
  const t = $('toast'); t.textContent = teks; t.className = 'toast ' + jenis + ' tampil';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('tampil'), 2200);
}
$('s-senter').addEventListener('click', () => {
  senterNyala = !senterNyala; avatar.userData.lampu.visible = senterNyala; $('s-senter').classList.toggle('nyala', senterNyala);
});
let jedaBotol = 0;
$('s-botol').addEventListener('click', () => {
  if (jedaBotol > 0) return;
  if (botol < 20) return toast('Botol hampir kosong. Isi ulang di sungai atau pos.');
  if (haus > 98 && pemain.stamina >= 100) return toast('Belum haus');
  botol -= 20; haus = Math.min(100, haus + 40); pemain.minum(); jedaBotol = 1.5; $('s-botol').classList.add('jeda'); toast('Minum air, haus berkurang');
});
$('s-bendera').addEventListener('click', () => toast('Bendera nanti dipasang di pos yang diamankan'));
$('b-waktu').addEventListener('click', () => {
  const i = (URUTAN_WAKTU.indexOf(dunia.waktu) + 1) % URUTAN_WAKTU.length; dunia.setWaktu(URUTAN_WAKTU[i]); suara.musik(dunia.waktu);
  if (dunia.waktu === 'malam' && !senterNyala) $('s-senter').click();
  if (dunia.waktu !== 'malam' && senterNyala) $('s-senter').click();
});
async function layarPenuh() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); try { await screen.orientation.lock('landscape'); } catch {} }
  } catch { toast('Layar penuh tidak tersedia di sini'); }
}
$('b-penuh').addEventListener('click', layarPenuh);
$('b-suara').classList.toggle('mati', !suara.aktif());
$('b-suara').addEventListener('click', () => { $('b-suara').classList.toggle('mati', !suara.toggle()); });
$('b-pulang').addEventListener('click', async () => { if (kem) { try { kem = await server.rpc('pendakian_pulang', { p_profil: saya.id }); } catch (e) { return toast(e.message); } } pemain.pos.set(0, 0, 4); pemain.pos.y = tinggiTanahKamera(0, 4); pemain.aman.copy(pemain.pos); sinkronKembali(); pemain.vx = pemain.vz = pemain.vy = 0; dicapai.clear(); haus = 100; botol = 100; dunia.setWaktu('pagi'); kamPos.set(0, 4, 12); toast('Kembali ke Klangon'); });
$('mulai').addEventListener('click', () => { $('awal').hidden = true; if (document.documentElement.requestFullscreen && !document.fullscreenElement) layarPenuh(); suara.mulai(); suara.musik(dunia.waktu); mulaiMain(); });
document.querySelectorAll('[data-gender]').forEach(b => b.addEventListener('click', () => {
  gender = b.dataset.gender; buatPemain(gender);
  document.querySelectorAll('[data-gender]').forEach(x => x.classList.toggle('pilih', x === b));
}));

addEventListener('resize', () => { kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight, false); });
terapkanKualitas();

// ---------- server: soal di pos, poin, summit ----------
let saya = null, kem = null, cfg = null, posTadi = 0, jeda = false, soalAktif = null, posModal = 0, tmrSoal = 0;
// Waktu hari mengikuti zona pendakian: pagi sampai Kaliadem, sore di Batas Vegetasi dan Watu Gajah, malam mulai Pasar Bubrah.
function ubahWaktu(k) {
  const t = $('tirai'); t.classList.add('gelap');
  setTimeout(() => { dunia.setWaktu(k); suara.musik(k); t.classList.remove('gelap'); if (k === 'malam') toast('Hari mulai gelap. Nyalakan senter!'); }, 450);
}
const ambilGambar = ids => server.rpc('gambar_ambil', { p_ids: ids });
function sinkronKembali() {
  const p = kem && kem.terakhir_aman ? dunia.daftarPos.find(x => x.no === kem.terakhir_aman) : null;
  pemain.kembali = p ? { x: p.kembali.x, z: p.kembali.z, nama: 'Pos ' + p.no + ' ' + p.nama } : null;
}
async function mulaiServer() {
  if (!server.aktif) return;
  $('mulai').disabled = true;
  try {
    if (!(await server.pengguna())) { $('masuk-google').hidden = false; $('mulai').textContent = 'Main sebagai tamu (tanpa soal dan poin)'; return; }
    const daftar = await server.rpc('profil_daftar');
    if (!daftar.length) { $('ket-akun').textContent = 'Akun ini belum punya profil. Buat username untuk mulai mendaki.'; $('buat-profil').hidden = false; $('mulai').textContent = 'Main sebagai tamu (tanpa soal dan poin)'; return; }
    saya = daftar[0];
    [cfg, kem] = await Promise.all([server.rpc('pendakian_info'), server.rpc('pendakian_masuk', { p_profil: saya.id })]);
    try { const info = await server.rpc('info_game'); if (info.barang && info.barang.length) KATALOG = info.barang; } catch (e) { /* tanpa katalog: pakaian bawaan */ }
    if (kem.tampilan) { gender = kem.tampilan.gender || gender; buatPemain(gender, kem.tampilan); document.querySelector('.pilih-gender').hidden = true; }   // karakter sama dengan di Ular Tangga
    sinkronKembali(); summit = kem.summit; muatPeringkat(); namaKartu = saya.nama; summitKartu = kem.summit; perbaruiKartu();
    $('ket-akun').textContent = 'Halo, ' + saya.nama + ' · ' + kem.gelar + ' · ' + kem.poin + ' poin · ' + kem.summit + ' summit';
    $('mulai').textContent = 'Mulai mendaki'; $('buat-profil').hidden = true; $('btn-lemari').hidden = false; $('b-lemari').hidden = false;
  } catch (e) { saya = kem = null; $('ket-akun').textContent = e.message + ' (main sebagai tamu)'; $('mulai').textContent = 'Main sebagai tamu (tanpa soal dan poin)'; }
  finally { $('mulai').disabled = false; }
}
$('masuk-google').onclick = () => server.login().catch(e => { $('ket-akun').textContent = e.message; });
function mulaiMain() {
  const p = kem && kem.terakhir_aman ? dunia.daftarPos.find(x => x.no === kem.terakhir_aman) : null;
  if (!p) return;   // tanpa adegan jip: langsung mulai di Bukit Klangon
  pemain.pos.set(p.kembali.x, 0, p.kembali.z); pemain.pos.y = tinggiTanahKamera(p.kembali.x, p.kembali.z); pemain.aman.copy(pemain.pos);
  kontrol.yaw = 0; kontrol.pitch = .32; kamPos.set(p.kembali.x, 4, p.kembali.z + 6);
  toast('Kembali ke Pos ' + p.no + ' ' + p.nama);
}
function masukPos(dp) {
  $('btn-soal').hidden = true;
  if (!dp || !kem || kem.pos_aman.includes(dp.no)) return;
  server.rpc('pendakian_buka_pos', { p_profil: saya.id, p_pos: dp.no })
    .then(() => { if (posTadi === dp.no) { $('btn-soal').hidden = false; $('btn-soal').onclick = () => bukaSoal(dp.no); } })
    .catch(e => toast(e.message));
}
function tutupSoal() { clearInterval(tmrSoal); soalAktif = null; $('soal').hidden = true; jeda = false; }
function bukaSoal(no) { posModal = no; jeda = true; $('soal').hidden = false; muatSoal(); }
async function muatSoal() {
  clearInterval(tmrSoal); soalAktif = null;
  $('soal-hasil').textContent = ''; $('soal-lanjut').hidden = true; $('soal-opsi').replaceChildren(); $('soal-teks').textContent = 'Memuat soal...'; $('soal-gambar').hidden = true;
  try {
    const s = await server.rpc('pendakian_soal', { p_profil: saya.id, p_pos: posModal });
    const terima = Date.now(); soalAktif = s;
    await Promise.race([muatGambar([s.soal, s.a, s.b, s.c, s.d], ambilGambar).catch(() => {}), new Promise(r => setTimeout(r, 5000))]);
    if (soalAktif !== s) return;
    $('soal-judul').textContent = 'Pos ' + s.pos + ' · ' + s.mapel; $('soal-ber').textContent = 'Benar berturut-turut: ' + s.beruntun + ' dari ' + s.perlu; $('soal-teks').replaceChildren(); isiKaya($('soal-teks'), s.soal);
    const u = urlGambar(s.url_gambar); $('soal-gambar').hidden = !u; if (u) $('soal-gambar').src = u; else $('soal-gambar').removeAttribute('src');
    for (const h of ['A', 'B', 'C', 'D']) {
      const t = s[h.toLowerCase()]; if (!t) continue;
      const b = document.createElement('button'); b.className = 'tombol opsi'; b.dataset.h = h; b.append(h + '. '); isiKaya(b, t); b.onclick = () => { suara.sfx('klik'); jawabSoal(h); }; $('soal-opsi').append(b);
    }
    const akhir = terima + s.sisa * 1000, total = s.detik * 1000;
    tmrSoal = setInterval(() => { const sisa = akhir - Date.now(); $('soal-waktu').style.width = Math.max(0, sisa / total * 100) + '%'; if (sisa <= 0) jawabSoal(''); }, 200);
  } catch (e) { $('soal-teks').textContent = e.message; $('soal-lanjut').hidden = true; }
}
async function jawabSoal(h) {
  clearInterval(tmrSoal); const s = soalAktif; if (!s) return; soalAktif = null;
  const opsi = [...document.querySelectorAll('#soal-opsi .opsi')]; opsi.forEach(b => { b.disabled = true; });
  try {
    const r = await server.rpc('pendakian_jawab', { p_profil: saya.id, p_giliran: s.id, p_pilihan: h });
    kem = r.kemajuan; sinkronKembali(); suara.sfx(r.aman ? 'aman' : r.status === 'benar' ? 'benar' : 'salah');
    for (const b of opsi) { if (b.dataset.h === (r.bahas ? r.bahas.kunci : h)) b.classList.add('benar'); else if (b.dataset.h === h) b.classList.add('salah'); }
    $('soal-ber').textContent = 'Benar berturut-turut: ' + r.beruntun + ' dari ' + r.perlu;
    $('soal-hasil').textContent = r.status === 'benar' ? (r.aman ? 'Benar! Pos aman. +' + r.poin_didapat + ' poin' : 'Benar!')
      : (r.status === 'waktu' ? 'Waktu habis. ' : 'Kurang tepat. ') + 'Jawaban: ' + r.bahas.kunci + '. ' + tanpaGambar(r.bahas.pembahasan);
    if (r.aman) { toast('Pos ' + r.pos + ' aman! +' + r.poin_didapat + ' poin'); $('btn-soal').hidden = true; } else $('soal-lanjut').hidden = false;
  } catch (e) { $('soal-hasil').textContent = e.message; $('soal-lanjut').hidden = false; }
}
$('soal-lanjut').onclick = muatSoal; $('soal-tutup').onclick = tutupSoal;
async function puncakServer() {
  try {
    const r = await server.rpc('pendakian_puncak', { p_profil: saya.id });
    kem = r.kemajuan; sinkronKembali(); dicapai.clear(); summitKartu = kem.summit; perbaruiKartu(); dunia.rayakan(dunia.puncakPos); suara.sfx('puncak'); muatPeringkat();
    toast('Puncak Merapi 2.930 mdpl! ' + (r.semua_pos ? 'Bonus +' + r.bonus + ' poin. ' : 'Amankan keenam pos untuk bonus. ') + 'Gelar: ' + kem.gelar);
  } catch (e) { toast(e.message); }
}

// ---------- pendaki lain (bayangan yang bergerak halus) ----------
const hantu = new Map();
function gelarDari(n) { return n >= 10 ? 'Legenda Merapi' : n >= 6 ? 'Penakluk Merapi' : n >= 3 ? 'Pendaki Tangguh' : n >= 1 ? 'Pendaki' : 'Pendaki Baru'; }
function labelNama(nama, summit = 0) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d');
  c.fillStyle = '#d62828'; c.fillRect(110, 6, 36, 7); c.fillStyle = '#ffffff'; c.fillRect(110, 13, 36, 7);
  c.textAlign = 'center'; c.lineJoin = 'round';
  const tulis = (t, y, u, w) => { c.font = '800 ' + u + 'px system-ui, sans-serif'; c.lineWidth = 6; c.strokeStyle = 'rgba(15,23,42,.92)'; c.strokeText(t, 128, y, 244); c.fillStyle = w; c.fillText(t, 128, y, 244); };
  tulis(nama, 52, 32, '#ffffff'); tulis(gelarDari(summit), 84, 25, '#ffd23f'); tulis('Summit: ' + summit, 113, 21, '#ffffff');
  const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), depthTest: false, transparent: true })); sp.scale.set(2.8, 1.4, 1); sp.position.y = 2.7; sp.renderOrder = 10; return sp;
}
function perbaruiKartu() { avatar.remove(avatar.userData.kartu); avatar.userData.kartu = labelNama(namaKartu, summitKartu); avatar.add(avatar.userData.kartu); }
function buatHantu(p) {
  const grup = buatAvatar(p.tampilan || {}, KATALOG); grup.add(labelNama(p.nama, p.summit || 0)); grup.visible = false; grup.position.set(p.x, p.y, p.z); scene.add(grup);
  return { grup, tujuan: new T.Vector3(p.x, p.y, p.z), hadap: p.hadap, d: p.diperbarui, basi: 0, aktif: false };
}
async function sinkronPendaki() {
  try {
    const daftar = await server.pendaki(), ada = new Set();
    for (const p of daftar) {
      if (p.profil_id === saya.id) continue; ada.add(p.profil_id);
      const h = hantu.get(p.profil_id);
      if (!h) { hantu.set(p.profil_id, buatHantu(p)); continue; }
      h.basi = p.diperbarui === h.d ? h.basi + 1 : 0; if (h.basi === 0) h.aktif = true;   // tampil setelah terbukti bergerak/aktif
      h.d = p.diperbarui; h.tujuan.set(p.x, p.y, p.z); h.hadap = p.hadap;
    }
    for (const [id, h] of hantu) if (!ada.has(id)) { scene.remove(h.grup); hantu.delete(id); }
  } catch (e) { /* pendaki lain hanya pelengkap: diam saja bila gagal */ }
}
function perbaruiHantu(dt, detik) {
  for (const h of hantu.values()) {
    h.grup.visible = h.aktif && h.basi < 4;
    const jarak = h.grup.position.distanceTo(h.tujuan); h.grup.position.lerp(h.tujuan, 1 - Math.exp(-dt * 3));
    let d = h.hadap - h.grup.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); h.grup.rotation.y += d * Math.min(1, dt * 8);
    const s = Math.sin(detik * 10) * Math.min(.8, jarak * .6), u = h.grup.userData;
    u.kaki[0].rotation.x = s; u.kaki[1].rotation.x = -s; u.tangan[0].rotation.x = -s * .9; u.tangan[1].rotation.x = s * .9;
  }
}
setInterval(() => {   // lapor posisi sendiri dan ambil pendaki lain, tiap 3 detik
  if (!kem || document.hidden) return;
  const p = pemain.pos;
  server.rpc('pendakian_lapor', { p_profil: saya.id, p_x: +p.x.toFixed(2), p_y: +p.y.toFixed(2), p_z: +p.z.toFixed(2), p_hadap: +pemain.hadap.toFixed(2) }).catch(() => {});
  sinkronPendaki();
}, 3000);

// ---------- NPC pendaki: pengisi jalur agar peta tidak sepi ----------
const JUMLAH_NPC = 36;   // jumlah NPC yang dibuat di sepanjang rute; yang ditampilkan diatur guru (pengaturan npc, bawaan 8) dan berkurang bila pendaki asli ramai (total sekitar 12)
const NAMA_NPC = ['Rafi', 'Dewi', 'Bagas', 'Putri', 'Adit', 'Salsa', 'Fajar', 'Nadia', 'Dimas', 'Citra', 'Eko', 'Wulan', 'Yoga', 'Intan', 'Rizky', 'Anisa', 'Bayu', 'Laras', 'Hendra', 'Mega', 'Galih', 'Ayu', 'Tegar', 'Sekar'];
const PALET = { nk: ['#fcd34d', '#f1c27d', '#e0ac69', '#c68642', '#8d5524'], nb: ['#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#8b5cf6', '#ec4899', '#f97316', '#64748b'], nc: ['#1e293b', '#374151', '#78350f', '#0f766e', '#4338ca'], nr: ['#171717', '#3b2417', '#5a3825', '#0f0f0f', '#7c4a1e'] };
const BARANG_NPC = [...BARANG, ...Object.entries(PALET).flatMap(([k, w]) => w.map((warna, i) => ({ id: k + i, warna })))];
const acakDari = a => a[Math.floor(Math.random() * a.length)];
function jalurNpc(pref) {   // x untuk tiap jarak s = 0, 1, 2, ...: tanah paling rata di depan; lajur khusus di jembatan, batang kayu, dan jalur lava; mepet kiri di tebing berangin
  const jalur = []; let x = pref, hPrev = tinggiTanahKamera(x, 0);
  for (let s = 0; s <= PUNCAK_S + 12; s++) {
    const z = -s, paksa = lajurPaksa(s);
    if (paksa !== null) { x = paksa; hPrev = tinggiTanahKamera(x, z); jalur.push(x); continue; }
    const xmax = s < 1325 || s > 1425 ? 5 : s < 1345 ? 5 - (s - 1325) * .6 : s <= 1405 ? -7 : -7 + (s - 1405) * .6, xmin = s > 1325 && s < 1425 ? -9 : -5;
    let terbaik = { x, h: hPrev }, nilai = 1e9;
    for (let dx = -.8; dx <= .81; dx += .4) {
      const cx = Math.max(xmin, Math.min(xmax, x + dx)), h = tinggiTanahKamera(cx, z), d = Math.abs(h - hPrev) + Math.abs(cx - pref) * .3;
      if (d < nilai) { nilai = d; terbaik = { x: cx, h }; }
    }
    x = terbaik.x; hPrev = terbaik.h; jalur.push(x);
  }
  return jalur;
}
const JALUR_DASAR = [-1.2, -.4, .4, 1.2].map(jalurNpc);   // empat jalur dasar dipakai bersama agar pemuatan cepat
function buatNpc(i) {
  const t = { gender: Math.random() < .5 ? 'gender-1' : 'gender-2' };
  for (const [k, w] of Object.entries(PALET)) t[{ nk: 'kulit', nb: 'baju', nc: 'celana', nr: 'rambut' }[k]] = k + Math.floor(Math.random() * w.length);
  const grup = buatAvatar(t, BARANG_NPC); tambahRansel(grup, acakDari(PALET.nb)); grup.add(labelNama(NAMA_NPC[i % NAMA_NPC.length], Math.floor(Math.random() * 7))); grup.visible = false; scene.add(grup);
  const s = Math.random() * (PUNCAK_S - 40);
  return { grup, jalur: JALUR_DASAR[Math.floor(Math.random() * 4)], s, laju: 2.4 + Math.random() * 1.8, jeda: 0, selesai: false, y: 0, diPos: dunia.daftarPos.filter(q => -s > q.pos.z).length, bergerak: false };
}
const npc = Array.from({ length: JUMLAH_NPC }, (_, i) => buatNpc(i));
function perbaruiNpc(dt, detik) {
  const slot = Math.min(npc.length, cfg ? cfg.npc : 8, Math.max(0, 12 - [...hantu.values()].filter(h => h.grup.visible).length));
  const jarak = npc.map(n => n.grup.position.distanceTo(pemain.pos)), tampil = npc.map((_, i) => i).filter(i => jarak[i] < 140).sort((a, b) => jarak[a] - jarak[b]).slice(0, slot);   // yang ditampilkan: NPC terdekat
  npc.forEach((n, i) => {
    n.bergerak = false;
    if (n.jeda > 0) n.jeda -= dt;
    else if (n.selesai) { n.s = 0; n.selesai = false; n.diPos = 0; }
    else {
      n.s += n.laju * dt; n.bergerak = true;
      if (n.s >= PUNCAK_S - 4) { n.s = PUNCAK_S - 4; n.selesai = true; n.jeda = 7; n.bergerak = false; }
      else { const p = dunia.daftarPos.find(q => q.no > n.diPos && -n.s <= q.pos.z); if (p) { n.diPos = p.no; n.jeda = 3 + Math.random() * 5; n.bergerak = false; } }   // berhenti sebentar di tiap pos
    }
    const k = Math.min(Math.floor(n.s), n.jalur.length - 2), f = n.s - k, x = n.jalur[k] + (n.jalur[k + 1] - n.jalur[k]) * f, z = -n.s;
    n.y += (Math.max(tinggiTanahKamera(x, z), tinggiAir(z) - .5) - n.y) * (1 - Math.exp(-dt * 10));
    const g = n.grup; g.position.set(x, n.y, z);
    if (n.bergerak) g.rotation.y = Math.atan2(n.jalur[k + 1] - n.jalur[k], -1);
    const u = g.userData, sw = n.bergerak ? Math.sin(detik * 9 + i) * .8 : 0;
    u.kaki[0].rotation.x = sw; u.kaki[1].rotation.x = -sw;
    u.tangan[0].rotation.x = n.selesai ? -2.8 : -sw * .9; u.tangan[1].rotation.x = n.selesai ? -2.8 : sw * .9;   // di puncak mengangkat tangan
    g.visible = tampil.includes(i);
  });
}

let tadiTanah = true, langkahJarak = 0, tPeringkat = 0;
function efekGerak(dt) {   // langkah, lompat, mendarat, dan suasana sungai dan angin
  const kec = Math.hypot(pemain.vx, pemain.vz);
  if (tadiTanah && !pemain.diTanah && pemain.vy > .5) suara.sfx('lompat');
  if (!tadiTanah && pemain.diTanah) suara.sfx('mendarat');
  tadiTanah = pemain.diTanah;
  if (pemain.diTanah && kec > .8) { langkahJarak += kec * dt; if (langkahJarak > (pemain.sedangLari ? 2.4 : 1.7)) { langkahJarak = 0; suara.sfx('langkah'); } }
  const zz = pemain.pos.z;
  suara.suasana(Math.max(0, 1 - jarakSungai(zz) / 22), .12 + Math.min(1, -zz / PUNCAK_S) * .2 + (pemain.angin ? .7 : 0));
}
async function muatPeringkat() {   // papan peringkat di puncak
  tPeringkat = Date.now();
  if (!kem) return dunia.isiPeringkat(null, ['Masuk dengan Google', 'untuk melihat peringkat']);
  try { dunia.isiPeringkat(await server.rpc('pendakian_peringkat')); } catch (e) { dunia.isiPeringkat(null, ['Peringkat belum', 'bisa dimuat.']); }
}
setInterval(() => { if (kem && !document.hidden && Date.now() - tPeringkat > 30000 && pemain.pos.distanceTo(dunia.puncakPos) < 60) muatPeringkat(); }, 4000);

// ---------- lemari karakter: ganti penampilan dan username (poin dan barang sama dengan Ular Tangga) ----------
const KATEGORI = [['gender', 'Jenis'], ['kulit', 'Kulit'], ['rambut', 'Rambut'], ['wajah', 'Wajah'], ['baju', 'Baju'], ['celana', 'Celana'], ['topi', 'Topi'], ['sayap', 'Sayap'], ['hewan', 'Hewan'], ['jejak', 'Jejak']];
let lemari = false, L = null, awalSembunyi = false;
const ganti = t => { gender = t.gender || gender; buatPemain(gender, t); };
async function bukaLemari() {
  if (!kem || lemari) return;
  try { const d = await server.rpc('pendakian_lemari', { p_profil: saya.id }); L = { milik: new Set(d.milik || []), tamp: d.tampilan, pilih: { ...d.tampilan }, kat: 'baju', poin: d.poin, dipilih: null }; }
  catch (e) { return toast(e.message); }
  lemari = true; jeda = true; $('hud').style.visibility = 'hidden'; awalSembunyi = !$('awal').hidden; $('awal').hidden = true; $('lemari').hidden = false;
  $('nama-baru').value = saya.nama; $('lem-pesan').textContent = ''; gambarLemari();
}
function tutupLemari() {
  lemari = false; jeda = false; $('hud').style.visibility = ''; $('lemari').hidden = true; if (awalSembunyi) $('awal').hidden = false;
  if (JSON.stringify(L.pilih) !== JSON.stringify(L.tamp)) ganti(L.tamp);   // coba-coba yang tidak disimpan dibatalkan
  kem.tampilan = L.tamp; kem.poin = L.poin;
}
function gambarLemari() {
  const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks !== undefined) e.textContent = teks; return e; };
  const ada = KATEGORI.filter(([k]) => KATALOG.some(b => b.kategori === k));
  $('lem-tab').replaceChildren(...ada.map(([k, n]) => { const b = el('button', 'chip' + (k === L.kat ? ' on' : ''), n); b.onclick = () => { L.kat = k; L.dipilih = null; gambarLemari(); }; return b; }));
  const daftar = KATALOG.filter(b => b.kategori === L.kat).sort((a, b) => (a.urut || 0) - (b.urut || 0) || (a.harga || 0) - (b.harga || 0));
  $('lem-isi').replaceChildren(...daftar.map(b => {
    const t = el('button', 'item' + (L.pilih[b.kategori] === b.id ? ' on' : '')), sw = el('i');
    sw.style.background = b.warna || '#64748b';
    t.append(sw, el('span', '', b.nama || b.id), el('small', '', L.tamp[b.kategori] === b.id ? 'Dipakai' : (b.harga > 0 && !L.milik.has(b.id)) ? b.harga + ' poin' : 'Dimiliki'));
    t.onclick = () => { suara.sfx('klik'); L.dipilih = b; L.pilih[b.kategori] = b.id; ganti(L.pilih); gambarLemari(); };
    return t;
  }));
  $('lem-poin').textContent = L.poin + ' poin';
  const b = L.dipilih, aksi = $('lem-aksi');
  if (!b || L.tamp[b.kategori] === b.id) { aksi.textContent = b ? 'Sedang dipakai' : 'Pilih barang untuk dicoba'; aksi.disabled = true; return; }
  const beli = b.harga > 0 && !L.milik.has(b.id);
  aksi.disabled = beli && L.poin < b.harga;
  aksi.textContent = !beli ? 'Pakai' : L.poin < b.harga ? 'Poin kurang (butuh ' + b.harga + ')' : 'Beli dan pakai (' + b.harga + ' poin)';
}
$('lem-aksi').onclick = async () => {
  const b = L.dipilih; if (!b) return; $('lem-aksi').disabled = true;
  try {
    const r = await server.rpc('pendakian_pakai', { p_profil: saya.id, p_barang: b.id });
    L.poin = r.poin; L.tamp = r.tampilan; L.pilih = { ...r.tampilan }; L.milik = new Set(r.milik || []); L.dipilih = null; kem.poin = r.poin; kem.tampilan = r.tampilan;
    ganti(L.tamp); suara.sfx('aman'); $('lem-pesan').textContent = 'Tersimpan.';
  } catch (e) { $('lem-pesan').textContent = e.message; }
  gambarLemari();
};
$('nama-btn').onclick = async () => {
  try {
    saya.nama = await server.rpc('profil_ganti_nama', { p_profil: saya.id, p_nama: $('nama-baru').value });
    const poin = kem.poin; kem = await server.rpc('pendakian_masuk', { p_profil: saya.id }); kem.poin = L ? L.poin : poin; namaKartu = saya.nama; summitKartu = kem.summit; perbaruiKartu();
    $('ket-akun').textContent = 'Halo, ' + saya.nama + ' · ' + kem.gelar + ' · ' + kem.poin + ' poin · ' + kem.summit + ' summit'; $('lem-pesan').textContent = 'Username diganti.';
  } catch (e) { $('lem-pesan').textContent = e.message; }
};
$('btn-buat').onclick = async () => {   // siswa yang belum punya profil membuat username di sini
  try { await server.rpc('profil_buat', { p_nama: $('nama-profil').value }); $('buat-profil').hidden = true; await mulaiServer(); } catch (e) { $('ket-akun').textContent = e.message; }
};
$('btn-lemari').onclick = bukaLemari; $('b-lemari').onclick = bukaLemari; $('lem-tutup').onclick = () => { suara.sfx('klik'); tutupLemari(); };
function pratinjau(detik) {   // kamera berputar menghadap karakter selama lemari terbuka
  const p = pemain.pos, potret = innerHeight > innerWidth; avatar.rotation.y = Math.sin(detik * .7) * .7;
  dunia.pasangKamera(kamera, tmp.set(p.x, p.y + 1.5, p.z + 3.8), tmp2.set(p.x + (potret ? 0 : 1), p.y + (potret ? .1 : 1), p.z));
}

// ---------- bertahan hidup: haus dan botol air ----------
let haus = 100, botol = 100, tHaus = 0;
function perbaruiSurvival(dt, dp) {
  const z = pemain.pos.z; pemain.lumpur = lumpurDi(z);
  haus = Math.max(0, haus - dt * .09 * (pemain.sedangLari ? 1.6 : 1));
  const dp2 = dunia.daftarPos.find(p => pemain.pos.distanceTo(p.pos) < 7);
  if ((dp2 || jarakSungai(z) < 3.2) && botol < 100) { botol = Math.min(100, botol + dt * 30); if (botol >= 100) toast('Botol terisi penuh'); }
  if (haus <= 0) { pemain.sehat = Math.max(1, pemain.sehat - dt * 1.2); tHaus -= dt; if (tHaus <= 0) { tHaus = 10; toast('Kamu kehausan! Minum dulu.', 'luka'); } }
  if (haus < 25) pemain.stamina = Math.min(pemain.stamina, 70);
  $('v-haus').style.width = haus + '%'; $('v-botol').style.width = botol + '%';
}
const AREA = [[0, 'Bukit Klangon'], [150, 'Hutan Kali Kuning'], [240, 'Pos 1 Kali Kuning'], [265, 'Menuju Pos 2'], [430, 'Pos 2 Kaliadem'], [460, 'Hutan Berkabut'], [560, 'Tanjakan Batu Longsor'], [575, 'Lorong Curam'], [645, 'Pos 3 Batas Vegetasi'], [670, 'Ladang Belerang'], [800, 'Danau Jembatan Gantung'], [850, 'Pos 4 Watu Gajah'], [880, 'Lereng Batu Pijar'], [1030, 'Hamparan Pasar Bubrah'], [1125, 'Pos 5 Pasar Bubrah'], [1150, 'Menuju Dataran Memorial'], [1270, 'Jalur Lava'], [1340, 'Tebing Berangin'], [1408, 'Pos 6 Dataran Memorial'], [1430, 'Ngarai Zig-zag'], [1480, 'Tanjakan Akhir'], [1636, 'Puncak Merapi']];
const labelArea = s => { let a = AREA[0][1]; for (const [m, n] of AREA) if (s >= m) a = n; return a; };

// ---------- peta jalur ----------
let petaBuka = false;
function gambarPeta() {
  const cv = $('peta-kanvas'), c = cv.getContext('2d'), W2 = cv.width, H2 = cv.height, titik = [];
  for (let s = 0; s <= PUNCAK_S + 40; s += 8) titik.push(ruteKeDunia(0, 0, -s, {}));
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of titik) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const m = 44, ks = (W2 - 2 * m) / (z1 - z0), kl = Math.min(ks * 2.6, (H2 - 2 * m - 24) / (x1 - x0 || 1)), cx = (x0 + x1) / 2;
  const P = (x, z) => [m + (z1 - z) * ks, H2 / 2 + 6 - (x - cx) * kl];
  c.clearRect(0, 0, W2, H2); c.fillStyle = 'rgba(15,23,42,.94)'; c.fillRect(0, 0, W2, H2);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const garis = (batas, warna, lebar) => { c.beginPath(); titik.forEach((p, i) => { if (i * 8 > batas) return; const [a, b] = P(p.x, p.z); i ? c.lineTo(a, b) : c.moveTo(a, b); }); c.strokeStyle = warna; c.lineWidth = lebar; c.stroke(); };
  const sMe = -pemain.pos.z; garis(1e9, '#3b4a66', 9); garis(1e9, '#e9d9b0', 5); garis(sMe, '#f59e0b', 5);
  c.textAlign = 'center'; c.font = '700 13px system-ui, sans-serif';
  const bulat = (s, teks, warna) => { const p = ruteKeDunia(0, 0, -s, {}), [a, b] = P(p.x, p.z); c.beginPath(); c.arc(a, b, 11, 0, 7); c.fillStyle = warna; c.fill(); c.lineWidth = 2; c.strokeStyle = '#0f172a'; c.stroke(); c.fillStyle = '#0f172a'; c.fillText(teks, a, b + 4.5); };
  bulat(0, 'K', '#94a3b8'); for (const [no, , s] of POS_DATA) bulat(s, String(no), sMe >= s ? '#fbbf24' : '#e2e8f0'); bulat(PUNCAK_S, '▲', '#f87171');
  const titikDi = (x, z, w, r) => { const p = ruteKeDunia(x, 0, z, {}), [a, b] = P(p.x, p.z); c.beginPath(); c.arc(a, b, r, 0, 7); c.fillStyle = w; c.fill(); return [a, b]; };
  for (const n of npc) titikDi(n.grup.position.x, n.grup.position.z, '#94a3b8', 3);
  for (const h of hantu.values()) if (h.grup.visible) titikDi(h.grup.position.x, h.grup.position.z, '#38bdf8', 4.5);
  const [mx, my] = titikDi(pemain.pos.x, pemain.pos.z, '#ffffff', 6.5); c.beginPath(); c.arc(mx, my, 10, 0, 7); c.strokeStyle = '#f97316'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#cbd5e1'; c.font = '600 12px system-ui, sans-serif'; c.textAlign = 'left'; c.fillText('Klangon 1.050 mdpl', 8, H2 - 10); c.textAlign = 'right'; c.fillText('Puncak 2.930 mdpl · ' + Math.round(sMe) + ' dari ' + PUNCAK_S + ' m', W2 - 8, H2 - 10);
  c.textAlign = 'left'; c.fillStyle = '#94a3b8'; c.fillText('Putih: kamu · Biru: pendaki lain · Abu-abu: NPC (lebar jalur dilebihkan)', 8, 18);
}
function petaToggle(buka) { petaBuka = buka; jeda = buka; $('peta').hidden = !buka; if (buka) gambarPeta(); }
$('b-peta').addEventListener('click', () => petaToggle(!petaBuka)); $('peta-tutup').addEventListener('click', () => petaToggle(false));
setInterval(() => { if (petaBuka) gambarPeta(); }, 500);

// ---------- loop ----------
const sasaran = new T.Vector3(), diinginkan = new T.Vector3(), tmp = new T.Vector3(), tmp2 = new T.Vector3();
let sasaranY = pemain.pos.y + 1.25, terakhir = performance.now(), fpsHitung = 0, fpsWaktu = 0, fps = 60, rendah = 0, kilatSisa = 0;
const kamPos = new T.Vector3(0, 4, 12);
function loop(kini) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (kini - terakhir) / 1000); terakhir = kini; const detik = kini / 1000;
  fpsHitung++; fpsWaktu += dt;
  if (fpsWaktu >= 2) {
    fps = Math.round(fpsHitung / fpsWaktu); fpsHitung = 0; fpsWaktu = 0; $('fps').textContent = fps + ' fps';
    rendah = fps < 38 && kini > 8000 ? rendah + 1 : 0;      // 8 detik pertama dilewati: HP masih menyiapkan shader
    if (rendah >= 3 && kualitas.tingkat < 3) { kualitas.tingkat++; rendah = 0; terapkanKualitas(); $('fps').textContent += ' · kualitas ' + (4 - kualitas.tingkat) + '/4'; }
  }

  if (jeda) { if (lemari) pratinjau(detik); renderer.render(scene, kamera); return; }
  const k = kontrol.baca();
  pemain.minta(k.arahX, k.arahZ, k.besar, k.lari, k.lompat);
  pemain.perbarui(dt, detik); perbaruiHantu(dt, detik); perbaruiNpc(dt, detik); efekGerak(dt);
  for (const pp of dunia.pocongs) if (Math.abs(pemain.pos.z - pp.pos.z) < 1.4 && Math.hypot(pemain.pos.x - pp.pos.x, pemain.pos.z - pp.pos.z) < .95 && pemain.pos.y < pp.pos.y + 1.5) pemain.serang('pocong');
  for (const b of dunia.batu) if (b.aktif && Math.hypot(pemain.pos.x - b.pos.x, pemain.pos.z - b.pos.z) < 1.3 && pemain.pos.y < b.pos.y + .9) pemain.serang('batu');
  for (const v of dunia.gas) if (v.aktif && Math.hypot(pemain.pos.x - v.x, pemain.pos.z - v.z) < 2.2 && pemain.pos.y < v.pos.y + 2.4) pemain.serang('gas');
  for (const v of dunia.bom) if (v.aktif && Math.hypot(pemain.pos.x - v.x, pemain.pos.z - v.z) < 1.8 && pemain.pos.y < v.pos.y + 1.5) pemain.serang('bom');
  const jp = pemain.pos.distanceTo(dunia.puncakPos);
  if (jp < 3.5 && !dipuncak) { dipuncak = true; if (kem) puncakServer(); else { summit++; summitKartu = summit; perbaruiKartu(); dunia.rayakan(dunia.puncakPos); suara.sfx('puncak'); toast('Puncak Merapi 2.930 mdpl! Summit ke-' + summit, 'info'); } } else if (jp > 14) dipuncak = false;
  const fa = anginFase(detik), diTepi = diTebing(pemain.pos.z); pemain.angin = fa === 2 && diTepi ? 2.6 : 0;
  if (fa === 1 && diTepi && siklusAngin !== Math.floor(detik / 5)) { siklusAngin = Math.floor(detik / 5); toast('Angin kencang! Geser menjauhi tepi jurang'); }
  jedaBotol = Math.max(0, jedaBotol - dt); if (!jedaBotol) $('s-botol').classList.remove('jeda');
  for (const p of pemain.peristiwa.splice(0)) { toast(p.teks, p.jenis); if (p.jenis === 'luka') { kilatSisa = .45; suara.sfx('luka'); } }
  $('darah').style.opacity = kilatSisa > 0 ? Math.min(1, kilatSisa * 2) : 0; kilatSisa = Math.max(0, kilatSisa - dt);

  // kamera orbit di belakang pemain
  const jarak = 6.4, cp = Math.cos(kontrol.pitch), sp = Math.sin(kontrol.pitch);
  sasaranY += (pemain.pos.y + 1.25 - sasaranY) * (1 - Math.exp(-dt * 9));
  sasaran.set(pemain.pos.x, sasaranY, pemain.pos.z);
  diinginkan.set(sasaran.x + Math.sin(kontrol.yaw) * cp * jarak, sasaran.y + sp * jarak, sasaran.z + Math.cos(kontrol.yaw) * cp * jarak);
  const tanah = tinggiTanahKamera(diinginkan.x, diinginkan.z); if (diinginkan.y < tanah + .5) diinginkan.y = tanah + .5;
  kamPos.lerp(diinginkan, 1 - Math.exp(-dt * 12));
  dunia.pasangKamera(kamera, kamPos, sasaran);

  dunia.ikuti(pemain.pos); dunia.perbarui(dt, detik); perbaruiSurvival(dt);
  if (dunia.malam !== malamTadi) { malamTadi = dunia.malam; if (malamTadi) toast('Hari mulai gelap. Nyalakan senter!'); }
  if (dunia.waktu !== faseTadi) { faseTadi = dunia.waktu; suara.musik(faseTadi); }

  // HUD
  $('v-sehat').style.width = pemain.sehat + '%'; $('v-stamina').style.width = pemain.stamina + '%'; $('v-stamina').classList.toggle('lelah', pemain.lelah);
  $('info').textContent = labelArea(-pemain.pos.z) + ' · ' + dunia.jamTeks + ' · ' + mdplZ(pemain.pos.z).toLocaleString('id-ID') + ' mdpl' + (kem ? ' · ' + kem.poin + ' poin · Summit ' + kem.summit : summit ? ' · Summit ' + summit : '');
  const dp = dunia.daftarPos.find(p => pemain.pos.distanceTo(p.pos) < 4.5), dekat = !!dp;
  if (dp && !dicapai.has(dp.no)) { dicapai.add(dp.no); if (!kem) pemain.kembali = { x: dp.kembali.x, z: dp.kembali.z, nama: 'Pos ' + dp.no + ' ' + dp.nama }; toast('Pos ' + dp.no + ' ' + dp.nama + ' tercapai', 'info'); suara.sfx('pos'); }
  if ((dp ? dp.no : 0) !== posTadi) { posTadi = dp ? dp.no : 0; masukPos(dp); }
  const g = $('gelembung'); g.hidden = !dekat;
  if (dekat) {
    g.textContent = 'Selamat datang di Pos ' + dp.no + ' ' + dp.nama + '. ' + (kem ? (kem.pos_aman.includes(dp.no) ? 'Pos ini sudah aman. Lanjutkan pendakianmu!' : 'Jawab ' + cfg.benar + ' soal benar berturut-turut untuk mengamankan pos.') : 'Masuk dengan Google untuk menjawab soal di pos.');
    tmp.copy(dp.pos); tmp.y += 2.2; ruteKeDunia(tmp.x, tmp.y, tmp.z, tmp); tmp.project(kamera);
    g.style.left = Math.max(140, Math.min(innerWidth - 140, (tmp.x * .5 + .5) * innerWidth)) + 'px'; g.style.top = Math.max(118, (-tmp.y * .5 + .5) * innerHeight) + 'px';
  }
  renderer.render(scene, kamera);
}
requestAnimationFrame(loop);
mulaiServer();

window.__uji = { suara, lajurPaksa,  get npc() { return npc; }, get pemain() { return pemain; }, dunia, kontrol, kamera, tinggiTanah: tinggiTanahKamera, get fps() { return fps; } };
