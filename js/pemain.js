// Pemain: gerak, lari, lompat, stamina, dan animasi. Semua kecepatan dalam meter per detik.
import * as T from './vendor/three.module.min.js';
import { tinggiTanah, zona, aman, BATAS } from './dunia.js';

export const JALAN = 3.4, LARI = 6.2, LONCAT = 6.4, GRAVITASI = 20, LANGKAH_NAIK = .45;

export class Pemain {
  constructor(avatar) {
    this.av = avatar;
    this.pos = new T.Vector3(0, 0, 4);
    this.vx = 0; this.vz = 0; this.vy = 0;
    this.hadap = Math.PI;       // karakter menghadap -z (arah jalur)
    this.diTanah = true; this.sejakTanah = 0; this.bufferLompat = 0;
    this.sehat = 100; this.stamina = 100; this.lelah = false; this.jedaStamina = 0;
    this.sedangLari = false; this.kecepatan = 0; this.fase = 0; this.kebal = 0;
    this.aman = this.pos.clone();
    this.waktuAman = 0;
    this.peristiwa = [];  // pesan untuk HUD: { teks, jenis }
    this.pos.y = tinggiTanah(this.pos.x, this.pos.z);
    this.#taruh();
  }

  minta(arahX, arahZ, besar, lari, lompat) { this.in = { arahX, arahZ, besar, lari, lompat }; }

  perbarui(dt, kini) {
    const inp = this.in || { arahX: 0, arahZ: 0, besar: 0, lari: false, lompat: false };
    if (inp.lompat) this.bufferLompat = .14;
    else this.bufferLompat = Math.max(0, this.bufferLompat - dt);
    this.kebal = Math.max(0, this.kebal - dt);

    // stamina
    const bergerak = inp.besar > .15;
    const bisaLari = bergerak && inp.lari && this.stamina > 0 && !this.lelah;
    this.sedangLari = bisaLari && this.diTanah;
    if (bisaLari) { this.stamina = Math.max(0, this.stamina - 20 * dt); this.jedaStamina = .7; if (this.stamina <= 0) this.lelah = true; }
    else { this.jedaStamina = Math.max(0, this.jedaStamina - dt); if (!this.jedaStamina) this.stamina = Math.min(100, this.stamina + (bergerak ? 12 : 22) * dt); }
    if (this.lelah && this.stamina >= 25) this.lelah = false;

    // kecepatan tujuan
    const lerengFaktor = this.diTanah ? 1 - Math.min(.45, this.lereng() * .45) : 1;
    // di udara kecepatan datar dibatasi 80% supaya lompatan tidak terlalu jauh dan mudah mendarat di batu pijakan
    const maks = (bisaLari ? LARI : JALAN) * (bisaLari ? 1 : Math.min(1, inp.besar / .9)) * lerengFaktor * (this.diTanah ? 1 : .8) * (this.lumpur ? .55 : 1);
    const tx = bergerak ? inp.arahX * maks : 0, tz = bergerak ? inp.arahZ * maks : 0;
    const a = (this.diTanah ? 34 : 14) * dt;
    this.vx += Math.max(-a, Math.min(a, tx - this.vx));
    this.vz += Math.max(-a, Math.min(a, tz - this.vz));

    // lompat (dengan jeda waktu "coyote" dan buffer tombol)
    this.sejakTanah = this.diTanah ? 0 : this.sejakTanah + dt;
    if (this.bufferLompat > 0 && this.sejakTanah < .12) {
      this.vy = LONCAT; this.diTanah = false; this.sejakTanah = 1; this.bufferLompat = 0; this.baruLompat = true;
    }

    // gerak horizontal dengan geser di dinding
    const naik = this.diTanah ? LANGKAH_NAIK : .12;
    let nx = this.pos.x + (this.vx + (this.angin || 0)) * dt, nz = this.pos.z + this.vz * dt;
    nx = Math.max(-BATAS.x, Math.min(BATAS.x, nx)); nz = Math.max(BATAS.zMin, Math.min(BATAS.zMax, nz));
    const bisa = (x, z) => tinggiTanah(x, z) - this.pos.y <= naik;
    if (bisa(nx, nz)) { this.pos.x = nx; this.pos.z = nz; }
    else if (bisa(nx, this.pos.z)) { this.pos.x = nx; this.vz *= .3; }
    else if (bisa(this.pos.x, nz)) { this.pos.z = nz; this.vx *= .3; }
    else { this.vx *= .3; this.vz *= .3; }

    // gerak vertikal
    const tanahLama = this.diTanah;
    this.vy -= GRAVITASI * dt;
    this.pos.y += this.vy * dt;
    const tanah = tinggiTanah(this.pos.x, this.pos.z);
    if (this.pos.y <= tanah) { this.pos.y = tanah; if (this.vy < -3) this.mendarat = true; this.vy = 0; this.diTanah = true; }
    else if (tanahLama && this.vy <= 0 && this.pos.y - tanah < .3) { this.pos.y = tanah; this.vy = 0; this.diTanah = true; }  // menempel saat turun tangga atau lereng
    else this.diTanah = false;

    // bahaya
    const z = zona(this.pos.x, this.pos.z, this.pos.y);
    if (z && !this.kebal) this.#kena(z);
    this.waktuAman += dt;
    if (this.diTanah && !z && aman(this.pos.x, this.pos.z) && this.waktuAman > .4) { this.aman.copy(this.pos); this.waktuAman = 0; }

    this.kecepatan = Math.hypot(this.vx, this.vz);
    this.#animasi(dt, kini);
  }

