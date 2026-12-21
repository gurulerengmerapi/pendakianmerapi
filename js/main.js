import * as T from './vendor/three.module.min.js';
import { buatAvatar, tambahRansel } from './avatar.js';
import * as server from './server.js';
import { urlGambar, muatGambar, isiKaya, tanpaGambar } from './gambar.js';
import { Dunia, URUTAN_WAKTU, mdpl, tinggiTanah as tinggiTanahKamera, tinggiMedan, AIR_Y, modelJip, anginFase, mdplZ } from './dunia.js';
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

let gender = 'gender-1', avatar = null, pemain = null;
function buatPemain(g) {
  if (avatar) { scene.remove(avatar); }
  avatar = buatAvatar(tampilan(g), BARANG); tambahRansel(avatar);
  // senter: lampu sorot ke depan karakter
  const sorot = new T.SpotLight('#fff1b8', 140, 24, .55, .55, 1.2); sorot.position.set(.34, .55, .3); sorot.target.position.set(.34, -.2, 8);
  const lampu = new T.Group(); lampu.add(sorot, sorot.target); avatar.add(lampu); avatar.userData.lampu = lampu; lampu.visible = senterNyala;
  scene.add(avatar);
  const lama = pemain; pemain = new Pemain(avatar);
  if (lama) { pemain.pos.copy(lama.pos); pemain.sehat = lama.sehat; pemain.stamina = lama.stamina; pemain.hadap = lama.hadap; }
}
let senterNyala = false;
buatPemain(gender);

// ---------- kontrol dan HUD ----------
const kontrol = new Kontrol($('hud'), { joystick: $('stik'), knob: $('knob'), tombolLompat: $('lompat') });
kontrol.yaw = 0; kontrol.pitch = .32;

let toastTimer = 0;
const dicapai = new Set(); let siklusAngin = -1, summit = 0, dipuncak = false, waktuZona = 'pagi';
function toast(teks, jenis = 'info') {
  const t = $('toast'); t.textContent = teks; t.className = 'toast ' + jenis + ' tampil';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('tampil'), 2200);
}
$('s-senter').addEventListener('click', () => {
  senterNyala = !senterNyala; avatar.userData.lampu.visible = senterNyala; $('s-senter').classList.toggle('nyala', senterNyala);
});
let jedaBotol = 0;
$('s-botol').addEventListener('click', () => {
  if (jedaBotol > 0) return toast('Botol masih diisi lagi...');
  if (pemain.minum()) { jedaBotol = 8; $('s-botol').classList.add('jeda'); toast('Minum air, stamina pulih'); } else toast('Stamina masih penuh');
});
$('s-bendera').addEventListener('click', () => toast('Bendera nanti dipasang di pos yang diamankan'));
$('b-waktu').addEventListener('click', () => {
  const i = (URUTAN_WAKTU.indexOf(dunia.waktu) + 1) % URUTAN_WAKTU.length; dunia.setWaktu(URUTAN_WAKTU[i]);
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
$('b-pulang').addEventListener('click', async () => { if (kem) { try { kem = await server.rpc('pendakian_pulang', { p_profil: saya.id }); } catch (e) { return toast(e.message); } } pemain.pos.set(0, 0, 4); pemain.pos.y = tinggiTanahKamera(0, 4); pemain.aman.copy(pemain.pos); sinkronKembali(); pemain.vx = pemain.vz = pemain.vy = 0; dicapai.clear(); kamPos.set(0, 4, 12); toast('Kembali ke Klangon'); });
$('mulai').addEventListener('click', () => { $('awal').hidden = true; if (document.documentElement.requestFullscreen && !document.fullscreenElement) layarPenuh(); mulaiMain(); });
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
  setTimeout(() => { dunia.setWaktu(k); t.classList.remove('gelap'); if (k === 'malam') toast('Hari mulai gelap. Nyalakan senter!'); }, 450);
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
    if (!daftar.length) { $('ket-akun').textContent = 'Akun ini belum punya profil. Buat dulu di Ular Tangga GLM, lalu muat ulang halaman ini.'; $('mulai').textContent = 'Main sebagai tamu (tanpa soal dan poin)'; return; }
    saya = daftar[0];
    [cfg, kem] = await Promise.all([server.rpc('pendakian_info'), server.rpc('pendakian_masuk', { p_profil: saya.id })]);
    sinkronKembali(); summit = kem.summit;
    $('ket-akun').textContent = 'Halo, ' + saya.nama + ' · ' + kem.gelar + ' · ' + kem.poin + ' poin · ' + kem.summit + ' summit';
    $('mulai').textContent = 'Mulai mendaki';
  } catch (e) { saya = kem = null; $('ket-akun').textContent = e.message + ' (main sebagai tamu)'; $('mulai').textContent = 'Main sebagai tamu (tanpa soal dan poin)'; }
  finally { $('mulai').disabled = false; }
}
$('masuk-google').onclick = () => server.login().catch(e => { $('ket-akun').textContent = e.message; });
function mulaiMain() {
  const p = kem && kem.terakhir_aman ? dunia.daftarPos.find(x => x.no === kem.terakhir_aman) : null;
  if (!p) return mulaiJip();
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
      const b = document.createElement('button'); b.className = 'tombol opsi'; b.dataset.h = h; b.append(h + '. '); isiKaya(b, t); b.onclick = () => jawabSoal(h); $('soal-opsi').append(b);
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
    kem = r.kemajuan; sinkronKembali();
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
    kem = r.kemajuan; sinkronKembali(); dicapai.clear(); dunia.rayakan(dunia.puncakPos);
    toast('Puncak Merapi 2.930 mdpl! ' + (r.semua_pos ? 'Bonus +' + r.bonus + ' poin. ' : 'Amankan keenam pos untuk bonus. ') + 'Gelar: ' + kem.gelar);
  } catch (e) { toast(e.message); }
}

