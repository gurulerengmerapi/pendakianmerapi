// Dunia Pendakian Merapi (rute berkelok sekitar 1.700 m). Koordinat di berkas ini adalah koordinat rute: x = samping, z = -jarak tempuh (lihat rute.js).
import * as T from './vendor/three.module.min.js';
import { modelGuru } from './avatar.js';
import { PANJANG, ruteKeDunia, pasangWarp } from './rute.js';
pasangWarp(T);

export const PUNCAK_S = 1644;
export const BATAS = { x: 21, zMin: -(PUNCAK_S + 36), zMax: 10 };
export const POS_DATA = [[1, 'Kali Kuning', 252], [2, 'Kaliadem', 444], [3, 'Batas Vegetasi', 648], [4, 'Watu Gajah', 864], [5, 'Pasar Bubrah', 1134], [6, 'Dataran Memorial', 1416]];
// Embusan angin di tebing berangin: 0 = tenang, 1 = peringatan (1,2 detik), 2 = embusan (2,2 detik); siklus 5 detik.
export const anginFase = kini => { const t = kini % 5; return t < 1.2 ? 1 : t < 3.4 ? 2 : 0; };

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const jendela = (a, b, s, r = 6) => smooth(a - r, a, s) * (1 - smooth(b, b + r, s));   // 1 di dalam [a, b], turun halus di tepinya
function acak(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- DATA RINTANGAN (jarak tempuh s dalam meter dari Klangon) ----------
const SUNGAI = [{ s: 78, w: 4.3, d: 2.0 }, { s: 211, w: 15, d: 2.6 }, { s: 810, w: 20, d: 3.4 }];   // air: batu pijakan, rangkaian batang kayu, jembatan gantung
const JEMBATAN = [{ s: 300, w: 8, gaya: 'tali', u: .45, jurang: true }, { s: 810, w: 20, gaya: 'gantung', u: 1.15 }, { s: 1040, w: 6, gaya: 'tangga', u: .5, jurang: true }, { s: 1450, w: 15, gaya: 'zigzag', u: .45, jurang: true }];
const JURANG = JEMBATAN.filter(j => j.jurang);
export const LUMPUR = [[325, 380]], KABUT = [[450, 600]], TEBING = [1345, 1405], LAVA = [1275, 1335], LORONG = [575, 620];
const TANJAKAN = [{ s0: 500, s1: 565, h: 9 }, { s0: 575, s1: 620, h: 4 }, { s0: 626, s1: 640, h: 2.6 }, { s0: 1480, s1: 1620, h: 14 }];
const POCONG = [[240, 9, 0], [428, 10, 1.7], [1170, 10, .6], [1198, 8, 2.4], [1462, 10, 1.1]];   // [s, lebar ayun, fase]
const POHON_TUMBANG = [112, 140, 178, 392, 408, 1195, 1225];
const BATU_LONGSOR = [{ s0: 505, s1: 565, lajur: [-5, 0, 5], laju: 8 }, { s0: 1505, s1: 1585, lajur: [-7, -2, 3, 8], laju: 9 }];
const GAS = [...[[-6, 700], [3, 716], [-3, 732], [5, 748], [-5, 764], [2, 780]], ...[[-5, 1596], [3, 1606], [-2, 1616], [6, 1626]]];
const rBom = acak(31), BOM = [[915, 1010, 14], [1215, 1262, 12], [1535, 1580, 14]].flatMap(([a, b, j]) => { const o = []; for (let s = a; s < b; s += j) o.push([(rBom() - .5) * 13, s + rBom() * 4, rBom() * 4.5]); return o; });
export const MUDAH_KAWAH = 1660;

// ---------- MEDAN ----------
export function tinggiMedan(x, z) {
  const s = -z, u = x;
  const awal = smooth(4, 18, s);
  let datar = 1;
  for (const r of SUNGAI) datar = Math.min(datar, 1 - (1 - smooth(r.w + 1, r.w + 9, Math.abs(s - r.s))) * .85);
  for (const j of JURANG) datar = Math.min(datar, 1 - (1 - smooth(j.w + 2, j.w + 9, Math.abs(s - j.s))) * .85);
  for (const p of POS_DATA) datar = Math.min(datar, 1 - (1 - smooth(10, 17, Math.abs(s - p[2]))) * .9);
  datar = Math.min(datar, 1 - jendela(LAVA[0], LAVA[1], s) * .85, 1 - jendela(TEBING[0], TEBING[1], s) * .6, 1 - jendela(LORONG[0], LORONG[1], s) * .6);
  const ujung = 1 - smooth(1600, 1640, s);
  let h = Math.max(0, s) * .034 + (Math.sin(u * .13 + s * .07) * .55 + Math.sin(u * .05 - s * .11) * .8 + Math.sin(u * .31 + s * .23) * .18 + Math.sin(s * .019 + u * .01) * 1.5) * awal * datar * ujung;
  h += Math.pow(Math.max(0, Math.abs(u) - 17) / 9, 1.5) * 4;                                  // dinding di kiri dan kanan jalur
  for (const r of SUNGAI) h -= (1 - smooth(r.w * .7, r.w * 1.21, Math.abs(s - r.s))) * r.d;
  for (const j of JURANG) h -= (1 - smooth(j.w - 1.3, j.w, Math.abs(s - j.s))) * 3.6;
  h -= smooth(-6, -3, u) * jendela(TEBING[0], TEBING[1], s) * 9;                               // tebing di sisi kanan
  h -= jendela(LAVA[0], LAVA[1], s) * smooth(1.2, 2.4, Math.abs(u)) * (1 - smooth(6.5, 9.5, Math.abs(u))) * 3.4;   // kolam lava di kedua sisi jalur sempit
  h += jendela(LORONG[0], LORONG[1], s) * smooth(3.4, 5.6, Math.abs(u)) * 5.5;                // lorong curam
  for (const t of TANJAKAN) h += smooth(t.s0, t.s1, s) * t.h;
  return h;
}

// Penghalang yang bisa diinjak. top berupa angka atau fungsi (x, z). Disimpan per 20 m agar pencarian cepat.
const penghalang = [], BIN = 20, bins = new Map();
function kotak(x0, x1, z0, z1, top) { const o = { x0, x1, z0, z1, top }; penghalang.push(o); for (let b = Math.floor(-z1 / BIN); b <= Math.floor(-z0 / BIN); b++) { if (!bins.has(b)) bins.set(b, []); bins.get(b).push(o); } return o; }
export function tinggiTanah(x, z) {
  let y = tinggiMedan(x, z);
  const L = bins.get(Math.floor(-z / BIN));
  if (L) for (const p of L) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) { const t = typeof p.top === 'function' ? p.top(x, z) : p.top; if (t > y) y = t; }
  return y;
}

const airData = SUNGAI.map(r => ({ ...r, y: Math.min(tinggiMedan(0, -(r.s - r.w * 1.3 - 2)), tinggiMedan(0, -(r.s + r.w * 1.3 + 2))) - .45 }));
const jembatanData = JEMBATAN.map(j => { const d = j.gaya === 'gantung' ? j.w * .21 + 1.2 : 1.2; return { ...j, atas: tinggiMedan(0, -(j.s - j.w - d)), bawah: tinggiMedan(0, -(j.s + j.w + d)) }; });   // tinggi tepi diukur di luar lekukan danau
const deckY = (j, z) => j.atas + (j.bawah - j.atas) * Math.max(0, Math.min(1, (-z - (j.s - j.w)) / (2 * j.w)));
const lavaY = tinggiMedan(0, -(LAVA[0] + LAVA[1]) / 2) - 2.5;
export const tinggiAir = z => { const s = -z; for (const r of airData) if (Math.abs(s - r.s) < r.w) return r.y; return -Infinity; };
export const jarakSungai = z => { const s = -z; let d = 1e9; for (const r of airData) d = Math.min(d, Math.max(0, Math.abs(s - r.s) - r.w)); return d; };
export const lumpurDi = z => LUMPUR.some(([a, b]) => -z > a && -z < b);
export const kabutDi = z => Math.max(0, ...KABUT.map(([a, b]) => jendela(a, b, -z, 25)));
export const diTebing = z => -z > TEBING[0] && -z < TEBING[1];

