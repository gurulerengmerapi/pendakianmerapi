// Kontrol sentuh: joystick kiri (tarik penuh = lari), tombol lompat kanan, geser layar kanan untuk memutar kamera.
// Juga bisa dipakai di komputer: W A S D / panah, Shift untuk lari, Spasi untuk lompat, seret mouse untuk kamera.
const RADIUS = 58;          // jarak tarik joystick dalam piksel CSS
const AMBANG_LARI = .9;     // tarik sejauh ini atau lebih = lari
const MATI = .12;

export class Kontrol {
  constructor(layar, { joystick, knob, tombolLompat }) {
    this.layar = layar; this.stik = joystick; this.knob = knob;
    this.x = 0; this.y = 0; this.besar = 0; this.lari = false;
    this.yaw = 0; this.pitch = .3; this.lompat = false;
    this.pStik = null; this.pKamera = null; this.asal = null; this.akhir = null;
    this.tombol = new Set();
    layar.addEventListener('pointerdown', e => this.#turun(e));
    layar.addEventListener('pointermove', e => this.#gerak(e));
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => layar.addEventListener(n, e => this.#naik(e)));
    layar.addEventListener('contextmenu', e => e.preventDefault());
    tombolLompat.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.lompat = true; tombolLompat.classList.add('tekan'); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => tombolLompat.addEventListener(n, () => tombolLompat.classList.remove('tekan')));
    window.addEventListener('keydown', e => { if (e.repeat) return; this.tombol.add(e.code); if (e.code === 'Space') { this.lompat = true; e.preventDefault(); } });
    window.addEventListener('keyup', e => this.tombol.delete(e.code));
    window.addEventListener('blur', () => this.tombol.clear());
  }

  #turun(e) {
    if (e.target.closest('.tombol, button')) return;
    const kiri = e.clientX < innerWidth * .46;
    if (kiri && this.pStik === null) {
      this.pStik = e.pointerId; this.asal = { x: e.clientX, y: e.clientY };
      this.stik.style.setProperty('--x', e.clientX + 'px'); this.stik.style.setProperty('--y', e.clientY + 'px');
      this.stik.classList.add('aktif'); this.layar.setPointerCapture(e.pointerId); this.#stik(e);
    } else if (!kiri && this.pKamera === null) {
      this.pKamera = e.pointerId; this.akhir = { x: e.clientX, y: e.clientY }; this.layar.setPointerCapture(e.pointerId);
    }
  }
  #gerak(e) {
    if (e.pointerId === this.pStik) this.#stik(e);
    else if (e.pointerId === this.pKamera) {
      const dx = e.clientX - this.akhir.x, dy = e.clientY - this.akhir.y; this.akhir = { x: e.clientX, y: e.clientY };
      this.yaw -= dx * .0058; this.pitch = Math.max(-.12, Math.min(1.25, this.pitch + dy * .0042));
    }
  }
  #naik(e) {
    if (e.pointerId === this.pStik) {
      this.pStik = null; this.x = this.y = this.besar = 0; this.lari = false;
      this.stik.classList.remove('aktif', 'lari'); this.knob.style.transform = '';
    } else if (e.pointerId === this.pKamera) this.pKamera = null;
  }
  #stik(e) {
    let dx = e.clientX - this.asal.x, dy = e.clientY - this.asal.y; const j = Math.hypot(dx, dy);
    const k = Math.min(1, j / RADIUS);
    if (j > 0) { dx /= j; dy /= j; }
    this.knob.style.transform = `translate(${dx * k * RADIUS}px, ${dy * k * RADIUS}px)`;
    if (k < MATI) { this.x = this.y = this.besar = 0; this.lari = false; }
    else { this.x = dx; this.y = dy; this.besar = k; this.lari = k >= AMBANG_LARI; }
    this.stik.classList.toggle('lari', this.lari);
  }

  // Arah gerak di dunia (sumbu x dan z), relatif terhadap arah kamera.
  baca() {
    let sx = this.x * this.besar, sy = this.y * this.besar, besar = this.besar, lari = this.lari;
    const t = this.tombol;
    if (!besar) {
      const kx = (t.has('KeyD') || t.has('ArrowRight') ? 1 : 0) - (t.has('KeyA') || t.has('ArrowLeft') ? 1 : 0);
      const ky = (t.has('KeyS') || t.has('ArrowDown') ? 1 : 0) - (t.has('KeyW') || t.has('ArrowUp') ? 1 : 0);
      if (kx || ky) { const m = Math.hypot(kx, ky); sx = kx / m; sy = ky / m; besar = 1; lari = t.has('ShiftLeft') || t.has('ShiftRight'); }
    }
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const m = Math.hypot(sx, sy) || 1;
    const depan = -sy / m, kanan = sx / m;       // layar atas = maju
    const lompat = this.lompat; this.lompat = false;
    return { arahX: depan * -s + kanan * c, arahZ: depan * -c + kanan * -s, besar, lari, lompat };
  }
}
