// Suara dibuat langsung dengan WebAudio (tanpa berkas audio): musik latar tiap waktu hari, efek suara, dan suasana sungai dan angin.
let ctx = null, master, musikG, sfxG, ambG, derauBuf, sungai, angin, mesinNode = null, nyala = true, waktu = 'pagi', nada = 0, timer = 0;
try { nyala = localStorage.getItem('pd-suara') !== '0'; } catch (e) { /* penyimpanan tidak tersedia: tetap menyala */ }

// Pagi cerah dan ringan, sore hangat dan melambat, malam jarang dan syahdu.
const SKALA = { pagi: { dasar: 261.63, langkah: [0, 2, 4, 7, 9, 12, 14], tempo: .55 }, sore: { dasar: 220, langkah: [0, 2, 4, 7, 9, 12], tempo: .75 }, malam: { dasar: 196, langkah: [0, 3, 5, 7, 10, 12], tempo: 1.05 } };
const frek = (dasar, s) => dasar * 2 ** (s / 12);
export const aktif = () => nyala;

export function mulai() {
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = nyala ? 1 : 0; master.connect(ctx.destination);
  [musikG, sfxG, ambG] = [.55, .9, 1].map(v => { const g = ctx.createGain(); g.gain.value = v; g.connect(master); return g; });
  derauBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = derauBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  sungai = latar(700, 'bandpass'); angin = latar(420, 'lowpass');
  document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else ctx.resume(); });
  putarMusik();
}
function latar(hz, tipe) {
  const s = ctx.createBufferSource(); s.buffer = derauBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = tipe; f.frequency.value = hz; const g = ctx.createGain(); g.gain.value = 0;
  s.connect(f).connect(g).connect(ambG); s.start(); return g;
}
export function toggle() {
  nyala = !nyala; try { localStorage.setItem('pd-suara', nyala ? '1' : '0'); } catch (e) { /* abaikan */ }
  if (ctx) master.gain.setTargetAtTime(nyala ? 1 : 0, ctx.currentTime, .05);
  return nyala;
}
// s dan a: 0 sampai 1 (seberapa dekat sungai, seberapa kencang angin)
export function suasana(s, a) { if (!ctx) return; const t = ctx.currentTime; sungai.gain.setTargetAtTime(s * .2, t, .3); angin.gain.setTargetAtTime(a * .16, t, .4); }
export function musik(w) { if (SKALA[w]) { waktu = w; nada = 0; } }

function not(f, t0, dur, tipe, vol, tujuan, serang = .03) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipe; o.frequency.value = f;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + serang); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  o.connect(g).connect(tujuan); o.start(t0); o.stop(t0 + dur + .05);
}
function putarMusik() {
  const k = SKALA[waktu];
  if (ctx.state === 'running' && nyala) {
    const t = ctx.currentTime + .05;
    if (nada % 8 === 0) for (const s of [0, 7, 12]) not(frek(k.dasar / 2, s), t, k.tempo * 8, 'sine', .06, musikG, 1.2);   // alas panjang
    if (Math.random() < .78) not(frek(k.dasar, k.langkah[Math.floor(Math.random() * k.langkah.length)] + (Math.random() < .3 ? 12 : 0)), t, k.tempo * 1.6, waktu === 'malam' ? 'sine' : 'triangle', .1, musikG);
    nada++;
  }
  timer = setTimeout(putarMusik, k.tempo * 1000);
}

function bunyi(f1, f2, dur, tipe, vol, tunda = 0) {
  const t = ctx.currentTime + tunda, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipe;
  o.frequency.setValueAtTime(f1, t); o.frequency.linearRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(sfxG); o.start(t); o.stop(t + dur + .05);
}
function derau(dur, vol, hz) {
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = derauBuf; f.type = 'bandpass'; f.frequency.value = hz * (.85 + Math.random() * .3);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f).connect(g).connect(sfxG); s.start(t, Math.random()); s.stop(t + dur + .02);
}
const EFEK = {
  langkah: () => derau(.07, .16, 900), mendarat: () => derau(.1, .3, 320),
  lompat: () => bunyi(260, 520, .16, 'square', .09), klik: () => bunyi(660, 660, .05, 'triangle', .12),
  luka: () => bunyi(220, 70, .35, 'sawtooth', .2), salah: () => bunyi(200, 140, .3, 'square', .14),
  pos: () => bunyi(587, 880, .18, 'triangle', .15),
  benar: () => { bunyi(523, 523, .12, 'triangle', .18); bunyi(784, 784, .2, 'triangle', .18, .1); },
  aman: () => [523, 659, 784, 1047].forEach((f, i) => bunyi(f, f, .24, 'triangle', .18, i * .1)),
  puncak: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => bunyi(f, f, .3, 'triangle', .2, i * .13)),
};
export function sfx(nama) { if (ctx && nyala && ctx.state === 'running' && EFEK[nama]) EFEK[nama](); }

// Dengung mesin jip selama adegan Klangon ke Pos 1.
export function mesin(hidup) {
  if (!ctx) return;
  if (hidup && !mesinNode) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = 46; f.type = 'lowpass'; f.frequency.value = 220; g.gain.value = .13; l.frequency.value = 9; lg.gain.value = 6;
    l.connect(lg).connect(o.frequency); o.connect(f).connect(g).connect(sfxG); o.start(); l.start(); mesinNode = { o, l, g };
  } else if (!hidup && mesinNode) {
    const m = mesinNode; mesinNode = null; m.g.gain.setTargetAtTime(0, ctx.currentTime, .15); setTimeout(() => { m.o.stop(); m.l.stop(); }, 800);
  }
}