export function zona(x, z, y) {
  const s = -z;
  for (const r of airData) if (Math.abs(s - r.s) < r.w && y < r.y + .1) return 'air';
  for (const j of jembatanData) if (j.jurang && Math.abs(s - j.s) < j.w - .6 && y < deckY(j, z) - 1.3) return 'jurang';
  if (x > -3 && s > TEBING[0] + 1 && s < TEBING[1] - 1 && y < tinggiMedan(-9, z) - 3) return 'jurang';
  if (s > LAVA[0] && s < LAVA[1] && Math.abs(x) < 9.5 && y < lavaY + .2) return 'lava';
  return '';
}
// Titik yang boleh dijadikan tempat kembali: jauh dari air, jurang, tebing, dan lava.
export function aman(x, z) {
  const s = -z;
  for (const r of airData) if (Math.abs(s - r.s) < r.w + 1.6) return false;
  for (const j of JEMBATAN) if (Math.abs(s - j.s) < j.w + 1.2) return false;
  if (x > -8 && s > TEBING[0] - 1 && s < TEBING[1] + 1) return false;
  if (s > LAVA[0] - 2 && s < LAVA[1] + 2 && Math.abs(x) > 1) return false;
  return true;
}

export const mdplZ = z => Math.round(1050 + 1880 * Math.min(1, Math.max(0, -z / PUNCAK_S)));   // naik rata dari Klangon 1.050 ke puncak 2.930 (angka pos di antaranya perkiraan)
export function mdpl(y) { return Math.round(1050 + y * 22); }
// Untuk NPC: lajur yang harus diikuti di jembatan, rangkaian batang kayu, dan jalur lava (null = bebas).
export function lajurPaksa(s) {
  for (const j of jembatanData) if (Math.abs(s - j.s) < j.w + 1) return j.gaya === 'zigzag' ? (Math.floor((j.s + j.w - s) / 5) % 2 ? 1.5 : -1.5) : 0;
  const r = airData[1], z0 = r.s - r.w + 1.5; if (s > z0 - .5 && s < z0 + 4 * 6.5) return [-.4, .4, -.3, .4][Math.max(0, Math.min(3, Math.floor((s - z0) / 6.5)))];
  if (s > LAVA[0] - 6 && s < LAVA[1] + 6) return 0;
  return null;
}

// ---------- BAHAN DAN MODEL ----------
const cacheBahan = {};
const bahan = (warna, o = {}) => cacheBahan[warna + JSON.stringify(o)] ||= new T.MeshStandardMaterial({ color: warna, roughness: 1, flatShading: true, ...o });
const KAYU = '#8a5a33', KAYU_G = '#5e3a1f', JINGGA = '#b5651d';
const bentuk = (g, m, x, y, z, ry = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; return o; };
const kotakG = (w, h, d) => new T.BoxGeometry(w, h, d);
function tali(a, b, m = bahan('#c9a36a')) {   // tali tipis dari titik a ke titik b
  const d = new T.Vector3().subVectors(b, a), L = d.length(), o = new T.Mesh(new T.CylinderGeometry(.035, .035, L, 4), m);
  o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return o;
}
function obor(tinggi = 1.7) {   // obor berapi: tongkat dan api menyala (tanpa lampu asli agar ringan)
  const g = new T.Group(); g.add(bentuk(new T.CylinderGeometry(.05, .065, tinggi, 5), bahan(KAYU_G), 0, tinggi / 2, 0));
  const api = new T.Mesh(new T.ConeGeometry(.15, .55, 6), new T.MeshBasicMaterial({ color: '#ffb02e' })); api.position.y = tinggi + .25; g.add(api); g.userData.api = api; return g;
}
function teksKanvas(baris, w, h, latar, tinta, ukuran) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
  c.fillStyle = latar; c.fillRect(0, 0, w, h); c.strokeStyle = tinta; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10);
  c.fillStyle = tinta; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 ' + ukuran + 'px system-ui, sans-serif';
  baris.forEach((t, i) => c.fillText(t, w / 2, h * (i + 1) / (baris.length + 1), w - 24));
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; return tex;
}
function rambu(baris, latar = '#f2c200', tinta = '#1a1a1a') {   // rambu peringatan: tiang dan papan bertulis
  const g = new T.Group();
  g.add(bentuk(kotakG(.1, 2.2, .1), bahan('#555a60'), 0, 1.1, 0));
  const pl = new T.Mesh(kotakG(1.9, 1.15, .07), new T.MeshStandardMaterial({ map: teksKanvas(baris, 320, 170, latar, tinta, baris.length > 2 ? 34 : 40), roughness: 1 })); pl.position.y = 2.2; pl.castShadow = true; g.add(pl); return g;
}
function modelPondok(atap) {
  const g = new T.Group();
  g.add(bentuk(kotakG(6.4, .3, 4.6), bahan(KAYU), 0, .15, 0));
  for (const [x, z] of [[-3, -2.1], [3, -2.1], [-3, 2.1], [3, 2.1]]) g.add(bentuk(new T.CylinderGeometry(.14, .16, 2.7, 6), bahan(KAYU_G), x, 1.6, z));
  g.add(bentuk(kotakG(6.2, 2.4, .15), bahan('#6f4a2b'), 0, 1.5, -2.25));
  const a = bentuk(new T.ConeGeometry(4.6, 2, 4), bahan(atap), 0, 3.95, 0, Math.PI / 4); a.scale.set(1.1, 1, .78); g.add(a);
  const lampu = new T.Mesh(new T.SphereGeometry(.2, 8, 6), new T.MeshBasicMaterial({ color: '#ffd27a' })); lampu.position.set(0, 2.45, 1.9); g.add(lampu);
  g.add(bentuk(kotakG(1.6, .5, .08), bahan('#f1e2b8'), 0, 3.2, 2.35));
  return g;
}
function modelWarung(warna) {
  const g = new T.Group();
  g.add(bentuk(kotakG(2.8, 1.05, 1.2), bahan(KAYU), 0, .52, 0));
  g.add(bentuk(kotakG(3, .1, 1.4), bahan(KAYU_G), 0, 1.08, 0));
  for (const [x, c] of [[-.9, '#e0412e'], [-.3, '#f2c200'], [.3, '#3aa655'], [.9, '#3a7bd5']]) g.add(bentuk(kotakG(.4, .35, .4), bahan(c), x, 1.33, 0));
  g.add(bentuk(new T.CylinderGeometry(.05, .05, 2.7, 5), bahan('#d8d0c0'), 0, 1.35, -.7));
  g.add(bentuk(new T.ConeGeometry(2, .7, 8), bahan(warna), 0, 2.85, -.7));
  return g;
}
function modelTunggul() { const g = new T.Group(); g.add(bentuk(new T.CylinderGeometry(.75, .8, .8, 8), bahan(KAYU_G), 0, .4, 0)); for (const a of [0, 2.1, 4.2]) g.add(bentuk(new T.CylinderGeometry(.38, .42, .42, 7), bahan('#7a5230'), Math.cos(a) * 1.5, .21, Math.sin(a) * 1.5)); return g; }
// Pocong gaya kartun: kain putih, tali di leher dan kaki, mata hitam besar.
function modelPocong() {
  const g = new T.Group(), kain = new T.MeshStandardMaterial({ color: '#f4f1e8', roughness: .95 }), tali = new T.MeshStandardMaterial({ color: '#b89a63', roughness: 1 }), hitam = new T.MeshBasicMaterial({ color: '#111111' });
  const badan = new T.Mesh(new T.CylinderGeometry(.34, .46, 1.15, 12), kain); badan.position.y = .62; badan.castShadow = true; g.add(badan);
  const kepala = new T.Mesh(new T.SphereGeometry(.36, 14, 12), kain); kepala.position.y = 1.5; kepala.castShadow = true; g.add(kepala);
  for (const [y, r] of [[1.13, .36], [.1, .47]]) { const t = new T.Mesh(new T.TorusGeometry(r, .035, 6, 16), tali); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); }
  for (const sx of [-1, 1]) { const m = new T.Mesh(new T.SphereGeometry(.075, 8, 8), hitam); m.position.set(sx * .14, 1.55, .32); g.add(m); }
  g.scale.setScalar(1.1);
  return g;
}

