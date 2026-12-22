// Dunia uji: medan berbukit, sungai dengan batu pijakan, jurang dengan jembatan, tanjakan, batu, dan Pak Guru GLM.
// Ini bukan peta Merapi yang sebenarnya. Tujuannya hanya menguji apakah kontrolnya nyaman di HP.
import * as T from './vendor/three.module.min.js';
import { modelGuru } from './avatar.js';

export const AIR_Y = 0.15;            // permukaan air sungai
export const BATAS = { x: 21, zMin: -276, zMax: 10 };
export const SUNGAI_Z = -27, JURANG_Z = -55, TANJAKAN_Z = -80, GLM_Z = -38, POS2_Z = -70, PO_Z = -63, POS3_Z = -104, POS4_Z = -140, POS5_Z = -185, POS6_Z = -232, PUNCAK_Z = -270;
// Embusan angin di tepi jurang Dataran Memorial: 0 = tenang, 1 = peringatan (1,2 detik), 2 = embusan (2,2 detik); siklus 5 detik.
export const anginFase = kini => { const t = kini % 5; return t < 1.2 ? 1 : t < 3.4 ? 2 : 0; };   // Pos 1 Kali Kuning, tepat setelah sungai

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function acak(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function tinggiMedan(x, z) {
  const naik = Math.max(0, -z) * 0.022;
  const awal = smooth(4, 18, -z);
  const dekatSungai = 1 - smooth(5, 13, Math.abs(z - SUNGAI_Z));
  const dekatJurang = 1 - smooth(6, 12, Math.abs(z - JURANG_Z));
  const datar = 1 - Math.max(dekatSungai, dekatJurang) * .85;
  const bukit = (Math.sin(x * .13 + z * .07) * .55 + Math.sin(x * .05 - z * .11) * .8 + Math.sin(x * .31 + z * .23) * .18) * awal * datar * (1 - smooth(235, 255, -z));
  const dinding = Math.pow(Math.max(0, Math.abs(x) - 17) / 9, 1.5) * 4;
  let h = naik + bukit + dinding;
  h -= (1 - smooth(3.0, 5.2, Math.abs(z - SUNGAI_Z))) * 2.0;     // alur sungai
  h -= (1 - smooth(2.6, 3.9, Math.abs(z - JURANG_Z))) * 3.6;     // jurang
  h -= smooth(-6, -3, x) * smooth(198, 204, -z) * (1 - smooth(218, 224, -z)) * 9;   // tepi jurang di Dataran Memorial
  h += smooth(0, 12, -z + TANJAKAN_Z) * 4.5;
  h += smooth(0, 26, -z - 240) * 8;                               // tanjakan akhir ke puncak                      // tanjakan dari z = -80 sampai -92
  return h;
}

// Penghalang yang bisa diinjak. top berupa angka atau fungsi (x, z).
const penghalang = [];
function kotak(x0, x1, z0, z1, top) { const o = { x0, x1, z0, z1, top }; penghalang.push(o); return o; }

export function tinggiTanah(x, z) {
  let h = tinggiMedan(x, z);
  for (const b of penghalang) {
    if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) {
      const t = typeof b.top === 'function' ? b.top(x, z) : b.top;
      if (t > h) h = t;
    }
  }
  return h;
}

export function zona(x, z, y) {
  if (Math.abs(z - SUNGAI_Z) < 4.3 && y < AIR_Y + .1) return 'air';
  if (Math.abs(z - JURANG_Z) < 3.8 && y < jembatanY(z) - 1.3) return 'jurang';
  if (x > -3 && z < -199 && z > -223 && y < tinggiMedan(-9, z) - 3) return 'jurang';
  return '';
}
export function aman(x, z) { return !(x > -8 && z < -197 && z > -225) && Math.abs(z - SUNGAI_Z) > 5.2 && Math.abs(z - JURANG_Z) > 4.4; }

const jembatanAtas = tinggiMedan(0, JURANG_Z + 4.6), jembatanBawah = tinggiMedan(0, JURANG_Z - 4.6);
const jembatanY = z => jembatanAtas + (jembatanBawah - jembatanAtas) * ((JURANG_Z + 4.6 - z) / 9.2);

export const mdplZ = z => Math.round(1050 + 1880 * Math.min(1, Math.max(0, -z / 270)));   // naik rata dari Klangon 1.050 ke puncak 2.930 (angka pos di antaranya perkiraan)
export function mdpl(y) { return Math.round(1050 + y * 22); }

