// Rute pendakian berkelok.
// Seluruh logika game memakai "koordinat rute": x = geser samping (u), z = minus jarak tempuh (-s), jalur tampak lurus.
// Tampilan dilengkungkan mengikuti rute di tahap penggambaran (shader), jadi fisika, rintangan, NPC, dan server tidak berubah.
export const PANJANG = 1720, LANGKAH = 8, JUMLAH = Math.ceil(PANJANG / LANGKAH) + 2;
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Arah jalur (radian, 0 = lurus ke utara). Dua gelombang menghasilkan kelokan besar dan kecil; awal dan akhir dibuat lurus.
const arah = s => 1.0 * (.62 * Math.sin(2 * Math.PI * s / 460 + .6) + .38 * Math.sin(2 * Math.PI * s / 205 + 2.2)) * sm(0, 70, s) * (1 - sm(1580, 1700, s));

// Tiap potongan 8 m berupa busur berkelengkungan tetap: [x, z, arah awal, kelengkungan].
export const RUTE = (() => {
  const a = []; let x = 0, z = 0;
  for (let i = 0; i < JUMLAH; i++) {
    const s0 = i * LANGKAH, f0 = arah(s0), f1 = arah(s0 + LANGKAH), k = (f1 - f0) / LANGKAH;
    a.push([x, z, f0, k]);
    if (Math.abs(k) < 1e-5) { x += LANGKAH * Math.sin(f0); z -= LANGKAH * Math.cos(f0); }
    else { x += (Math.cos(f0) - Math.cos(f1)) / k; z += (Math.sin(f0) - Math.sin(f1)) / k; }
  }
  return a;
})();

// Koordinat rute (x, y, z) -> koordinat dunia. Rumusnya sama persis dengan di shader.
export function ruteKeDunia(x, y, z, out = {}) {
  const s = -z, i = Math.max(0, Math.min(JUMLAH - 1, Math.floor(s / LANGKAH))), [px, pz, f0, k] = RUTE[i], ds = s - i * LANGKAH, f = f0 + k * ds;
  let qx, qz;
  if (Math.abs(k) < 1e-5) { qx = px + ds * Math.sin(f0); qz = pz - ds * Math.cos(f0); }
  else { qx = px + (Math.cos(f0) - Math.cos(f)) / k; qz = pz + (Math.sin(f0) - Math.sin(f)) / k; }
  out.x = qx + x * Math.cos(f); out.y = y; out.z = qz + x * Math.sin(f);
  return out;
}
export const arahRute = s => { const i = Math.max(0, Math.min(JUMLAH - 1, Math.floor(s / LANGKAH))), [, , f0, k] = RUTE[i]; return f0 + k * (s - i * LANGKAH); };

function glsl() {
  const data = RUTE.map(r => 'vec4(' + r.map(v => v.toFixed(5)).join(',') + ')').join(',');
  const cari = 'int i = int( clamp( floor( s * ' + (1 / LANGKAH).toFixed(6) + ' ), 0.0, float( PD_N - 1 ) ) ); vec4 d = PD[ i ]; float ds = s - float( i ) * ' + LANGKAH.toFixed(1) + '; float f = d.z + d.w * ds;';
  return `
const int PD_N = ${JUMLAH};
const vec4 PD[ PD_N ] = vec4[ PD_N ]( ${data} );
vec4 pdWarp( vec4 p ) {
  float s = -p.z; ${cari}
  vec2 q;
  if ( abs( d.w ) < 1e-5 ) q = d.xy + ds * vec2( sin( d.z ), -cos( d.z ) );
  else q = d.xy + vec2( cos( d.z ) - cos( f ), sin( d.z ) - sin( f ) ) / d.w;
  q += p.x * vec2( cos( f ), sin( f ) );
  return vec4( q.x, p.y, q.y, p.w );
}
vec3 pdWarpNormal( vec3 n, vec4 p ) {
  float s = -p.z; ${cari}
  float c = cos( f ), sn = sin( f );
  return vec3( n.x * c - n.z * sn, n.y, n.x * sn + n.z * c );
}
`;
}

// Memasang pelengkung ke shader bawaan Three.js. Harus dipanggil sebelum bahan apa pun dirender.
export function pasangWarp(T) {
  const C = T.ShaderChunk, ganti = (nama, dari, ke) => { if (!C[nama].includes(dari)) throw new Error('Shader ' + nama + ' tidak cocok dengan versi Three.js ini'); C[nama] = C[nama].replace(dari, ke); };
  C.logdepthbuf_pars_vertex += glsl();
  ganti('project_vertex', 'mvPosition = modelViewMatrix * mvPosition;', 'mvPosition = viewMatrix * pdWarp( modelMatrix * mvPosition );');
  ganti('worldpos_vertex', 'worldPosition = modelMatrix * worldPosition;', 'worldPosition = pdWarp( modelMatrix * worldPosition );');
  ganti('defaultnormal_vertex', 'transformedNormal = normalMatrix * transformedNormal;',
    'vec4 pdP = vec4( position, 1.0 );\n#ifdef USE_INSTANCING\npdP = instanceMatrix * pdP;\n#endif\npdP = modelMatrix * pdP;\ntransformedNormal = mat3( viewMatrix ) * pdWarpNormal( mat3( modelMatrix ) * transformedNormal, pdP );');
  ganti('sprite_vert', 'vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );', 'vec4 mvPosition = viewMatrix * pdWarp( modelMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) );');
  T.ShaderLib.sprite.vertexShader = C.sprite_vert;
  // Batas pandang (frustum culling) memakai koordinat rute, bukan koordinat tampilan: dimatikan, dan dunia menyembunyikan potongan yang jauh sendiri.
  const asli = T.Object3D.prototype.add;
  T.Object3D.prototype.add = function (...o) { for (const x of o) if (x && x.traverse) x.traverse(n => { n.frustumCulled = false; }); return asli.apply(this, o); };
}
