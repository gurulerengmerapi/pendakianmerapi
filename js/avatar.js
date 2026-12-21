// Karakter balok bergaya Roblox. Disalin dari game Ular Tangga, kaki dan tangan diberi poros supaya bisa berayun.
import * as T from './vendor/three.module.min.js';

const M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .55, ...o });
function box(g, w, h, l, c, x, y, z) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, l), c.isMaterial || Array.isArray(c) ? c : M(c));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m;
}
const tinggi = r => .5 + r * .32;
const poros = (g, x, y) => { const p = new T.Group(); p.position.set(x, y, 0); g.add(p); return p; };
export function buatAvatar(tampilan, barang) {
  const ambil = k => barang.find(b => b.id === tampilan?.[k]) || {};
  const kulit = ambil('kulit').warna || '#fcd34d', baju = ambil('baju').warna || '#2563eb', celana = ambil('celana').warna || '#1e293b';
  const g = new T.Group(); g.userData = {};
  const putri = ambil('gender').model === 'perempuan';
  if (putri) {
    g.userData.kaki = [-1, 1].map(s => { const p = poros(g, s * .105, .42); box(p, .15, .34, .17, kulit, 0, -.18, 0); box(p, .17, .1, .25, '#be185d', 0, -.37, .03); return p; });
    const rok = new T.Mesh(new T.CylinderGeometry(.33, .53, .3, 4, 1), M(celana, { flatShading: true }));
    rok.geometry.rotateY(Math.PI / 4); rok.scale.z = .66; rok.position.y = .37; rok.castShadow = rok.receiveShadow = true; g.add(rok);
  } else {
    g.userData.kaki = [-1, 1].map(s => { const p = poros(g, s * .115, .42); box(p, .2, .42, .22, celana, 0, -.21, 0); return p; });
  }
  box(g, putri ? .42 : .46, .46, .26, baju, 0, .65, 0);
  g.userData.tangan = [-1, 1].map(s => { const p = poros(g, s * .335, .86); box(p, .19, .46, .22, kulit, 0, -.21, 0); box(p, .21, .16, .24, baju, 0, -.05, 0); return p; });
  box(g, .4, .38, .36, kulit, 0, 1.07, 0);
  const rambut = ambil('rambut').warna || '#171717', topi = ambil('topi');
  box(g, .43, .1, .39, rambut, 0, 1.28, 0); box(g, .43, .28, .08, rambut, 0, 1.14, -.2);
  if (putri) {
    box(g, .47, .6, .11, rambut, 0, .99, -.235);
    [-1, 1].forEach(x => {
      box(g, .075, .5, .33, rambut, x * .24, 1.02, -.04);
      box(g, .045, .022, .02, '#111111', x * .125, 1.16, .192).rotation.z = x * .6;
      box(g, .075, .04, .015, '#fb7185', x * .14, 1.02, .188);
    });
    if (!topi.model) {
      const pita = M('#f472b6');
      box(g, .13, .12, .08, pita, .1, 1.37, .06).rotation.z = .45; box(g, .13, .12, .08, pita, .26, 1.37, .06).rotation.z = -.45; box(g, .06, .07, .1, '#db2777', .18, 1.36, .06);
    }
  }
  const wajah = ambil('wajah'), mulut = wajah.warna || '#7f1d1d';
  const tinggiMata = wajah.model === 'kalem' ? .03 : .08;
  box(g, .055, tinggiMata, .02, '#111111', -.09, 1.11, .19); box(g, .055, tinggiMata, .02, '#111111', .09, 1.11, .19);
  if (wajah.model === 'ceria') box(g, .17, .09, .02, mulut, 0, .97, .19); else box(g, .16, .035, .02, mulut, 0, .97, .19);
  const w = topi.warna;
  if (topi.model === 'topi') { box(g, .45, .16, .41, w, 0, 1.36, 0); box(g, .45, .05, .22, w, 0, 1.3, .3); }
  else if (topi.model === 'pesta') {
    const k = new T.Mesh(new T.ConeGeometry(.21, .48, 24), M(w)); k.position.y = 1.56; k.castShadow = true; g.add(k);
  } else if (topi.model === 'toga') {
    box(g, .4, .14, .36, w, 0, 1.39, 0); box(g, .66, .05, .66, w, 0, 1.48, 0); box(g, .04, .26, .04, '#facc15', .3, 1.36, .3);
  } else if (topi.model === 'mahkota') {
    const e = M(w, { metalness: .4, roughness: .3 });
    box(g, .44, .12, .4, e, 0, 1.38, 0);
    [-.17, 0, .17].forEach(x => box(g, .1, .17, .4, e, x, 1.51, 0));
  }
  const sayap = ambil('sayap');
  if (sayap.model) {
    g.userData.sayap = [-1, 1].map(s => {
      const p = new T.Group(); p.position.set(s * .1, .75, -.17);
      const naga = sayap.model === 'naga';
      for (let i = 0; i < 3; i++) box(p, .55 - i * .12, .17, .04, sayap.warna, s * (.3 - i * .05), .18 - i * .18, 0).rotation.z = s * (naga ? .45 : .2);
      p.userData.s = s; g.add(p); return p;
    });
  }
  const hewan = ambil('hewan');
  if (hewan.model) {
    const p = new T.Group(); p.position.set(.68, 0, -.05);
    box(p, .3, .26, .4, hewan.warna, 0, .2, 0); box(p, .28, .26, .26, hewan.warna, 0, .45, .2);
    box(p, .045, .06, .02, hewan.model === 'robot' ? '#22d3ee' : '#111111', -.07, .49, .34);
    box(p, .045, .06, .02, hewan.model === 'robot' ? '#22d3ee' : '#111111', .07, .49, .34);
    if (hewan.model === 'kucing') {
      box(p, .08, .12, .08, hewan.warna, -.09, .63, .2); box(p, .08, .12, .08, hewan.warna, .09, .63, .2); box(p, .07, .35, .07, hewan.warna, 0, .42, -.23);
    } else { box(p, .03, .2, .03, '#334155', 0, .67, .2); box(p, .09, .09, .09, '#ef4444', 0, .8, .2); }
    [-.1, .1].forEach(x => { box(p, .08, .1, .08, '#334155', x, .05, .13); box(p, .08, .1, .08, '#334155', x, .05, -.13); });
    g.add(p);
  }
  const jejak = ambil('jejak');
  if (jejak.model) g.userData.jejak = jejak.warna;
  return g;
}