// Papan nama pos (tiang kayu dan papan bertulis).
function papanPos(judul, sub) {
  const g = new T.Group(), tiang = new T.Mesh(new T.BoxGeometry(.12, 1.5, .12), new T.MeshStandardMaterial({ color: '#5e3a1f', roughness: 1 })); tiang.position.y = .75; g.add(tiang);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d');
  c.fillStyle = '#7c4a24'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#f5deb3'; c.lineWidth = 6; c.strokeRect(6, 6, 244, 116);
  c.fillStyle = '#fff4d6'; c.textAlign = 'center'; c.font = '700 44px system-ui, sans-serif'; c.fillText(judul, 128, 62); c.font = '600 28px system-ui, sans-serif'; c.fillText(sub, 128, 100, 220);
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
  const pl = new T.Mesh(new T.BoxGeometry(1.6, .8, .08), new T.MeshStandardMaterial({ map: tex, roughness: 1 })); pl.position.y = 1.55; pl.castShadow = true; g.add(pl);
  return g;
}

function bendera(scene, bx, bz, by) {
  const tb = new T.Mesh(new T.CylinderGeometry(.05, .06, 4.2, 6), new T.MeshStandardMaterial({ color: '#5e3a1f', roughness: 1 })); tb.position.set(bx, by + 2.1, bz); tb.castShadow = true; scene.add(tb);
  for (const [wr, dy] of [['#d62828', .3], ['#ffffff', -.3]]) { const k = new T.Mesh(new T.BoxGeometry(1.5, .6, .04), new T.MeshStandardMaterial({ color: wr, roughness: 1 })); k.position.set(bx + .78, by + 3.7 + dy, bz); k.castShadow = true; scene.add(k); }
}


// ---------- WAKTU HARI (jam berjalan) ----------
const W = {
  malam: { langit: '#0e1a40', kabut: '#101c42', dekat: 8, jauh: 72, hemiL: '#7088d8', hemiB: '#141a2c', hemi: .9, matahari: '#a9bfff', sinar: .8, arah: [.4, .8, .2] },
  fajar: { langit: '#f2b896', kabut: '#f0c8aa', dekat: 18, jauh: 105, hemiL: '#ffd9c0', hemiB: '#5a5a50', hemi: .8, matahari: '#ffb27a', sinar: 1.4, arah: [-.9, .3, .3] },
  pagi:  { langit: '#bfe3ff', kabut: '#d9eefc', dekat: 30, jauh: 150, hemiL: '#ffffff', hemiB: '#6b8f5a', hemi: 1.15, matahari: '#fff3d6', sinar: 2.4, arah: [-.5, .8, .35] },
  siang: { langit: '#7cc4f5', kabut: '#d4ecfa', dekat: 40, jauh: 170, hemiL: '#ffffff', hemiB: '#6b8f5a', hemi: 1.3, matahari: '#ffffff', sinar: 2.8, arah: [-.25, .95, .2] },
  sore:  { langit: '#f4b183', kabut: '#f5c49b', dekat: 24, jauh: 120, hemiL: '#ffd9b0', hemiB: '#6b5a4a', hemi: .95, matahari: '#ff9a4d', sinar: 1.9, arah: [-.9, .35, .3] },
  senja: { langit: '#c06a6a', kabut: '#c98a80', dekat: 14, jauh: 95, hemiL: '#e0a0a0', hemiB: '#4a3a46', hemi: .7, matahari: '#ff6a3a', sinar: 1.1, arah: [-.95, .18, .3] }
};
const KUNCI_JAM = [[0, 'malam'], [300, 'malam'], [360, 'fajar'], [420, 'pagi'], [720, 'siang'], [960, 'sore'], [1065, 'senja'], [1140, 'malam'], [1440, 'malam']];
export const URUTAN_WAKTU = ['pagi', 'sore', 'malam'];
const JAM_AWAL = { pagi: 420, sore: 990, malam: 1200 };
export const JAM_PER_DETIK = 1.4;
const OFS = 40;   // potongan medan pertama mulai 40 m sebelum garis Klangon   // menit di dalam game per detik sungguhan: satu pendakian penuh sekitar 10 sampai 15 menit, dari pagi sampai malam

export class Dunia {
  #tAtur = 0;
  constructor() {
    this.scene = new T.Scene(); this.penghalang = penghalang;
    this.menit = 420; this.waktu = 'pagi'; this.konfeti = []; this.obors = []; this.airs = []; this.gurus = []; this.pocongs = []; this.batu = []; this.gas = []; this.bom = []; this.garis = []; this.daftarPos = [];
    this.posDunia = new T.Vector3(); this.kabutF = 0; this.fogDasar = { dekat: 30, jauh: 150 };
    this.chunks = Array.from({ length: Math.ceil((PANJANG + 60 + OFS) / 60) }, (_, c) => { const g = new T.Group(); g.userData.mid = ruteKeDunia(0, 0, -(c * 60 - OFS + 30), new T.Vector3()); this.scene.add(g); return g; });
    this.#cahaya(); this.#langit(); this.#medan(); this.#air(); this.#jembatan(); this.#rangkaianBatang(); this.#pohon(); this.#gerbang(); this.#rambu(); this.#pos(); this.#rintangan(); this.#kawasanAkhir();
    this.aturJam(this.menit);
  }
  idx(s) { return Math.max(0, Math.min(this.chunks.length - 1, Math.floor((s + OFS) / 60))); }
  tambah(o, z) { this.chunks[this.idx(-z)].add(o); return o; }