// ---------- pendaki lain (bayangan yang bergerak halus) ----------
const hantu = new Map();
function labelNama(nama) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c = cv.getContext('2d');
  c.font = '700 34px system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = 7; c.strokeStyle = 'rgba(15,23,42,.9)'; c.strokeText(nama, 128, 44, 244); c.fillStyle = '#fff'; c.fillText(nama, 128, 44, 244);
  const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), depthTest: false, transparent: true })); s.scale.set(2.6, .65, 1); s.position.y = 2.35; s.renderOrder = 10; return s;
}
function buatHantu(p) {
  const grup = buatAvatar(p.tampilan || {}, BARANG); grup.add(labelNama(p.nama)); grup.visible = false; grup.position.set(p.x, p.y, p.z); scene.add(grup);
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
  if (!kem || jip || document.hidden) return;
  const p = pemain.pos;
  server.rpc('pendakian_lapor', { p_profil: saya.id, p_x: +p.x.toFixed(2), p_y: +p.y.toFixed(2), p_z: +p.z.toFixed(2), p_hadap: +pemain.hadap.toFixed(2) }).catch(() => {});
  sinkronPendaki();
}, 3000);

// ---------- adegan jip: Klangon ke Pos 1 ----------
let jip = null;
function mulaiJip() {
  const m = modelJip(); scene.add(m); jip = { m, t: 0, y: tinggiMedan(0, 3) };
  avatar.visible = false; $('hud').style.visibility = 'hidden'; $('lewati-jip').hidden = false;
}
function akhiriJip() {
  scene.remove(jip.m); jip = null; $('lewati-jip').hidden = true; $('hud').style.visibility = ''; avatar.visible = true;
  pemain.pos.set(0, 0, -36); pemain.pos.y = tinggiTanahKamera(0, -36); pemain.aman.copy(pemain.pos);
  kontrol.yaw = 0; kontrol.pitch = .32; kamPos.set(0, 4, -30);
}
$('lewati-jip').addEventListener('click', () => { if (jip) akhiriJip(); });
function adeganJip(dt, detik) {
  jip.t += dt; const u = Math.min(1, jip.t / 8), e = u * u * (3 - 2 * u), z = 3 - 39 * e;
  jip.y += (Math.max(tinggiMedan(0, z), AIR_Y + .05) - jip.y) * (1 - Math.exp(-dt * 6));
  jip.m.position.set(0, jip.y, z); jip.m.userData.roda.forEach(r => { r.rotation.x -= dt * 14 * Math.sin(u * Math.PI); });
  kamera.position.set(5.5 - u * 2, jip.y + 2.4, z + 7.5); kamera.lookAt(0, jip.y + .9, z - 2);
  dunia.ikuti(jip.m.position); dunia.perbarui(dt, detik);
  if (u >= 1) akhiriJip();
}