  lereng() {
    const e = .6, y = tinggiTanah(this.pos.x, this.pos.z);
    return Math.max(0, Math.hypot(tinggiTanah(this.pos.x + e, this.pos.z) - y, tinggiTanah(this.pos.x, this.pos.z + e) - y) / e);
  }

  #kena(jenis) {
    const dmg = jenis === 'lava' ? 25 : jenis === 'air' ? 12 : jenis === 'gas' ? 10 : jenis === 'pocong' || jenis === 'batu' ? 15 : 20;
    this.sehat = Math.max(0, this.sehat - dmg);
    this.kebal = 1.6;
    this.peristiwa.push({ jenis: 'luka', teks: (jenis === 'lava' ? 'Terbakar lava' : jenis === 'air' ? 'Terseret air' : jenis === 'pocong' ? 'Disergap pocong' : jenis === 'batu' ? 'Tertimpa batu longsor' : jenis === 'gas' ? 'Terhirup gas belerang' : jenis === 'bom' ? 'Terkena batu pijar' : 'Jatuh ke jurang') + '! Sehat -' + dmg });
    if (this.sehat <= 0) {
      this.sehat = 100; this.stamina = 100;
      const k = this.kembali || { x: 0, z: 4, nama: 'Klangon' }; this.pos.set(k.x, 0, k.z); this.pos.y = tinggiTanah(k.x, k.z);
      this.peristiwa.push({ jenis: 'info', teks: 'Sehat habis, kembali ke ' + k.nama });
    } else if (!['pocong', 'batu', 'gas', 'bom'].includes(jenis)) this.pos.copy(this.aman);
    if (!['pocong', 'batu', 'gas', 'bom'].includes(jenis) || this.sehat <= 0) { this.vx = this.vz = this.vy = 0; this.diTanah = true; }
  }
  serang(jenis) { if (!this.kebal) this.#kena(jenis); }

  minum() { if (this.stamina >= 100) return false; this.stamina = Math.min(100, this.stamina + 40); this.lelah = false; return true; }

  #animasi(dt, kini) {
    const g = this.av;
    if (this.kecepatan > .4) {
      const t = Math.atan2(this.vx, this.vz); let d = t - this.hadap; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.hadap += d * Math.min(1, dt * 14);
    }
    const { kaki, tangan } = g.userData;
    const laju = this.kecepatan / JALAN;
    this.fase += dt * (this.sedangLari ? 13 : 8.5) * Math.min(1.4, laju);
    let ayun = this.diTanah ? Math.min(1, laju) * (this.sedangLari ? .95 : .6) : 0;
    const s = Math.sin(this.fase) * ayun;
    if (this.diTanah) {
      kaki[0].rotation.x = s; kaki[1].rotation.x = -s;
      tangan[0].rotation.x = -s * .9; tangan[1].rotation.x = s * .9;
      tangan[0].rotation.z = 0; tangan[1].rotation.z = 0;
    } else {
      const naik = this.vy > 0;
      kaki[0].rotation.x = naik ? -.5 : .2; kaki[1].rotation.x = naik ? .35 : -.2;
      tangan[0].rotation.x = -2.6 + (naik ? 0 : .5); tangan[1].rotation.x = -2.6 + (naik ? 0 : .5);
      tangan[0].rotation.z = .3; tangan[1].rotation.z = -.3;
    }
    g.rotation.y = this.hadap;
    g.rotation.x = this.diTanah ? (this.sedangLari ? -.2 : -laju * .05) : 0;   // sedikit condong ke depan saat lari
    const napas = this.kecepatan < .3 && this.diTanah ? Math.sin(kini * 2.2) * .012 : 0;
    g.scale.y = 1 + napas;
    const loncat = this.diTanah ? Math.abs(Math.sin(this.fase)) * ayun * .05 : 0;
    g.position.set(this.pos.x, this.pos.y + loncat, this.pos.z);
    g.visible = this.kebal <= 0 || Math.floor(kini * 14) % 2 === 0;     // berkedip setelah terluka
  }

  #taruh() { this.av.position.copy(this.pos); }
}
