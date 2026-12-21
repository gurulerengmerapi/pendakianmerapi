// Teks soal dan jawaban boleh memuat penanda [[gambar: db:ID | keterangan]] atau [[gambar: https://... | keterangan]].
const POLA = /\[\[gambar:\s*([^\]|]+?)\s*(?:\|\s*([^\]]*?)\s*)?\]\]/g;
const simpanan = new Map();
const proses = new Map(); // id -> unduhan yang sedang berjalan, supaya tidak diunduh dobel
const sah = d => typeof d === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(d);

// Gambar yang pernah diunduh disimpan di HP (IndexedDB), jadi berikutnya langsung muncul.
let dbJanji;
function db() {
  return dbJanji ||= new Promise(ya => {
    try {
      const r = indexedDB.open('pendakian-gambar', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('g');
      r.onsuccess = () => ya(r.result);
      r.onerror = () => ya(null);
    } catch { ya(null); }
    setTimeout(() => ya(null), 800);
  });
}
async function bacaLokal(id) {
  const d = await db();
  if (!d) return null;
  return new Promise(ya => {
    try {
      const r = d.transaction('g').objectStore('g').get(id);
      r.onsuccess = () => ya(r.result); r.onerror = () => ya(null);
    } catch { ya(null); }
  });
}
async function tulisLokal(id, data) {
  try { (await db())?.transaction('g', 'readwrite').objectStore('g').put(data, id); } catch {}
}
function satuGambar(id, ambil) {
  if (simpanan.has(id)) return Promise.resolve();
  let p = proses.get(id);
  if (!p) {
    p = (async () => {
      let d = await bacaLokal(id);
      if (!sah(d)) {
        let jam;
        const h = await Promise.race([ambil([id]), new Promise((_, tidak) => { jam = setTimeout(() => tidak(new Error('Gambar terlalu lama.')), 25000); })]).finally(() => clearTimeout(jam));
        d = h?.[id];
        if (sah(d)) tulisLokal(id, d);
      }
      if (sah(d)) simpanan.set(id, d);
    })().finally(() => proses.delete(id));
    proses.set(id, p);
  }
  return p;
}

// Unduh semua gambar soal yang dipakai, pelan-pelan di latar belakang.
export async function unduhLatar(daftar, ambil) {
  if (navigator.connection?.saveData) return;
  for (const u of (daftar?.url || []).slice(0, 150)) { const s = urlGambar(u); if (s) new Image().src = s; }
  const antre = (daftar?.id || []).slice(0, 300);
  const pekerja = async () => { while (antre.length) await satuGambar(antre.shift(), ambil).catch(() => {}); };
  await Promise.all([pekerja(), pekerja()]);
}

export function urlGambar(u) {
  if (!u) return '';
  const m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?.*id=|thumbnail\?.*id=)([\w-]+)/.exec(u);
  if (m) return `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1000`;
  return /^https:\/\//.test(u) ? u : '';
}
export function idGambar(teks) {
  return [...new Set([...String(teks || '').matchAll(POLA)].map(m => m[1]).filter(s => s.startsWith('db:')).map(s => s.slice(3)))];
}
export const tanpaGambar = teks => String(teks || '').replace(POLA, '[gambar]');

// ambil(ids) harus mengembalikan objek { id: dataURL }
export async function muatGambar(teksList, ambil) {
  await Promise.all(idGambar(teksList.join(' ')).map(id => satuGambar(id, ambil)));
}
export function isiKaya(wadah, teks) {
  teks = String(teks || '');
  let akhir = 0;
  for (const m of teks.matchAll(POLA)) {
    if (m.index > akhir) wadah.append(teks.slice(akhir, m.index));
    const src = m[1].startsWith('db:') ? simpanan.get(m[1].slice(3)) : urlGambar(m[1]);
    if (src) {
      const img = document.createElement('img');
      img.className = 'gbr'; img.src = src; img.alt = m[2] || 'Gambar';
      wadah.append(img);
    } else wadah.append(m[1].startsWith('db:') && proses.has(m[1].slice(3)) ? '[memuat gambar…]' : '[gambar tidak termuat]');
    akhir = m.index + m[0].length;
  }
  if (akhir < teks.length) wadah.append(teks.slice(akhir));
  return wadah;
}