// ---------- loop ----------
const sasaran = new T.Vector3(), diinginkan = new T.Vector3(), tmp = new T.Vector3();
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

  if (jeda) { renderer.render(scene, kamera); return; }
  if (jip) { adeganJip(dt, detik); renderer.render(scene, kamera); return; }
  const k = kontrol.baca();
  pemain.minta(k.arahX, k.arahZ, k.besar, k.lari, k.lompat);
  pemain.perbarui(dt, detik); perbaruiHantu(dt, detik);
  const pp = dunia.pocongPos; if (Math.hypot(pemain.pos.x - pp.x, pemain.pos.z - pp.z) < .95 && pemain.pos.y < pp.y + 1.5) pemain.serang('pocong');
  for (const b of dunia.batu) if (b.aktif && Math.hypot(pemain.pos.x - b.pos.x, pemain.pos.z - b.pos.z) < 1.3 && pemain.pos.y < b.pos.y + .9) pemain.serang('batu');
  for (const v of dunia.gas) if (v.aktif && Math.hypot(pemain.pos.x - v.x, pemain.pos.z - v.z) < 2.2 && pemain.pos.y < v.pos.y + 2.4) pemain.serang('gas');
  for (const v of dunia.bom) if (v.aktif && Math.hypot(pemain.pos.x - v.x, pemain.pos.z - v.z) < 1.8 && pemain.pos.y < v.pos.y + 1.5) pemain.serang('bom');
  const jp = pemain.pos.distanceTo(dunia.puncakPos);
  if (jp < 3.5 && !dipuncak) { dipuncak = true; if (kem) puncakServer(); else { summit++; dunia.rayakan(dunia.puncakPos); toast('Puncak Merapi 2.930 mdpl! Summit ke-' + summit, 'info'); } } else if (jp > 14) dipuncak = false;
  const fa = anginFase(detik), diTepi = pemain.pos.z < -198 && pemain.pos.z > -224; pemain.angin = fa === 2 && diTepi ? 2.6 : 0;
  if (fa === 1 && diTepi && siklusAngin !== Math.floor(detik / 5)) { siklusAngin = Math.floor(detik / 5); toast('Angin kencang! Geser menjauhi tepi jurang'); }
  jedaBotol = Math.max(0, jedaBotol - dt); if (!jedaBotol) $('s-botol').classList.remove('jeda');
  for (const p of pemain.peristiwa.splice(0)) { toast(p.teks, p.jenis); if (p.jenis === 'luka') kilatSisa = .45; }
  $('darah').style.opacity = kilatSisa > 0 ? Math.min(1, kilatSisa * 2) : 0; kilatSisa = Math.max(0, kilatSisa - dt);

  // kamera orbit di belakang pemain
  const jarak = 6.4, cp = Math.cos(kontrol.pitch), sp = Math.sin(kontrol.pitch);
  sasaranY += (pemain.pos.y + 1.25 - sasaranY) * (1 - Math.exp(-dt * 9));
  sasaran.set(pemain.pos.x, sasaranY, pemain.pos.z);
  diinginkan.set(sasaran.x + Math.sin(kontrol.yaw) * cp * jarak, sasaran.y + sp * jarak, sasaran.z + Math.cos(kontrol.yaw) * cp * jarak);
  const tanah = tinggiTanahKamera(diinginkan.x, diinginkan.z); if (diinginkan.y < tanah + .5) diinginkan.y = tanah + .5;
  kamPos.lerp(diinginkan, 1 - Math.exp(-dt * 12));
  kamera.position.copy(kamPos); kamera.lookAt(sasaran);

  dunia.ikuti(pemain.pos); dunia.perbarui(dt, detik);

  // HUD
  $('v-sehat').style.width = pemain.sehat + '%'; $('v-stamina').style.width = pemain.stamina + '%'; $('v-stamina').classList.toggle('lelah', pemain.lelah);
  const zz = pemain.pos.z, wz = zz > -84 ? 'pagi' : zz > -148 ? 'sore' : 'malam'; if (wz !== waktuZona) { waktuZona = wz; ubahWaktu(wz); } $('info').textContent = (zz > -14 ? 'Bukit Klangon' : zz > -47 ? 'Kali Kuning' : zz > -62 ? 'Menuju Pos 2' : zz > -84 ? 'Kaliadem' : zz > -98 ? 'Menuju Pos 3' : zz > -112 ? 'Batas Vegetasi' : zz > -134 ? 'Menuju Pos 4' : zz > -148 ? 'Watu Gajah' : zz > -172 ? 'Menuju Pos 5' : zz > -196 ? 'Pasar Bubrah' : zz > -224 ? 'Menuju Pos 6' : zz > -244 ? 'Dataran Memorial' : zz > -262 ? 'Menuju Puncak' : 'Puncak Merapi') + ' · ' + dunia.namaWaktu + ' · ' + mdplZ(pemain.pos.z).toLocaleString('id-ID') + ' mdpl' + (kem ? ' · ' + kem.poin + ' poin · Summit ' + kem.summit : summit ? ' · Summit ' + summit : '');
  const dp = dunia.daftarPos.find(p => pemain.pos.distanceTo(p.pos) < 4.5), dekat = !!dp;
  if (dp && !dicapai.has(dp.no)) { dicapai.add(dp.no); if (!kem) pemain.kembali = { x: dp.kembali.x, z: dp.kembali.z, nama: 'Pos ' + dp.no + ' ' + dp.nama }; toast('Pos ' + dp.no + ' ' + dp.nama + ' tercapai', 'info'); }
  if ((dp ? dp.no : 0) !== posTadi) { posTadi = dp ? dp.no : 0; masukPos(dp); }
  const g = $('gelembung'); g.hidden = !dekat;
  if (dekat) {
    g.textContent = 'Selamat datang di Pos ' + dp.no + ' ' + dp.nama + '. ' + (kem ? (kem.pos_aman.includes(dp.no) ? 'Pos ini sudah aman. Lanjutkan pendakianmu!' : 'Jawab ' + cfg.benar + ' soal benar berturut-turut untuk mengamankan pos.') : 'Masuk dengan Google untuk menjawab soal di pos.');
    tmp.copy(dp.pos); tmp.y += 2.2; tmp.project(kamera);
    g.style.left = Math.max(140, Math.min(innerWidth - 140, (tmp.x * .5 + .5) * innerWidth)) + 'px'; g.style.top = Math.max(118, (-tmp.y * .5 + .5) * innerHeight) + 'px';
  }
  renderer.render(scene, kamera);
}
requestAnimationFrame(loop);
mulaiServer();

window.__uji = { get pemain() { return pemain; }, dunia, kontrol, kamera, tinggiTanah: tinggiTanahKamera, get fps() { return fps; } };