export function modelGuru() {
  const g = new T.Group();
  const kulit = '#e8b48c', batik = '#9a3412', motif = '#fbbf24', celana = '#1f2937', hitam = '#111827';
  const poros = (x, y) => { const p = new T.Group(); p.position.set(x, y, 0); g.add(p); return p; };
  const kaki = [-1, 1].map(s => {
    const p = poros(s * .115, .42);
    box(p, .2, .4, .22, celana, 0, -.2, 0); box(p, .21, .09, .3, hitam, 0, -.375, .04);
    return p;
  });
  box(g, .48, .48, .27, batik, 0, .66, 0);
  [-.135, .135].forEach(z => [[-.14, .8], [.14, .8], [0, .66], [-.14, .52], [.14, .52]].forEach(([x, y]) => {
    box(g, .075, .075, .02, motif, x, y, z).rotation.z = Math.PI / 4;
  }));
  const tangan = [-1, 1].map(s => {
    const p = poros(s * .35, .86);
    box(p, .21, .2, .25, batik, 0, -.07, 0); box(p, .19, .38, .22, kulit, 0, -.28, 0);
    if (s < 0) { box(p, .09, .3, .26, '#2563eb', -.13, -.42, .08); box(p, .07, .26, .275, '#f8fafc', -.13, -.42, .08); }
    return p;
  });
  box(g, .4, .38, .36, kulit, 0, 1.09, 0);
  box(g, .43, .14, .39, '#171717', 0, 1.25, -.015); box(g, .43, .26, .08, '#171717', 0, 1.13, -.2);
  box(g, .45, .19, .41, hitam, 0, 1.39, 0); // peci
  [-1, 1].forEach(s => {
    box(g, .155, .125, .012, hitam, s * .098, 1.135, .186);
    box(g, .12, .09, .012, '#e0f2fe', s * .098, 1.135, .193);
    box(g, .045, .06, .012, hitam, s * .098, 1.135, .2);
    box(g, .1, .03, .02, hitam, s * .098, 1.23, .19);
  });
  box(g, .06, .022, .012, hitam, 0, 1.155, .19);
  box(g, .2, .05, .025, hitam, 0, 1.005, .19); // kumis
  box(g, .14, .03, .02, '#7f1d1d', 0, .945, .19);
  g.userData = { kaki, tangan };
  return g;
}


// Ransel pendaki di punggung karakter.
export function tambahRansel(g, warna = '#b45309') {
  box(g, .4, .58, .24, warna, 0, .68, -.26); box(g, .3, .22, .1, '#1f2937', 0, .55, -.42); box(g, .46, .13, .13, '#64748b', 0, .98, -.28);
  [-.12, .12].forEach(x => box(g, .06, .5, .3, '#111827', x, .66, -.08));
}