const WAKTU = {
  pagi:  { nama: 'Pagi',  langit: '#bfe3ff', kabut: '#d9eefc', kabutDekat: 30, kabutJauh: 150, hemiL: '#ffffff', hemiB: '#6b8f5a', hemi: 1.15, matahari: '#fff3d6', sinar: 2.4, arah: [-.5, .8, .35], bintang: 0 },
  sore:  { nama: 'Sore',  langit: '#f4b183', kabut: '#f5c49b', kabutDekat: 24, kabutJauh: 120, hemiL: '#ffd9b0', hemiB: '#6b5a4a', hemi: .95, matahari: '#ff9a4d', sinar: 1.9, arah: [-.9, .35, .3], bintang: 0 },
  malam: { nama: 'Malam', langit: '#0a1330', kabut: '#0a1330', kabutDekat: 6, kabutJauh: 52, hemiL: '#5b73c4', hemiB: '#0d1220', hemi: .55, matahari: '#9db4ff', sinar: .45, arah: [.4, .8, .2], bintang: 1 }
};
export const URUTAN_WAKTU = ['pagi', 'sore', 'malam'];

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

// Jip kartun menghadap -z (arah pendakian).
export function modelJip() {
  const g = new T.Group(), cat = (c, k = .8) => new T.MeshStandardMaterial({ color: c, roughness: k });
  const kotak = (w, h, d, c, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), cat(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  kotak(1.7, .6, 3.4, '#4f7a3a', 0, .78, 0); kotak(1.5, .4, 1.2, '#4f7a3a', 0, 1.02, -1.0);
  kotak(1.6, .08, .1, '#2b2b2b', 0, 1.55, -.45); kotak(1.5, .1, 1.3, '#d9c9a0', 0, 1.82, .7);
  for (const sx of [-.78, .78]) { kotak(.08, .75, .08, '#2b2b2b', sx, 1.2, -.45); kotak(.08, .9, .08, '#2b2b2b', sx, 1.35, 1.3); }
  for (const sx of [-.55, .55]) kotak(.3, .3, .1, '#ffe27a', sx, .95, -1.7);
  g.userData.roda = [];
  for (const [x, z] of [[-.95, -1.1], [.95, -1.1], [-.95, 1.1], [.95, 1.1]]) {
    const p = new T.Group(); p.position.set(x, .42, z);
    const r = new T.Mesh(new T.CylinderGeometry(.42, .42, .3, 14), cat('#1d1d1d')); r.rotation.z = Math.PI / 2; r.castShadow = true; p.add(r); g.add(p); g.userData.roda.push(p);
  }
  return g;
}

function bendera(scene, bx, bz, by) {
  const tb = new T.Mesh(new T.CylinderGeometry(.05, .06, 4.2, 6), new T.MeshStandardMaterial({ color: '#5e3a1f', roughness: 1 })); tb.position.set(bx, by + 2.1, bz); tb.castShadow = true; scene.add(tb);
  for (const [wr, dy] of [['#d62828', .3], ['#ffffff', -.3]]) { const k = new T.Mesh(new T.BoxGeometry(1.5, .6, .04), new T.MeshStandardMaterial({ color: wr, roughness: 1 })); k.position.set(bx + .78, by + 3.7 + dy, bz); k.castShadow = true; scene.add(k); }
}

export class Dunia {
  constructor() {
    this.scene = new T.Scene();
    this.penghalang = penghalang;
    this.waktu = 'pagi';
    this.pohon = [];
    this.#medan(); this.#air(); this.#batuDanJembatan(); this.#pohon(); this.#langit(); this.#guru();
    this.daftarPos = [{ no: 1, nama: 'Kali Kuning', pos: this.guruPos, kembali: { x: 0, z: -36 } }];
    this.#pos(2, 'Kaliadem', -3.2, POS2_Z, -67); this.#pos(3, 'Batas Vegetasi', 3.2, POS3_Z, -101); this.#pocong(); this.#batu(); this.#pos(4, 'Watu Gajah', -3.2, POS4_Z, -137); this.#gajah(); this.#belerang();
    this.#pos(5, 'Pasar Bubrah', 3.2, POS5_Z, -182); this.#pos(6, 'Dataran Memorial', -3.2, POS6_Z, -229); this.#bubrah(); this.#bom(); this.#angin(); this.#tugu(); this.konfeti = []; this.#puncak(); this.#papanPeringkat(); this.#kawah(); this.#cahaya();
    this.setWaktu('pagi');
  }

  #medan() {
    const lebar = 64, panjang = 320, sel = .75;
    const nx = Math.round(lebar / sel), nz = Math.round(panjang / sel);
    const g = new T.PlaneGeometry(lebar, panjang, nx, nz); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, warna = new Float32Array(p.count * 3);
    const cA = new T.Color('#7db35b'), cB = new T.Color('#5f9a47'), tanah = new T.Color('#c9a56a'), batu = new T.Color('#8d8a85'), dasar = new T.Color('#cdb98a'), hutan = new T.Color('#3f7a3a'), kering = new T.Color('#a8a05a');
    const rnd = acak(7), c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i) - 135;
      p.setZ(i, z);
      const y = tinggiMedan(x, z); p.setY(i, y);
      const dx = tinggiMedan(x + .75, z) - y, dz = tinggiMedan(x, z + .75) - y, lereng = Math.hypot(dx, dz) / .75;
      c.copy(rnd() < .5 ? cA : cB);
      c.lerp(kering, smooth(-70, -125, z) * .7);
      c.lerp(hutan, smooth(17, 24, Math.abs(x)) * .8);
      c.lerp(tanah, (1 - smooth(1.2, 2.6, Math.abs(x))) * .85 * (z < 6 ? 1 : 0));
      c.lerp(batu, smooth(.45, .9, lereng));
      if (Math.abs(z - SUNGAI_Z) < 4.6 || Math.abs(z - JURANG_Z) < 3.4) c.lerp(dasar, .6);
      warna[i * 3] = c.r; warna[i * 3 + 1] = c.g; warna[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new T.BufferAttribute(warna, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
    m.receiveShadow = true; this.scene.add(m);
  }

  #air() {
    const m = new T.Mesh(new T.PlaneGeometry(56, 9.6), new T.MeshStandardMaterial({ color: '#35a2d8', transparent: true, opacity: .78, roughness: .15, metalness: .1 }));
    m.rotation.x = -Math.PI / 2; m.position.set(0, AIR_Y, SUNGAI_Z); m.receiveShadow = true;
    this.air = m; this.scene.add(m);
  }

  #batuDanJembatan() {
    const mBatu = [new T.MeshStandardMaterial({ color: '#8f8c87', flatShading: true, roughness: 1 }), new T.MeshStandardMaterial({ color: '#77746f', flatShading: true, roughness: 1 })];
    const tambah = (x, z, w, d, tinggi, dasarY, i, lebarAtas = .9) => {
      const mesh = new T.Mesh(new T.CylinderGeometry(w * .5 * lebarAtas, w * .56, tinggi, 6, 1), mBatu[i % 2]);
      mesh.position.set(x, dasarY + tinggi / 2, z); mesh.rotation.y = i * 1.1; mesh.castShadow = mesh.receiveShadow = true; this.scene.add(mesh);
      kotak(x - w * .46, x + w * .46, z - d * .46, z + d * .46, dasarY + tinggi);
    };
    // batu rintangan di dekat awal: bisa dinaiki, perlu lompat, sulit
    [[-2.6, -9, 1.4, .3], [-.2, -13, 1.5, .65], [2.4, -17, 1.6, .85]].forEach(([x, z, w, h], i) => tambah(x, z, w, w, h, tinggiMedan(x, z) - .05, i));
    // batu pijakan di sungai
    [[0, -23.69], [.5, -25.67], [-.4, -27.65], [.3, -29.63], [0, -31.61]].forEach(([x, z], i) => tambah(x, z, 1.5, 1.5, AIR_Y + .3 + 1.6, -1.6, i + 3));
    // jembatan papan
    const a = JURANG_Z + 4.6, b = JURANG_Z - 4.6, panjang = a - b, miring = Math.atan2(jembatanBawah - jembatanAtas, panjang);
    const papan = new T.Group(); papan.position.set(0, (jembatanAtas + jembatanBawah) / 2 - .09, JURANG_Z);
    const kayu = new T.MeshStandardMaterial({ color: '#8a5a33', flatShading: true, roughness: 1 }), kayuGelap = new T.MeshStandardMaterial({ color: '#5e3a1f', flatShading: true, roughness: 1 });
    for (let i = 0; i < 14; i++) {
      const s = new T.Mesh(new T.BoxGeometry(1.7, .16, .6), i % 2 ? kayu : kayuGelap);
      s.position.set(0, 0, -panjang / 2 + (i + .5) * (panjang / 14)); s.castShadow = s.receiveShadow = true; papan.add(s);
    }
    [-.85, .85].forEach(x => {
      const t = new T.Mesh(new T.BoxGeometry(.1, .1, panjang), kayuGelap); t.position.set(x, .62, 0); t.castShadow = true; papan.add(t);
      for (let i = 0; i <= 4; i++) { const tiang = new T.Mesh(new T.BoxGeometry(.1, .66, .1), kayuGelap); tiang.position.set(x, .3, -panjang / 2 + i * panjang / 4); tiang.castShadow = true; papan.add(tiang); }
    });
    papan.rotation.x = miring; this.scene.add(papan); // papan kayu menurun searah kemiringan jalur
    kotak(-.85, .85, b, a, (x, z) => jembatanY(z));
  }

  #pohon() {
    const rnd = acak(11), n = 190, data = [];
    while (data.length < n) {
      const x = (rnd() - .5) * 58, z = -rnd() * 138 + 8;
      if (Math.abs(x) < 4.5 || Math.abs(z - SUNGAI_Z) < 6 || Math.abs(z - JURANG_Z) < 5.5 || Math.abs(z - GLM_Z) < 6 && Math.abs(x) < 9 || Math.abs(z - POS2_Z) < 6 && Math.abs(x) < 9 || Math.abs(z - PO_Z) < 3 || z < -92) continue;   // z < -92: batas vegetasi, tidak ada pohon lagi
      data.push([x, z, .8 + rnd() * .9, rnd() * 6.28]);
    }
    const daun = new T.InstancedMesh(new T.ConeGeometry(1, 2.6, 6, 1), new T.MeshStandardMaterial({ color: '#2f6b3a', flatShading: true, roughness: 1 }), n);
    const daun2 = new T.InstancedMesh(new T.ConeGeometry(.75, 2, 6, 1), new T.MeshStandardMaterial({ color: '#3b8147', flatShading: true, roughness: 1 }), n);
    const batang = new T.InstancedMesh(new T.CylinderGeometry(.14, .2, 1.1, 5), new T.MeshStandardMaterial({ color: '#6b4426', flatShading: true, roughness: 1 }), n);
    const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3();
    data.forEach(([x, z, k, r], i) => {
      const y = tinggiMedan(x, z); e.set(0, r, 0); q.setFromEuler(e); s.set(k, k, k);
      m.compose(v.set(x, y + .55 * k, z), q, s); batang.setMatrixAt(i, m);
      m.compose(v.set(x, y + 1.9 * k, z), q, s); daun.setMatrixAt(i, m);
      m.compose(v.set(x, y + 3.1 * k, z), q, s); daun2.setMatrixAt(i, m);
    });
    [daun, daun2, batang].forEach(o => { o.castShadow = true; this.scene.add(o); });
  }

  #langit() {
    const rnd = acak(3);
    this.awan = new T.Group();
    const mat = new T.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 1, emissive: '#ffffff', emissiveIntensity: .25 });
    for (let i = 0; i < 9; i++) {
      const a = new T.Group();
      for (let j = 0; j < 4; j++) { const b = new T.Mesh(new T.IcosahedronGeometry(2 + rnd() * 2, 0), mat); b.position.set(j * 2.6 - 4, rnd() * 1.2, (rnd() - .5) * 2); b.scale.y = .6; a.add(b); }
      a.position.set((rnd() - .5) * 140, 28 + rnd() * 14, -rnd() * 140); this.awan.add(a);
    }
    this.scene.add(this.awan);
    const pos = new Float32Array(300 * 3);
    for (let i = 0; i < 300; i++) { const a = rnd() * 6.28, b = .25 + rnd() * 1.1, r = 200; pos[i * 3] = Math.cos(a) * Math.cos(b) * r; pos[i * 3 + 1] = Math.sin(b) * r; pos[i * 3 + 2] = Math.sin(a) * Math.cos(b) * r; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    this.bintang = new T.Points(g, new T.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, fog: false }));
    this.scene.add(this.bintang);
  }

  #guru() {
    const g = modelGuru(); g.scale.setScalar(1.05);
    const x = 3.2, z = GLM_Z; g.position.set(x, tinggiMedan(x, z), z); g.rotation.y = -.5;
    this.guru = g; this.guruPos = new T.Vector3(x, g.position.y, z); this.scene.add(g);
    const papan = new T.Group();
    const tiang = new T.Mesh(new T.BoxGeometry(.12, 1.5, .12), new T.MeshStandardMaterial({ color: '#5e3a1f', roughness: 1 })); tiang.position.y = .75; papan.add(tiang);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d');
    c.fillStyle = '#7c4a24'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#f5deb3'; c.lineWidth = 6; c.strokeRect(6, 6, 244, 116);
    c.fillStyle = '#fff4d6'; c.font = '700 44px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('POS 1', 128, 62); c.font = '600 28px system-ui, sans-serif'; c.fillText('Kali Kuning', 128, 100);
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const pl = new T.Mesh(new T.BoxGeometry(1.6, .8, .08), new T.MeshStandardMaterial({ map: tex, roughness: 1 })); pl.position.y = 1.55; pl.castShadow = true; papan.add(pl);
    papan.position.set(x - 3.2, tinggiMedan(x - 3.2, z), z + .6); papan.rotation.y = .35; this.scene.add(papan);
    // Bendera Pos 1: tiang tinggi agar terlihat dari seberang sungai
    const bx = -1.6, bz = z + .4, by = tinggiMedan(bx, bz);
    const tb = new T.Mesh(new T.CylinderGeometry(.05, .06, 4.2, 6), new T.MeshStandardMaterial({ color: '#5e3a1f', roughness: 1 })); tb.position.set(bx, by + 2.1, bz); tb.castShadow = true; this.scene.add(tb);
    for (const [wr, dy] of [['#d62828', .3], ['#ffffff', -.3]]) { const kain = new T.Mesh(new T.BoxGeometry(1.5, .6, .04), new T.MeshStandardMaterial({ color: wr, roughness: 1 })); kain.position.set(bx + .78, by + 3.7 + dy, bz); kain.castShadow = true; this.scene.add(kain); }
    // Klangon: tulisan awal
    const k = new T.Group();
    for (let i = 0; i < 2; i++) { const t = new T.Mesh(new T.BoxGeometry(.14, 1.6, .14), new T.MeshStandardMaterial({ color: '#5e3a1f', roughness: 1 })); t.position.set(i * 2.8, .8, 0); k.add(t); }
    const cv2 = document.createElement('canvas'); cv2.width = 512; cv2.height = 128; const c2 = cv2.getContext('2d');
    c2.fillStyle = '#c0392b'; c2.fillRect(0, 0, 512, 128); c2.fillStyle = '#fff'; c2.font = '800 78px system-ui, sans-serif'; c2.textAlign = 'center'; c2.fillText('KLANGON', 256, 94);
    const t2 = new T.CanvasTexture(cv2); t2.colorSpace = T.SRGBColorSpace;
    const pl2 = new T.Mesh(new T.BoxGeometry(3.2, .8, .1), new T.MeshStandardMaterial({ map: t2, roughness: 1 })); pl2.position.set(1.4, 1.6, 0); pl2.castShadow = true; k.add(pl2);
    k.position.set(-9, tinggiMedan(-9, 0), 0); k.rotation.y = .5; this.scene.add(k);
  }

  #pos(no, nama, x, z, kz) {
    const y = tinggiMedan(x, z), s = x < 0 ? 1 : -1;
    const g = modelGuru(); g.scale.setScalar(1.05); g.position.set(x, y, z); g.rotation.y = .5 * s; this.scene.add(g); (this.guruLain ||= []).push(g);
    const p = papanPos('POS ' + no, nama); p.position.set(x + 3.2 * s, tinggiMedan(x + 3.2 * s, z), z + .6); p.rotation.y = -.35 * s; this.scene.add(p);
    const bx = x - 1.6 * s, bz = z + .4, by = tinggiMedan(bx, bz);
    const tb = new T.Mesh(new T.CylinderGeometry(.05, .06, 4.2, 6), new T.MeshStandardMaterial({ color: '#5e3a1f', roughness: 1 })); tb.position.set(bx, by + 2.1, bz); tb.castShadow = true; this.scene.add(tb);
    for (const [wr, dy] of [['#d62828', .3], ['#ffffff', -.3]]) { const kain = new T.Mesh(new T.BoxGeometry(1.5, .6, .04), new T.MeshStandardMaterial({ color: wr, roughness: 1 })); kain.position.set(bx + .78, by + 3.7 + dy, bz); kain.castShadow = true; this.scene.add(kain); }
    this.daftarPos.push({ no, nama, pos: new T.Vector3(x, y, z), kembali: { x: 0, z: kz } });
  }
  #pocong() { this.pocong = modelPocong(); this.pocongPos = new T.Vector3(0, 0, PO_Z); this.scene.add(this.pocong); }
  #batu() {  // batu longsor menggelinding menuruni tanjakan antara Pos 2 dan Pos 3
    const bahan = new T.MeshStandardMaterial({ color: '#7a746b', roughness: 1, flatShading: true });
    this.batu = [[-5, 0], [0, 2.2], [5, 4.3]].map(([x, fase]) => { const m = new T.Mesh(new T.IcosahedronGeometry(.8, 0), bahan); m.castShadow = true; m.visible = false; this.scene.add(m); return { m, x, fase, pos: new T.Vector3(), aktif: false }; });
  }
  #gajah() {  // Watu Gajah: batu besar berbentuk gajah di samping Pos 4 (menghalangi, tidak bisa dipanjat)
    const x = 11, z = POS4_Z, y0 = tinggiMedan(x, z), bahan = new T.MeshStandardMaterial({ color: '#85817a', flatShading: true, roughness: 1 });
    const bagian = (g, sx, sy, sz, px, py, pz) => { const m = new T.Mesh(g, bahan); m.scale.set(sx, sy, sz); m.position.set(x + px, y0 + py, z + pz); m.castShadow = m.receiveShadow = true; this.scene.add(m); };
    const bola = new T.IcosahedronGeometry(1, 1);
    bagian(bola, 3.6, 2.6, 2.3, 0, 2.4, 0); bagian(bola, 1.7, 1.6, 1.6, -4, 3.3, 0);
    bagian(bola, .35, 1.3, 1.1, -3.6, 3.3, 1.7); bagian(bola, .35, 1.3, 1.1, -3.6, 3.3, -1.7);
    bagian(new T.CylinderGeometry(.5, .35, 2.8, 8), 1, 1, 1, -5.5, 1.8, 0);
    for (const sx of [-2.2, 2.2]) for (const sz of [-1.2, 1.2]) bagian(new T.CylinderGeometry(.75, .85, 1.8, 7), 1, 1, 1, sx, .9, sz);
    kotak(x - 3.8, x + 3.8, z - 2.4, z + 2.4, y0 + 4.5); kotak(x - 6, x - 2.4, z - 1.7, z + 1.7, y0 + 4.2);
  }
  #belerang() {  // semburan gas: 2 detik kepulan kecil (peringatan), 1,6 detik semburan, lalu jeda
    this.gas = [[-6, -116, 0], [3, -124, 1.7], [-3, -132, 3.3]].map(([x, z, fase]) => {
      const y = tinggiMedan(x, z), gundukan = new T.Mesh(new T.ConeGeometry(.8, .5, 8), new T.MeshStandardMaterial({ color: '#c9b23a', roughness: 1 })); gundukan.position.set(x, y + .2, z); this.scene.add(gundukan);
      const awan = new T.Mesh(new T.SphereGeometry(1, 12, 10), new T.MeshStandardMaterial({ color: '#e8dc4a', transparent: true, opacity: 0, roughness: 1 })); awan.position.set(x, y + 1.2, z); awan.visible = false; this.scene.add(awan);
      return { x, z, fase, awan, pos: new T.Vector3(x, y, z), aktif: false };
    });
  }
  #bubrah() {  // Pasar Bubrah: hamparan batu vulkanik
    const rnd = acak(11), bahan = new T.MeshStandardMaterial({ color: '#6b6762', flatShading: true, roughness: 1 });
    for (let i = 0; i < 20; i++) {
      const x = (rnd() - .5) * 32, z = -158 - rnd() * 40, w = 1.6 + rnd() * 2.2, h = .5 + rnd() * 1.1;
      if (Math.abs(z - POS5_Z) < 6 && Math.abs(x) < 9) continue;
      const y0 = tinggiMedan(x, z) - .3, m = new T.Mesh(new T.CylinderGeometry(w * .4, w * .5, h, 6), bahan); m.position.set(x, y0 + h / 2, z); m.rotation.y = i; m.castShadow = m.receiveShadow = true; this.scene.add(m);
      kotak(x - w * .45, x + w * .45, z - w * .45, z + w * .45, y0 + h);
    }
  }
  #bom() {  // batu pijar: lingkaran merah 1,5 detik (peringatan), lalu batu jatuh dan menghantam
    this.bom = [[-4, -160, 0], [3, -165, 1.3], [-1, -170, 2.6], [5, -175, .7], [-5, -178, 3.4]].map(([x, z, fase]) => {
      const y = tinggiMedan(x, z);
      const cincin = new T.Mesh(new T.CircleGeometry(1.8, 20), new T.MeshBasicMaterial({ color: '#ff3b1f', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      cincin.rotation.x = -Math.PI / 2; cincin.position.set(x, y + .12, z); cincin.visible = false; this.scene.add(cincin);
      const batu = new T.Mesh(new T.IcosahedronGeometry(.7, 0), new T.MeshStandardMaterial({ color: '#ff6a1a', emissive: '#ff4a00', emissiveIntensity: .9, flatShading: true })); batu.visible = false; this.scene.add(batu);
      return { x, z, fase, y, cincin, batu, aktif: false, pos: new T.Vector3(x, y, z) };
    });
  }
  #angin() {  // garis angin putih yang tampak saat embusan di tepi jurang Dataran Memorial
    const rnd = acak(5), bahan = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55 });
    this.garis = Array.from({ length: 16 }, () => { const z = -200 - rnd() * 22, m = new T.Mesh(new T.BoxGeometry(2.4, .05, .05), bahan); m.userData = { z, y: tinggiMedan(-8, z) + 1 + rnd() * 2.4, o: rnd() * 40 }; m.visible = false; this.scene.add(m); return m; });
  }
  #tugu() {  // tiga tugu peringatan di Dataran Memorial
    const bahan = new T.MeshStandardMaterial({ color: '#9a968f', roughness: 1, flatShading: true });
    for (let i = 0; i < 3; i++) { const x = 4.8 + i * 1.5, z = POS6_Z - .5, m = new T.Mesh(new T.BoxGeometry(.7, 1.4 + i * .25, .28), bahan); m.position.set(x, tinggiMedan(x, z) + .7 + i * .125, z); m.rotation.y = -.3; m.castShadow = true; this.scene.add(m); }
  }
  #puncak() {  // Puncak Merapi (tampil 2.930 mdpl): tugu, papan, dan dua bendera
    const x = 0, z = PUNCAK_Z, y = tinggiMedan(x, z); this.puncakPos = new T.Vector3(x, y, z);
    const tugu = new T.Mesh(new T.BoxGeometry(.7, 1.3, .7), new T.MeshStandardMaterial({ color: '#b8b4ac', roughness: 1 })); tugu.position.set(x, y + .65, z); tugu.castShadow = true; this.scene.add(tugu);
    const p = papanPos('PUNCAK', 'Merapi 2.930 mdpl'); p.scale.setScalar(1.7); p.position.set(x + 3, tinggiMedan(x + 3, z + 1), z + 1); p.rotation.y = -.5; this.scene.add(p);
    bendera(this.scene, -3, z + .5, tinggiMedan(-3, z + .5)); bendera(this.scene, 5.5, z - .5, tinggiMedan(5.5, z - .5));
  }
  #papanPeringkat() {  // papan peringkat summit dekat puncak; isinya digambar ulang dari data server
    const x = -7.5, z = PUNCAK_Z + 5, y = tinggiMedan(x, z);
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 400; this.papanCv = cv; this.papanTex = new T.CanvasTexture(cv); this.papanTex.colorSpace = T.SRGBColorSpace;
    const g = new T.Group(), kayu = new T.MeshStandardMaterial({ color: '#5e3a1f', roughness: 1 }); g.position.set(x, y, z); g.rotation.y = .45;
    for (const sx of [-2.2, 2.2]) { const t = new T.Mesh(new T.BoxGeometry(.16, 1.9, .16), kayu); t.position.set(sx, .95, 0); t.castShadow = true; g.add(t); }
    const rangka = new T.Mesh(new T.BoxGeometry(5.1, 3.3, .14), kayu); rangka.position.set(0, 1.95, -.02); rangka.castShadow = true; g.add(rangka);
    const muka = new T.Mesh(new T.PlaneGeometry(4.8, 3), new T.MeshBasicMaterial({ map: this.papanTex })); muka.position.set(0, 1.95, .06); g.add(muka);
    this.scene.add(g); this.isiPeringkat(null, ['Masuk dengan Google', 'untuk melihat peringkat']);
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
  #kawah() {  // kawah di balik puncak: cakram gelap dan asap naik
    const z = -286, y = tinggiMedan(0, z); this.yKawah = y;
    const cakram = new T.Mesh(new T.CircleGeometry(7, 24), new T.MeshStandardMaterial({ color: '#2a2522', roughness: 1 })); cakram.rotation.x = -Math.PI / 2; cakram.position.set(0, y + .06, z); this.scene.add(cakram);
    this.asap = Array.from({ length: 7 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: '#d8d4cf', transparent: true, opacity: .5, depthWrite: false })); m.userData = { o: i / 7, x: (i % 3 - 1) * 2 }; this.scene.add(m); return m; });
  }
  rayakan(p) {  // konfeti di puncak
    for (let i = 0; i < 40; i++) {
      const m = new T.Mesh(new T.BoxGeometry(.18, .18, .03), new T.MeshBasicMaterial({ color: ['#ff4d4d', '#ffd23f', '#3fd0ff', '#6dff7a', '#ff7be5'][i % 5] }));
      m.position.copy(p); m.position.y += 2; m.userData = { v: new T.Vector3((Math.random() - .5) * 7, 6 + Math.random() * 5, (Math.random() - .5) * 7), t: 0 }; this.scene.add(m); this.konfeti.push(m);
    }
  }
  #cahaya() {
    this.hemi = new T.HemisphereLight('#ffffff', '#6b8f5a', 1); this.scene.add(this.hemi);
    this.matahari = new T.DirectionalLight('#ffffff', 2); this.matahari.castShadow = true;
    const s = this.matahari.shadow; s.mapSize.set(1024, 1024); s.camera.left = -14; s.camera.right = 14; s.camera.top = 14; s.camera.bottom = -14; s.camera.near = 1; s.camera.far = 60; s.bias = -.0006; s.normalBias = .04;
    this.scene.add(this.matahari, this.matahari.target);
    this.scene.fog = new T.Fog('#ffffff', 30, 150);
    this.arah = new T.Vector3(-.5, .8, .35);
  }

  setWaktu(k) {
    const w = WAKTU[k]; this.waktu = k;
    this.scene.background = new T.Color(w.langit); this.scene.fog.color.set(w.kabut); this.scene.fog.near = w.kabutDekat; this.scene.fog.far = w.kabutJauh;
    this.hemi.color.set(w.hemiL); this.hemi.groundColor.set(w.hemiB); this.hemi.intensity = w.hemi;
    this.matahari.color.set(w.matahari); this.matahari.intensity = w.sinar; this.arah.set(...w.arah).normalize();
    this.bintang.visible = !!w.bintang; this.awan.visible = !w.bintang;
  }
  get namaWaktu() { return WAKTU[this.waktu].nama; }

  ikuti(pos) {  // bayangan dan matahari mengikuti pemain
    this.matahari.position.copy(pos).addScaledVector(this.arah, 30); this.matahari.target.position.copy(pos);
    this.matahari.target.updateMatrixWorld();
  }
  perbarui(dt, kini) {
    this.awan.children.forEach((a, i) => { a.position.x += dt * (.5 + i * .05); if (a.position.x > 90) a.position.x = -90; });
    this.air.position.y = AIR_Y + Math.sin(kini * 1.3) * .015;
    this.guru.userData.tangan[1].rotation.z = -2.5 + Math.sin(kini * 5) * .3;  // melambai
    this.guru.userData.tangan[1].rotation.x = 0;
    this.guru.position.y = this.guruPos.y + Math.sin(kini * 2) * .01;
    this.guruLain.forEach((g, i) => { g.userData.tangan[1].rotation.z = -2.5 + Math.sin(kini * 5 + i + 1) * .3; g.userData.tangan[1].rotation.x = 0; });
    for (const b of this.batu) { const t = (kini + b.fase) % 6.5; b.aktif = t < 2.6; b.m.visible = b.aktif; if (b.aktif) { const z = -97 + t * 5.8; b.pos.set(b.x, tinggiMedan(b.x, z) + .8, z); b.m.position.copy(b.pos); b.m.rotation.x = t * 7; } }
    for (const v of this.gas) { const t = (kini + v.fase) % 5, aktif = t >= 2 && t < 3.6, s = aktif ? 2.4 : t < 2 ? .5 + t * .12 : 0; v.aktif = aktif; v.awan.visible = s > 0; v.awan.scale.setScalar(Math.max(.001, s)); v.awan.material.opacity = aktif ? .75 : .3; }
    for (const v of this.bom) { const t = (kini + v.fase) % 4.5, tunggu = t < 1.5; v.aktif = t >= 1.5 && t < 1.8; v.cincin.visible = tunggu || v.aktif; v.cincin.material.opacity = v.aktif ? .85 : .25 + .3 * Math.abs(Math.sin(t * 8)); v.batu.visible = tunggu; if (tunggu) v.batu.position.set(v.x, v.y + .7 + 13 * (1 - (t / 1.5) ** 2), v.z); }
    const fa = anginFase(kini); for (const m of this.garis) { m.visible = fa === 2; if (fa === 2) m.position.set(-18 + (kini * 11 + m.userData.o) % 40, m.userData.y, m.userData.z); }
    for (const s of this.asap) { const u = (kini * .12 + s.userData.o) % 1; s.position.set(s.userData.x + Math.sin(kini + s.userData.o * 6) * u * 2, this.yKawah + .5 + u * 11, -286); s.scale.setScalar(.8 + u * 2.4); s.material.opacity = .55 * (1 - u); }
    for (let i = this.konfeti.length - 1; i >= 0; i--) { const m = this.konfeti[i], d = m.userData; d.t += dt; d.v.y -= 14 * dt; m.position.addScaledVector(d.v, dt); m.rotation.x += dt * 9; m.rotation.z += dt * 6; if (d.t > 2.8) { this.scene.remove(m); this.konfeti.splice(i, 1); } }
    // pocong melompat-lompat bolak-balik melintasi jalur (2,2 m/s)
    const u = kini * .22, px = Math.sin(u) * 10, py = tinggiMedan(px, PO_Z) + Math.abs(Math.sin(kini * 4)) * .45;
    this.pocong.position.set(px, py, PO_Z); this.pocong.rotation.y = Math.cos(u) > 0 ? Math.PI / 2 : -Math.PI / 2; this.pocongPos.set(px, py, PO_Z);
  }
}