  // --- medan: satu jaring per potongan 60 m, lebar 60 m (x = -30 sampai 30) ---
  #medan() {
    const rnd = acak(7), c = new T.Color(), nu = 40, ns = 40, W2 = 30;
    for (let k = 0; k < this.chunks.length; k++) {
      const s0 = k * 60 - OFS, n = (nu + 1) * (ns + 1), pos = new Float32Array(n * 3), warna = new Float32Array(n * 3), idx = [];
      for (let i = 0; i <= ns; i++) for (let j = 0; j <= nu; j++) {
        const u = -W2 + 2 * W2 * j / nu, s = s0 + 60 * i / ns, z = -s, y = tinggiMedan(u, z), q = (i * (nu + 1) + j) * 3;
        pos[q] = u; pos[q + 1] = y; pos[q + 2] = z;
        this.#warna(c, u, s, Math.hypot(tinggiMedan(u + .75, z) - y, tinggiMedan(u, z - .75) - y) / .75, rnd);
        warna[q] = c.r; warna[q + 1] = c.g; warna[q + 2] = c.b;
      }
      for (let i = 0; i < ns; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j, b = a + 1, cc = a + nu + 1, d = cc + 1; idx.push(a, b, cc, b, d, cc); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(warna, 3)); g.setIndex(idx);
      const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 })); m.receiveShadow = true; this.chunks[k].add(m);
    }
  }
  #warna(c, u, s, lereng, rnd) {
    const au = Math.abs(u);
    c.copy(rnd() < .5 ? WARNA.a : WARNA.b);
    if (rnd() < .07 && s > 80 && s < 640) c.lerp(WARNA.daun, .55);                                // daun gugur jingga di hutan
    c.lerp(WARNA.kering, smooth(560, 900, s) * .7);
    c.lerp(WARNA.abu, smooth(900, 1100, s) * .8);                                                  // pasir dan batu vulkanik
    c.lerp(WARNA.hutan, smooth(17, 24, au) * .8 * (1 - smooth(900, 1100, s)));
    c.lerp(WARNA.tanah, (1 - smooth(1.2, 2.6, au)) * .85 * (s > -6 ? 1 : 0));                     // jalur setapak
    c.lerp(WARNA.jalurAbu, (1 - smooth(1.2, 2.6, au)) * .8 * smooth(900, 1100, s));
    const lm = Math.max(0, ...LUMPUR.map(([a, b]) => jendela(a, b, s, 10))); c.lerp(WARNA.lumpur, lm * smooth(14, 8, au) * .9);
    c.lerp(WARNA.lorong, jendela(LORONG[0], LORONG[1], s, 4) * smooth(3.4, 5.6, au) * .75);
    c.lerp(WARNA.batu, smooth(.45, .9, lereng));
    for (const r of SUNGAI) if (Math.abs(s - r.s) < r.w * 1.25) c.lerp(WARNA.dasar, .6);
    for (const j of JURANG) if (Math.abs(s - j.s) < j.w) c.lerp(WARNA.dasar, .6);
    c.lerp(WARNA.gelap, jendela(LAVA[0], LAVA[1], s, 4) * smooth(1.4, 3, au) * .9);
  }
  #air() {
    airData.forEach((r, i) => {
      const m = new T.Mesh(new T.PlaneGeometry(60, r.w * 2 + 2), new T.MeshStandardMaterial({ color: r.w > 10 ? '#2a8fb8' : '#35a2d8', transparent: true, opacity: .8, roughness: .15, metalness: .1 }));
      m.rotation.x = -Math.PI / 2; m.position.set(0, r.y, -r.s); m.receiveShadow = true; m.userData.y0 = r.y; this.airs.push(m); this.tambah(m, -r.s);
    });
    // batu pijakan di sungai dangkal
    const mBatu = [bahan('#8f8c87'), bahan('#77746f')], r = airData[0];
    [[0, -3.7], [.5, -1.9], [-.4, -.1], [.3, 1.7], [0, 3.5]].forEach(([x, dz], i) => {
      const z = -r.s + dz, top = r.y + .3, dasar = r.y - 1.6, tinggi = top - dasar, o = bentuk(new T.CylinderGeometry(.68, .84, tinggi, 6), mBatu[i % 2], x, dasar + tinggi / 2, z, i * 1.1);
      this.tambah(o, z); kotak(x - .7, x + .7, z - .7, z + .7, top);
    });
  }

  // --- jembatan: tali (balok tunggal dengan gerbang dan tali), gantung (papan panjang berpagar besi), tangga rebah, balok zig-zag ---
  #jembatan() {
    for (const j of jembatanData) {
      const L = 2 * j.w, g = new T.Group(); g.position.set(0, (j.atas + j.bawah) / 2, -j.s); g.rotation.x = Math.atan2(j.bawah - j.atas, L);
      const zMin = -(j.s + j.w), zMax = -(j.s - j.w), top = (x, z) => deckY(j, z);
      const balok = (panjang, x, zl) => g.add(bentuk(new T.CylinderGeometry(.55, .58, panjang, 8), bahan(JINGGA), x, -.55, zl));
      if (j.gaya === 'tali') {
        const b = bentuk(new T.CylinderGeometry(.45, .47, L, 8), bahan(JINGGA), 0, -.45, 0); b.rotation.x = Math.PI / 2; g.add(b);
        kotak(-j.u, j.u, zMin, zMax, top);
        for (const sisi of [-1, 1]) {   // gerbang di kedua ujung dan tali menjuntai ke balok
          const zA = sisi > 0 ? zMax + 1.4 : zMin - 1.4, yA = tinggiMedan(0, zA);
          for (const x of [-3.4, 3.4]) this.tambah(bentuk(kotakG(.5, 5.4, .5), bahan(JINGGA), x, yA + 2.7, zA), zA);
          this.tambah(bentuk(kotakG(7.4, .5, .5), bahan(JINGGA), 0, yA + 5.4, zA), zA);
          for (const x of [-3.4, 3.4]) { const o = obor(1.4); o.position.set(x, yA + 5.7, zA); this.obors.push(o); this.tambah(o, zA); }
          for (const x of [-3.4, 3.4]) for (let k = 1; k <= 7; k++) { const zt = sisi > 0 ? zMax - k * L / 8 : zMin + k * L / 8; this.tambah(tali(new T.Vector3(x, yA + 5.4, zA), new T.Vector3(0, deckY(j, zt) - .1, zt)), zt); }
        }
      } else if (j.gaya === 'gantung') {
        const n = Math.floor(L / .72);
        for (let i = 0; i < n; i++) g.add(bentuk(kotakG(2.5, .12, .56), bahan(i % 3 ? KAYU : KAYU_G), 0, -.05, -L / 2 + (i + .5) * L / n));
        for (const x of [-1.3, 1.3]) {
          g.add(bentuk(kotakG(.1, .1, L), bahan('#2b2f33'), x, 1.05, 0));
          for (let i = 0; i <= 12; i++) g.add(bentuk(kotakG(.09, 1.1, .09), bahan('#2b2f33'), x, .5, -L / 2 + i * L / 12));
          for (const e of [-1, 1]) g.add(bentuk(kotakG(.3, 6.2, .3), bahan('#4a3220'), x * 1.15, 3, e * (L / 2 + .6)));
        }
        for (const e of [-1, 1]) { g.add(bentuk(kotakG(3.8, .35, .35), bahan('#4a3220'), 0, 6.1, e * (L / 2 + .6))); for (const x of [-1.5, 1.5]) { const o = obor(1.2); o.position.set(x, 6.3, e * (L / 2 + .6)); g.add(o); this.obors.push(o); } }
        kotak(-j.u, j.u, zMin, zMax, top);
        for (const [za, zb, yt] of [[zMax - 1.2, zMax + 5, j.atas], [zMin - 5, zMin + 1.2, j.bawah]]) {   // dermaga di kedua ujung, karena tepi danau menurun
          this.tambah(bentuk(kotakG(8, .5, zb - za), bahan(KAYU), 0, yt - .25, (za + zb) / 2), (za + zb) / 2); kotak(-4, 4, za, zb, yt);
        }
      } else if (j.gaya === 'tangga') {
        for (const x of [-.4, .4]) g.add(bentuk(kotakG(.08, .14, L), bahan('#e8d9b0'), x, -.04, 0));
        const n = Math.floor(L / .34); for (let i = 0; i < n; i++) g.add(bentuk(kotakG(.84, .05, .05), bahan('#f1e6c6'), 0, 0, -L / 2 + (i + .5) * L / n));
        kotak(-j.u, j.u, zMin, zMax, top);
      } else if (j.gaya === 'zigzag') {
        const seg = 5, n = Math.floor(L / seg);
        for (let i = 0; i < n; i++) {
          const ui = i % 2 ? 1.5 : -1.5, zc = -L / 2 + (i + .5) * seg;
          balok(seg + .6, ui, zc).rotation.x = Math.PI / 2;
          kotak(ui - .6, ui + .6, -j.s + zc - seg / 2 - .1, -j.s + zc + seg / 2 + .1, top);
          if (i < n - 1) { const zb = -L / 2 + (i + 1) * seg, c = balok(3.9, 0, zb); c.rotation.z = Math.PI / 2; kotak(-2.2, 2.2, -j.s + zb - .62, -j.s + zb + .62, top); }
        }
      }
      this.tambah(g, -j.s);
      for (const z of [zMin - 3, zMax + 3]) for (const x of [-4.5, 4.5]) { const o = obor(1.7); o.position.set(x, tinggiMedan(x, z), z); this.obors.push(o); this.tambah(o, z); }
    }
  }
  // rangkaian batang kayu di atas danau pertama: ada celah yang harus dilompati
  #rangkaianBatang() {
    const r = airData[1], z0 = r.s - r.w + 1.5, us = [-.4, .4, -.3, .4];
    for (const [a0, b0] of [[r.s - r.w - 1.5, r.s - r.w + 2.2], [r.s + r.w - 3, r.s + r.w + 1.5]]) {   // dermaga kayu di kedua ujung agar pemain bisa naik ke batang pertama
      const zc = -(a0 + b0) / 2, top = r.y + .5; this.tambah(bentuk(kotakG(8, .5, b0 - a0), bahan(KAYU), 0, top - .25, zc), zc); kotak(-4, 4, -b0, -a0, top);
    }
    us.forEach((u, i) => {
      const zc = -(z0 + 2.8 + i * 6.5), top = r.y + .55, b = bentuk(new T.CylinderGeometry(.55, .57, 5.6, 8), bahan(JINGGA), u, top - .55, zc); b.rotation.x = Math.PI / 2;
      this.tambah(b, zc); kotak(u - .55, u + .55, zc - 2.8, zc + 2.8, top);
    });
  }

  // --- pohon, batu hias, dan pohon tumbang ---
  #pohon() {
    const rnd = acak(11), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3();
    const gD = new T.ConeGeometry(1, 2.6, 6, 1), gD2 = new T.ConeGeometry(.75, 2, 6, 1), gB = new T.CylinderGeometry(.14, .2, 1.1, 5), gR = new T.IcosahedronGeometry(1, 0);
    const terlarang = (u, s) => s < 24 || SUNGAI.some(f => Math.abs(s - f.s) < f.w + 6) || JEMBATAN.some(f => Math.abs(s - f.s) < f.w + 7) || POS_DATA.some(p => Math.abs(s - p[2]) < 13 && Math.abs(u) < 15) || POCONG.some(p => Math.abs(s - p[0]) < 4) || POHON_TUMBANG.some(p => Math.abs(s - p) < 3 && Math.abs(u) < 7) || (s > LAVA[0] - 8 && s < LAVA[1] + 8) || (s > LORONG[0] - 5 && s < LORONG[1] + 5 && Math.abs(u) < 8);
    this.chunks.forEach((grp, k) => {
      const tengah = k * 60 - OFS + 30, pohon = [], batu = [], veg = 1 - smooth(560, 680, tengah);
      for (let i = 0; i < 95 * veg; i++) { const u = (rnd() - .5) * 58, s = k * 60 - OFS + rnd() * 60; if (Math.abs(u) < 4.5 || terlarang(u, s)) continue; pohon.push([u, -s, .8 + rnd() * .9, rnd() * 6.28]); }
      for (let i = 0; i < 24 * smooth(420, 700, tengah); i++) { const u = (rnd() < .5 ? -1 : 1) * (10 + rnd() * 19), s = k * 60 - OFS + rnd() * 60; if (terlarang(u, s)) continue; batu.push([u, -s, .7 + rnd() * 1.9, rnd() * 6.28]); }
      if (pohon.length) {
        const dn = new T.InstancedMesh(gD, bahan('#2f6b3a'), pohon.length), dn2 = new T.InstancedMesh(gD2, bahan('#3b8147'), pohon.length), bt = new T.InstancedMesh(gB, bahan('#6b4426'), pohon.length);
        pohon.forEach(([u, z, kk, r], i) => { const y = tinggiMedan(u, z); e.set(0, r, 0); q.setFromEuler(e); sc.set(kk, kk, kk); m.compose(v.set(u, y + .55 * kk, z), q, sc); bt.setMatrixAt(i, m); m.compose(v.set(u, y + 1.9 * kk, z), q, sc); dn.setMatrixAt(i, m); m.compose(v.set(u, y + 3.1 * kk, z), q, sc); dn2.setMatrixAt(i, m); });
        [dn, dn2, bt].forEach(o => { o.castShadow = true; grp.add(o); });
      }
      if (batu.length) {
        const rk = new T.InstancedMesh(gR, bahan('#7d7a75'), batu.length);
        batu.forEach(([u, z, kk, r], i) => { e.set(r * .3, r, 0); q.setFromEuler(e); sc.set(kk, kk * .7, kk); m.compose(v.set(u, tinggiMedan(u, z) + .25 * kk, z), q, sc); rk.setMatrixAt(i, m); });
        rk.castShadow = true; grp.add(rk);
      }
    });
  }

  // --- gerbang Basecamp, pagar, dan rambu ---
  #gerbang() {
    const z = -10, y = tinggiMedan(0, z), g = new T.Group(); g.position.set(0, y, z);
    for (const x of [-6.2, 6.2]) { g.add(bentuk(kotakG(.8, 6.4, .8), bahan(KAYU_G), x, 3.2, 0)); const o = obor(1.9); o.position.set(x * 1.12, 0, 1); g.add(o); this.obors.push(o); }
    g.add(bentuk(kotakG(14.6, 1.7, 1), bahan(KAYU_G), 0, 6.5, 0)); g.add(bentuk(kotakG(15.6, .3, 1.8), bahan('#3b2a1c'), 0, 7.5, 0));
    const pl = new T.Mesh(new T.PlaneGeometry(13.6, 1.4), new T.MeshStandardMaterial({ map: teksKanvas(['BASECAMP'], 640, 80, '#5e3a1f', '#fff4d6', 62), roughness: 1 })); pl.position.set(0, 6.5, .52); g.add(pl);
    this.tambah(g, z);
    for (let s = -6; s <= 66; s += 3) for (const x of [-9, 9]) {   // pagar kayu di kiri dan kanan
      const zz = -s, yy = tinggiMedan(x, zz);
      this.tambah(bentuk(kotakG(.14, 1.2, .14), bahan(KAYU_G), x, yy + .6, zz), zz);
      if (s < 66) for (const h of [.5, .95]) this.tambah(bentuk(kotakG(.08, .1, 3), bahan(KAYU), x, yy + h, zz - 1.5), zz);
    }
    const k = new T.Group();   // tulisan Klangon
    for (let i = 0; i < 2; i++) k.add(bentuk(kotakG(.14, 1.6, .14), bahan(KAYU_G), i * 2.8, .8, 0));
    const pk = new T.Mesh(kotakG(3.2, .8, .1), new T.MeshStandardMaterial({ map: teksKanvas(['KLANGON'], 512, 128, '#c0392b', '#ffffff', 78), roughness: 1 })); pk.position.set(1.4, 1.6, 0); pk.castShadow = true; k.add(pk);
    k.position.set(-12, tinggiMedan(-12, -2), -2); k.rotation.y = .5; this.tambah(k, -2);
  }
  #rambu() {
    const daftar = [[30, 7, ['DILARANG', 'MEMBUANG SAMPAH!']], [66, -7, ['AWAS', 'SUNGAI']], [185, 7, ['AWAS DANAU', 'LOMPATI BATANG']], [285, -7, ['AWAS JURANG', 'JEMBATAN TALI']], [316, 7, ['JALAN LICIN', 'HATI-HATI']], [480, -7, ['BATU LONGSOR', 'WASPADA']], [565, 7, ['LORONG CURAM', 'PEGANG PAGAR']], [682, -7, ['GAS BELERANG', 'JANGAN LAMA-LAMA']], [790, 7, ['JEMBATAN GANTUNG', 'MAKS 1 ORANG']], [900, -7, ['BATU PIJAR!', 'LINDUNGI KEPALA']], [1030, 7, ['TANGGA REBAH', 'JAGA KESEIMBANGAN']], [1265, -7, ['JALUR LAVA', 'JANGAN KELUAR JALUR']], [1305, 7, ['TEBING BERANGIN', 'DI DEPAN']], [1334, -7, ['MEPET KIRI!', 'ANGIN DARI KIRI']], [1440, -7, ['BALOK ZIG-ZAG', 'PELAN-PELAN']], [1475, 7, ['TANJAKAN AKHIR', 'SEMANGAT!']]];
    for (const [s, u, baris] of daftar) { const o = rambu(baris), z = -s; o.position.set(u, tinggiMedan(u, z), z); o.rotation.y = u > 0 ? -.35 : .35; this.tambah(o, z); }
  }

  // --- pos: Pak Guru GLM, papan, bendera, pondok berlentera, warung, tempat duduk, dan titik pemeriksaan ---
  #pos() {
    const atap = ['#9a3b2e', '#2f6b8a', '#6b4a8a', '#8a6a2e', '#2e7a5a', '#8a2e5a'], payung = ['#e0412e', '#f2a200', '#3aa655', '#3a7bd5', '#d6459a', '#f2c200'];
    POS_DATA.forEach(([no, nama, s], i) => {
      const sg = no % 2 ? 1 : -1, z = -s, x = sg * 3.2, y = tinggiMedan(x, z), grup = (dx, dz) => ({ x: dx, z: z + dz });
      const guru = modelGuru(); guru.scale.setScalar(1.05); guru.position.set(x, y, z); guru.rotation.y = -.5 * sg; this.tambah(guru, z); this.gurus.push(guru);
      const papan = papanPos('POS ' + no, nama); papan.position.set(-sg * 3, tinggiMedan(-sg * 3, z + .6), z + .6); papan.rotation.y = .35 * sg; this.tambah(papan, z);
      bendera(this.chunks[this.idx(s)], sg * 5.2, z + .4, tinggiMedan(sg * 5.2, z + .4));
      const pondok = modelPondok(atap[i]); pondok.position.set(-sg * 10.5, tinggiMedan(-sg * 10.5, z - 3), z - 3); pondok.rotation.y = sg * Math.PI / 2; this.tambah(pondok, z);
      const warung = modelWarung(payung[i]); warung.position.set(sg * 9, tinggiMedan(sg * 9, z + 5), z + 5); warung.rotation.y = -sg * Math.PI / 2; this.tambah(warung, z);
      const tunggul = modelTunggul(); tunggul.position.set(-sg * 6.5, tinggiMedan(-sg * 6.5, z + 5), z + 5); this.tambah(tunggul, z);
      const cek = rambu(['TITIK', 'PEMERIKSAAN'], '#2b6cb0', '#ffffff'); cek.position.set(-sg * 5.5, tinggiMedan(-sg * 5.5, z + 10), z + 10); cek.rotation.y = -.3 * sg; this.tambah(cek, z);
      for (const [dx, dz] of [[sg * 5.6, -2.5], [-sg * 5.6, .5], [sg * 5.6, 3.5]]) { const o = obor(1.8); o.position.set(dx, tinggiMedan(dx, z + dz), z + dz); this.obors.push(o); this.tambah(o, z); }
      this.daftarPos.push({ no, nama, pos: new T.Vector3(x, y, z), kembali: grup(0, 4) });
    });
  }

  // --- rintangan: pocong, batu longsor, gas belerang, batu pijar, angin, lava, pohon tumbang, lorong berpagar, tangga kayu ---
  #rintangan() {
    for (const [s, amp, fase] of POCONG) { const m = modelPocong(); this.tambah(m, -s); this.pocongs.push({ m, s, amp, fase, pos: new T.Vector3(0, 0, -s) }); }
    for (const gp of BATU_LONGSOR) {
      const dur = (gp.s1 - gp.s0) / gp.laju, periode = dur + 3.9;
      gp.lajur.forEach((x, i) => { const m = new T.Mesh(new T.IcosahedronGeometry(.8, 0), bahan('#7a746b')); m.castShadow = true; m.visible = false; this.tambah(m, -gp.s0); this.batu.push({ m, x, gp, dur, periode, fase: i * periode / gp.lajur.length, pos: new T.Vector3(), aktif: false }); });
    }
    GAS.forEach(([x, s], i) => {
      const z = -s, y = tinggiMedan(x, z), gundukan = new T.Mesh(new T.ConeGeometry(.8, .5, 8), bahan('#c9b23a')); gundukan.position.set(x, y + .2, z); this.tambah(gundukan, z);
      const awan = new T.Mesh(new T.SphereGeometry(1, 12, 10), new T.MeshStandardMaterial({ color: '#e8dc4a', transparent: true, opacity: 0, roughness: 1 })); awan.position.set(x, y + 1.2, z); awan.visible = false; this.tambah(awan, z);
      this.gas.push({ x, z, fase: (i * 1.37) % 5, awan, pos: new T.Vector3(x, y, z), aktif: false });
    });
    for (const [x, s, fase] of BOM) {
      const z = -s, y = tinggiMedan(x, z);
      const cincin = new T.Mesh(new T.CircleGeometry(1.8, 20), new T.MeshBasicMaterial({ color: '#ff3b1f', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); cincin.rotation.x = -Math.PI / 2; cincin.position.set(x, y + .12, z); cincin.visible = false; this.tambah(cincin, z);
      const batu = new T.Mesh(new T.IcosahedronGeometry(.7, 0), new T.MeshStandardMaterial({ color: '#ff6a1a', emissive: '#ff4a00', emissiveIntensity: .9, flatShading: true })); batu.visible = false; this.tambah(batu, z);
      this.bom.push({ x, z, fase, y, cincin, batu, aktif: false, pos: new T.Vector3(x, y, z) });
    }
    const rg = acak(5), bg = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55 });   // garis angin di tebing
    for (let i = 0; i < 26; i++) { const s = TEBING[0] + rg() * (TEBING[1] - TEBING[0]), m = new T.Mesh(kotakG(2.4, .05, .05), bg); m.userData = { z: -s, y: tinggiMedan(-8, -s) + 1 + rg() * 2.4, o: rg() * 40 }; m.visible = false; this.tambah(m, -s); this.garis.push(m); }
    // lava: kolam merah menyala di kedua sisi jalur sempit
    const pj = LAVA[1] - LAVA[0] + 16; this.lava = new T.Mesh(new T.PlaneGeometry(26, pj), new T.MeshBasicMaterial({ color: '#ff4a14' })); this.lava.rotation.x = -Math.PI / 2; this.lava.position.set(0, lavaY, -(LAVA[0] + LAVA[1]) / 2); this.tambah(this.lava, -LAVA[0]);
    for (let s = LAVA[0]; s <= LAVA[1]; s += 12) for (const x of [-1.5, 1.5]) { const o = obor(1.5), z = -s; o.position.set(x, tinggiMedan(x, z), z); this.obors.push(o); this.tambah(o, z); }
    // pohon tumbang: harus dilompati atau dihindari lewat pinggir
    for (const s of POHON_TUMBANG) { const z = -s, y = tinggiMedan(0, z), b = bentuk(new T.CylinderGeometry(.38, .44, 11, 7), bahan('#5e3f24'), 0, y + .4, z); b.rotation.z = Math.PI / 2; this.tambah(b, z); kotak(-5.5, 5.5, z - .42, z + .42, (x, zz) => tinggiMedan(x, zz) + .8); }
    // lorong curam berpagar kayu
    for (let s = LORONG[0] - 2; s <= LORONG[1] + 2; s += 3) for (const x of [-3, 3]) {
      const z = -s, z2 = -(s + 3), y1 = tinggiMedan(x, z), y2 = tinggiMedan(x, z2);
      this.tambah(bentuk(kotakG(.12, 1.1, .12), bahan(JINGGA), x, y1 + .5, z), z);
      const r = new T.Mesh(kotakG(.1, .1, 3.04), bahan(JINGGA)); r.position.set(x, (y1 + y2) / 2 + .95, (z + z2) / 2); r.lookAt(x, y2 + .95, z2); r.castShadow = true; this.tambah(r, z);
      if ((s - LORONG[0]) % 12 === 0) { const o = obor(1.6); o.position.set(x * 1.18, y1, z); this.obors.push(o); this.tambah(o, z); }
    }
    for (let i = 0; i < 8; i++) { const s = 626 + i * 1.8, z = -s; this.tambah(bentuk(kotakG(4.4, .14, 1.7), bahan('#a87444'), 0, tinggiMedan(0, z) + .06, z), z); }   // tangga kayu
  }

  // --- Watu Gajah, hamparan batu Pasar Bubrah, tugu, puncak, papan peringkat, dan kawah ---
  #kawasanAkhir() {
    const sG = POS_DATA[3][2], x = 11, zG = -sG, y0 = tinggiMedan(x, zG), bg = bahan('#85817a');
    const bagian = (g, sx, sy, sz, px, py, pz) => { const m = new T.Mesh(g, bg); m.scale.set(sx, sy, sz); m.position.set(x + px, y0 + py, zG + pz); m.castShadow = m.receiveShadow = true; this.tambah(m, zG); };
    const bola = new T.IcosahedronGeometry(1, 1);
    bagian(bola, 3.6, 2.6, 2.3, 0, 2.4, 0); bagian(bola, 1.7, 1.6, 1.6, -4, 3.3, 0); bagian(bola, .35, 1.3, 1.1, -3.6, 3.3, 1.7); bagian(bola, .35, 1.3, 1.1, -3.6, 3.3, -1.7);
    bagian(new T.CylinderGeometry(.5, .35, 2.8, 8), 1, 1, 1, -5.5, 1.8, 0);
    for (const sx of [-2.2, 2.2]) for (const sz of [-1.2, 1.2]) bagian(new T.CylinderGeometry(.75, .85, 1.8, 7), 1, 1, 1, sx, .9, sz);
    kotak(x - 3.8, x + 3.8, zG - 2.4, zG + 2.4, y0 + 4.5); kotak(x - 6, x - 2.4, zG - 1.7, zG + 1.7, y0 + 4.2);
    const rnd = acak(13), bb = bahan('#6b6762');   // Pasar Bubrah
    for (let i = 0; i < 38; i++) {
      const bx = (rnd() - .5) * 32, s = 1052 + rnd() * 74, w = 1.6 + rnd() * 2.2, h = .5 + rnd() * 1.1;
      if (Math.abs(s - POS_DATA[4][2]) < 9 && Math.abs(bx) < 10) continue;
      const z = -s, yy = tinggiMedan(bx, z) - .3, m = bentuk(new T.CylinderGeometry(w * .4, w * .5, h, 6), bb, bx, yy + h / 2, z, i); this.tambah(m, z); kotak(bx - w * .45, bx + w * .45, z - w * .45, z + w * .45, yy + h);
    }
    const sT = POS_DATA[5][2];   // tiga tugu peringatan di Dataran Memorial
    for (let i = 0; i < 3; i++) { const tx = 5.4 + i * 1.5, z = -sT - .5, m = bentuk(kotakG(.7, 1.4 + i * .25, .28), bahan('#9a968f'), tx, tinggiMedan(tx, z) + .7 + i * .125, z, -.3); this.tambah(m, z); }
    // puncak
    const zP = -PUNCAK_S, yP = tinggiMedan(0, zP); this.puncakPos = new T.Vector3(0, yP, zP);
    this.tambah(bentuk(kotakG(.7, 1.3, .7), bahan('#b8b4ac'), 0, yP + .65, zP), zP);
    const p = papanPos('PUNCAK', 'Merapi 2.930 mdpl'); p.scale.setScalar(1.7); p.position.set(3, tinggiMedan(3, zP + 1), zP + 1); p.rotation.y = -.5; this.tambah(p, zP);
    const gP = this.chunks[this.idx(PUNCAK_S)]; bendera(gP, -3, zP + .5, tinggiMedan(-3, zP + .5)); bendera(gP, 5.5, zP - .5, tinggiMedan(5.5, zP - .5));
    // papan peringkat summit
    const px = -7.5, pz = zP + 5, py = tinggiMedan(px, pz), cv = document.createElement('canvas'); cv.width = 640; cv.height = 400; this.papanCv = cv; this.papanTex = new T.CanvasTexture(cv); this.papanTex.colorSpace = T.SRGBColorSpace;
    const gp = new T.Group(), kayu = bahan(KAYU_G); gp.position.set(px, py, pz); gp.rotation.y = .45;
    for (const sx of [-2.2, 2.2]) gp.add(bentuk(kotakG(.16, 1.9, .16), kayu, sx, .95, 0));
    gp.add(bentuk(kotakG(5.1, 3.3, .14), kayu, 0, 1.95, -.02)); const muka = new T.Mesh(new T.PlaneGeometry(4.8, 3), new T.MeshBasicMaterial({ map: this.papanTex })); muka.position.set(0, 1.95, .06); gp.add(muka);
    this.tambah(gp, pz); this.isiPeringkat(null, ['Masuk dengan Google', 'untuk melihat peringkat']);
    // kawah di balik puncak
    const zK = -MUDAH_KAWAH - 0, yK = tinggiMedan(0, zK); this.yKawah = yK;
    const cakram = new T.Mesh(new T.CircleGeometry(7, 24), new T.MeshStandardMaterial({ color: '#2a2522', roughness: 1 })); cakram.rotation.x = -Math.PI / 2; cakram.position.set(0, yK + .06, zK); this.tambah(cakram, zK);
    this.asap = Array.from({ length: 7 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: '#d8d4cf', transparent: true, opacity: .5, depthWrite: false })); m.userData = { o: i / 7, x: (i % 3 - 1) * 2 }; this.tambah(m, zK); return m; });
  }
  isiPeringkat(daftar, pesan) {
    const c = this.papanCv.getContext('2d'), L = this.papanCv.width, H = this.papanCv.height;
    c.fillStyle = '#1f2a44'; c.fillRect(0, 0, L, H); c.strokeStyle = '#f5c04a'; c.lineWidth = 8; c.strokeRect(8, 8, L - 16, H - 16);
    c.textAlign = 'center'; c.fillStyle = '#f5c04a'; c.font = '700 40px system-ui, sans-serif'; c.fillText('PERINGKAT SUMMIT', L / 2, 62);
    const baris = (daftar || []).filter(d => d.summit > 0).slice(0, 8);
    c.fillStyle = '#ffffff'; c.font = '600 28px system-ui, sans-serif';
    if (!baris.length) (pesan || ['Belum ada yang sampai puncak.', 'Jadilah yang pertama!']).forEach((t, i) => c.fillText(t, L / 2, 175 + i * 44));
    baris.forEach((d, i) => {
      const y = 106 + i * 33; c.fillStyle = i < 3 ? '#fcd34d' : '#ffffff';
      c.textAlign = 'left'; c.font = '700 25px system-ui, sans-serif'; c.fillText((i + 1) + '.', 38, y); c.fillText(d.nama, 90, y, 260);
      c.textAlign = 'right'; c.font = '600 21px system-ui, sans-serif'; c.fillText(d.summit + 'x · ' + d.gelar, L - 38, y, 230);
    });
    this.papanTex.needsUpdate = true;
  }
  rayakan(p) {   // konfeti di puncak
    for (let i = 0; i < 40; i++) {
      const m = new T.Mesh(new T.BoxGeometry(.18, .18, .03), new T.MeshBasicMaterial({ color: ['#ff4d4d', '#ffd23f', '#3fd0ff', '#6dff7a', '#ff7be5'][i % 5] }));
      m.position.copy(p); m.position.y += 2; m.userData = { v: new T.Vector3((Math.random() - .5) * 7, 6 + Math.random() * 5, (Math.random() - .5) * 7), t: 0 }; this.scene.add(m); this.konfeti.push(m);
    }
  }

  // --- langit, cahaya, jam ---
  #langit() {
    const rnd = acak(3); this.awan = new T.Group();
    const mat = new T.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 1, emissive: '#ffffff', emissiveIntensity: .25 });
    for (let i = 0; i < 9; i++) {
      const a = new T.Group();
      for (let j = 0; j < 4; j++) { const b = new T.Mesh(new T.IcosahedronGeometry(2 + rnd() * 2, 0), mat); b.position.set(j * 2.6 - 4, rnd() * 1.2, (rnd() - .5) * 2); b.scale.y = .6; a.add(b); }
      a.position.set((rnd() - .5) * 180, 28 + rnd() * 14, (rnd() - .5) * 180); this.awan.add(a);
    }
    this.scene.add(this.awan);
    const pos = new Float32Array(300 * 3);
    for (let i = 0; i < 300; i++) { const a = rnd() * 6.28, b = .25 + rnd() * 1.1, r = 200; pos[i * 3] = Math.cos(a) * Math.cos(b) * r; pos[i * 3 + 1] = Math.sin(b) * r; pos[i * 3 + 2] = Math.sin(a) * Math.cos(b) * r; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    this.bintang = new T.Points(g, new T.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, fog: false })); this.scene.add(this.bintang);
  }
  #cahaya() {
    this.hemi = new T.HemisphereLight('#ffffff', '#6b8f5a', 1); this.scene.add(this.hemi);
    this.matahari = new T.DirectionalLight('#ffffff', 2); this.matahari.castShadow = true;
    const s = this.matahari.shadow; s.mapSize.set(1024, 1024); s.camera.left = -14; s.camera.right = 14; s.camera.top = 14; s.camera.bottom = -14; s.camera.near = 1; s.camera.far = 60; s.bias = -.0006; s.normalBias = .04;
    this.scene.add(this.matahari, this.matahari.target);
    this.scene.background = new T.Color('#bfe3ff'); this.scene.fog = new T.Fog('#ffffff', 30, 150); this.arah = new T.Vector3(-.5, .8, .35);
  }
  aturJam(m) {
    let i = 0; while (i < KUNCI_JAM.length - 2 && m >= KUNCI_JAM[i + 1][0]) i++;
    const [t0, a] = KUNCI_JAM[i], [t1, b] = KUNCI_JAM[i + 1], f = Math.max(0, Math.min(1, (m - t0) / (t1 - t0))), A = W[a], B = W[b], mix = (x, y) => x + (y - x) * f;
    const wr = (k, tujuan) => tujuan.copy(CA.set(A[k])).lerp(CB.set(B[k]), f);
    wr('langit', this.scene.background); wr('kabut', this.scene.fog.color); wr('hemiL', this.hemi.color); wr('hemiB', this.hemi.groundColor); wr('matahari', this.matahari.color);
    this.fogDasar.dekat = mix(A.dekat, B.dekat); this.fogDasar.jauh = mix(A.jauh, B.jauh);
    this.hemi.intensity = mix(A.hemi, B.hemi); this.matahari.intensity = mix(A.sinar, B.sinar);
    this.arah.set(mix(A.arah[0], B.arah[0]), mix(A.arah[1], B.arah[1]), mix(A.arah[2], B.arah[2])).normalize();
    const malam = m >= 1110 || m < 345; this.bintang.visible = malam; this.awan.visible = !malam;
    this.waktu = m >= 345 && m < 960 ? 'pagi' : m >= 960 && m < 1140 ? 'sore' : 'malam';
  }
  setWaktu(k) { this.menit = JAM_AWAL[k] ?? this.menit; this.aturJam(this.menit); }
  get jamTeks() { const m = Math.floor(this.menit); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  get namaWaktu() { const m = this.menit; return m < 330 ? 'Malam' : m < 420 ? 'Fajar' : m < 720 ? 'Pagi' : m < 960 ? 'Siang' : m < 1065 ? 'Sore' : m < 1140 ? 'Senja' : 'Malam'; }
  get malam() { return this.menit >= 1100 || this.menit < 345; }

  // Matahari, awan, dan bintang mengikuti pemain; potongan dunia yang jauh disembunyikan.
  ikuti(pos) {
    this.zPemain = pos.z; ruteKeDunia(pos.x, pos.y, pos.z, this.posDunia);
    this.matahari.position.copy(this.posDunia).addScaledVector(this.arah, 30); this.matahari.target.position.copy(this.posDunia); this.matahari.target.updateMatrixWorld();
    this.awan.position.set(pos.x, 0, pos.z); this.bintang.position.set(pos.x, pos.y, pos.z);
    for (const g of this.chunks) g.visible = Math.hypot(g.userData.mid.x - this.posDunia.x, g.userData.mid.z - this.posDunia.z) < 235;
  }
  // Kamera dihitung dalam koordinat rute, lalu dipetakan ke dunia yang melengkung.
  pasangKamera(kamera, pos, target) { ruteKeDunia(pos.x, pos.y, pos.z, K1); ruteKeDunia(target.x, target.y, target.z, K2); kamera.position.copy(K1); kamera.lookAt(K2); }

  perbarui(dt, kini) {
    this.menit = (this.menit + dt * JAM_PER_DETIK) % 1440;
    this.#tAtur -= dt; if (this.#tAtur <= 0) { this.#tAtur = .25; this.aturJam(this.menit); }
    const f = this.fogDasar; this.kabutF += (kabutDi(this.zPemain || 0) - this.kabutF) * (1 - Math.exp(-dt * 1.5));
    this.scene.fog.near = Math.min(f.dekat, f.dekat + (5 - f.dekat) * this.kabutF); this.scene.fog.far = Math.min(f.jauh, f.jauh + (50 - f.jauh) * this.kabutF);
    this.airs.forEach((m, i) => { m.position.y = m.userData.y0 + Math.sin(kini * 1.3 + i) * .02; });
    for (const a of this.awan.children) { a.position.x += dt * .6; if (a.position.x > 90) a.position.x = -90; }
    this.gurus.forEach((g, i) => { g.userData.tangan[1].rotation.z = -2.5 + Math.sin(kini * 5 + i + 1) * .3; g.userData.tangan[1].rotation.x = 0; });
    for (const o of this.obors) o.userData.api.scale.set(1, .9 + .25 * Math.sin(kini * 11 + o.position.x * 3), 1);
    for (const p of this.pocongs) {   // pocong melompat-lompat bolak-balik melintasi jalur (2,2 m/s)
      const u = kini * .22 + p.fase, px = Math.sin(u) * p.amp, py = tinggiMedan(px, -p.s) + Math.abs(Math.sin(kini * 4 + p.fase)) * .45;
      p.m.position.set(px, py, -p.s); p.m.rotation.y = Math.cos(u) > 0 ? Math.PI / 2 : -Math.PI / 2; p.pos.set(px, py, -p.s);
    }
    for (const b of this.batu) { const t = (kini + b.fase) % b.periode; b.aktif = t < b.dur; b.m.visible = b.aktif; if (b.aktif) { const z = -(b.gp.s1 - t * b.gp.laju); b.pos.set(b.x, tinggiMedan(b.x, z) + .8, z); b.m.position.copy(b.pos); b.m.rotation.x = t * 7; } }
    for (const v of this.gas) { const t = (kini + v.fase) % 5, aktif = t >= 2 && t < 3.6, s = aktif ? 2.4 : t < 2 ? .5 + t * .12 : 0; v.aktif = aktif; v.awan.visible = s > 0; v.awan.scale.setScalar(Math.max(.001, s)); v.awan.material.opacity = aktif ? .75 : .3; }
    for (const v of this.bom) { const t = (kini + v.fase) % 4.5, tunggu = t < 1.5; v.aktif = t >= 1.5 && t < 1.8; v.cincin.visible = tunggu || v.aktif; v.cincin.material.opacity = v.aktif ? .85 : .25 + .3 * Math.abs(Math.sin(t * 8)); v.batu.visible = tunggu; if (tunggu) v.batu.position.set(v.x, v.y + .7 + 13 * (1 - (t / 1.5) ** 2), v.z); }
    const fa = anginFase(kini); for (const m of this.garis) { m.visible = fa === 2; if (fa === 2) m.position.set(-18 + (kini * 11 + m.userData.o) % 40, m.userData.y, m.userData.z); }
    this.lava.material.color.setHSL(.04 + .012 * Math.sin(kini * 3), 1, .5 + .06 * Math.sin(kini * 5));
    for (const s of this.asap) { const u = (kini * .12 + s.userData.o) % 1; s.position.set(s.userData.x + Math.sin(kini + s.userData.o * 6) * u * 2, this.yKawah + .5 + u * 11, -MUDAH_KAWAH); s.scale.setScalar(.8 + u * 2.4); s.material.opacity = .55 * (1 - u); }
    for (let i = this.konfeti.length - 1; i >= 0; i--) { const m = this.konfeti[i], d = m.userData; d.t += dt; d.v.y -= 14 * dt; m.position.addScaledVector(d.v, dt); m.rotation.x += dt * 9; m.rotation.z += dt * 6; if (d.t > 2.8) { this.scene.remove(m); this.konfeti.splice(i, 1); } }
  }
}

const CA = new T.Color(), CB = new T.Color(), K1 = new T.Vector3(), K2 = new T.Vector3();
const WARNA = Object.fromEntries(Object.entries({ a: '#7db35b', b: '#5f9a47', daun: '#d97a2b', kering: '#a8a05a', abu: '#8b8782', hutan: '#3f7a3a', tanah: '#c9a56a', jalurAbu: '#a39a8e', lumpur: '#5a4630', lorong: '#b58a52', batu: '#8d8a85', dasar: '#cdb98a', gelap: '#2b1a14' }).map(([k, v]) => [k, new T.Color(v)]));
