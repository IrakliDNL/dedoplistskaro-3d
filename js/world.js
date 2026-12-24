// Loads map blocks and answers the one question everything shares: how high is the ground here?
import { BLOCK, ss, ll, get } from './geo.js';
import { PLACES, local, cleared, replaced, lawned, inShape } from './landmarks/index.js';
import { prepare, carve, sharpen, R } from './relief.js';
const SP = [0, 0];
const Q = 1/19, HQ = 1/32, HO = 50;
const unzip = async body => new Uint8Array(await new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
export async function gunz(url) { const r = await get(url); if (!r.ok) throw new Error(url + ' ' + r.status); return unzip(r.body); }
const cr = (a, b, c, d, t) => b + .5*t*(c - a + t*(2*a - 5*b + 4*c - d + t*(3*(b-c) + d - a)));
export class Grid {
  constructor(h, nx, nz, x0, z0, g) { this.h = h; this.nx = nx; this.nz = nz; this.x0 = x0; this.z0 = z0; this.g = g; }
  at(x, z) {                                     // smooth (bicubic) height
    const n = this.nx, h = this.h; let u = (x - this.x0)/this.g, v = (z - this.z0)/this.g;
    u = u < 1 ? 1 : u > n-2.001 ? n-2.001 : u; v = v < 1 ? 1 : v > this.nz-2.001 ? this.nz-2.001 : v;
    const i = u|0, j = v|0, f = u-i, k = (j-1)*n + i - 1, r = o => cr(h[o], h[o+1], h[o+2], h[o+3], f);
    return cr(r(k), r(k+n), r(k+2*n), r(k+3*n), v-j);
  }
}
export function undelta(u8, nx, nz, scale, off, chain) {
  const d = new Uint16Array(u8.buffer, u8.byteOffset, nx*nz), h = new Float32Array(nx*nz); let first = 0;
  for (let r = 0, k = 0; r < nz; r++) { let v = chain ? first = (first + d[k]) & 65535 : d[k]; h[k++] = v*scale - off; for (let c = 1; c < nx; c++, k++) { v = (v + d[k]) & 65535; h[k] = v*scale - off; } }
  return h;
}
const TC = ll(46.1085, 41.4640);
// Pavements: the map does not record them, so they follow the asphalt streets in the middle of the main town (approximate).
export const PW = 1.75, PH = .13;
export const paved = (r, x, z) => r.s === 0 && !r.br && r.hw >= 2.4 && r.cl >= 5 && r.cl < 12 && Math.hypot(x-TC[0], z-TC[1]) < (r.cl >= 8 ? 1500 : 900);
class Block {
  constructor(bx, bz, u8, cliffs) {
    this.bx = bx; this.bz = bz; const x0 = this.x0 = bx*BLOCK, z0 = this.z0 = bz*BLOCK, dv = new DataView(u8.buffer), ns = dv.getUint32(4, true), S = {};
    let o = 8 + ns*8; for (let i = 0; i < ns; i++) { const id = dv.getUint32(8+i*8, true), len = dv.getUint32(12+i*8, true); S[id] = new Uint8Array(u8.buffer, o, len); o += len + (-len & 3); }
    this.dem = new Grid(undelta(S[1], 131, 131, HQ, HO, true), 131, 131, x0-25, z0-25, 25); this.c = S[2]; this.cov = S[3]; this.hasW = this.c.includes(6); prepare(this, cliffs, S[19]);
    const pts = s => new Uint16Array(s.buffer, s.byteOffset, s.length >> 1), X = v => v*Q + x0 - 100, Z = v => v*Q + z0 - 100, H = v => v*HQ - HO;
    // roads
    this.roads = []; let p = pts(S[5]), k = 0, v = new DataView(S[4].buffer, S[4].byteOffset, S[4].length);
    for (let i = 0; i < S[4].length; i += 16) {
      const n = v.getUint16(i, true), f = v.getUint8(i+5), r = { n, cl: v.getUint8(i+2), s: v.getUint8(i+3), hw: v.getUint8(i+4)/10, br: f&1, ja: f&2, jb: f&4, kn: f&8, nm: v.getUint16(i+6, true), s0: v.getFloat32(i+8, true), L: v.getFloat32(i+12, true), X: new Float64Array(n), Z: new Float64Array(n), H: new Float32Array(n), S: new Float32Array(n) };
      for (let q = 0; q < n; q++, k += 3) { r.X[q] = X(p[k]); r.Z[q] = Z(p[k+1]); r.H[q] = H(p[k+2]); r.S[q] = q ? r.S[q-1] + Math.hypot(r.X[q]-r.X[q-1], r.Z[q]-r.Z[q-1]) : r.s0; }
      this.roads.push(r);
    }
    // streams and canals
    this.wl = []; p = pts(S[9]); k = 0; v = new DataView(S[8].buffer, S[8].byteOffset, S[8].length);
    for (let i = 0; i < S[8].length; i += 4) { const n = v.getUint16(i, true), f = v.getUint8(i+3), r = { n, w: v.getUint8(i+2)/5, dry: f&1, kind: f&14, X: new Float64Array(n), Z: new Float64Array(n), H: new Float32Array(n) }; for (let q = 0; q < n; q++, k += 3) { r.X[q] = X(p[k]); r.Z[q] = Z(p[k+1]); r.H[q] = H(p[k+2]); } r.dep = f&2 ? 1.7 : f&8 ? 1.2 : .8; this.wl.push(r); }
    // buildings, except those a hand-built place replaces
    this.pl = PLACES.filter(q => q.x+q.r > x0-50 && q.x-q.r < x0+BLOCK+50 && q.z+q.r > z0-50 && q.z-q.r < z0+BLOCK+50); for (const q of this.pl) for (const [s, v] of q.land || []) for (let j = Math.max((q.z-q.r-z0)/10|0, 0); j < 320 && z0+j*10 < q.z+q.r; j++) for (let i = Math.max((q.x-q.r-x0)/10|0, 0); i < 320 && x0+i*10 < q.x+q.r; i++) if (inShape(s, ...local(q, x0+i*10+5, z0+j*10+5))) this.c[j*320+i] = v;
    this.b = []; this.bt = new Map(); p = pts(S[7]); k = 0; v = new DataView(S[6].buffer, S[6].byteOffset, S[6].length);
    for (let i = 0; i < S[6].length; i += 8) {
      const np = v.getUint8(i+3), b = { t: v.getUint8(i), F: v.getUint8(i+1), roof: v.getUint8(i+2)&15, front: v.getUint8(i+2)>>4, town: np>>6&1, known: np>>7, seed: v.getUint16(i+4, true), nm: v.getUint16(i+6, true), P: [] };
      for (let q = 0; q < (np&63); q++, k += 5) { const a = p[k+2]/65536*2*Math.PI; b.P.push({ x: X(p[k]), z: Z(p[k+1]), ux: Math.cos(a), uz: Math.sin(a), hl: p[k+3]/100, hb: p[k+4]/100 }); }
      const q = b.P[0]; if (this.pl.some(e => replaced(e, q.x, q.z))) continue; const t = Math.floor((q.x-x0)/200) + Math.floor((q.z-z0)/200)*16; (this.bt.get(t) || this.bt.set(t, []).get(t)).push(b); this.b.push(b);
    }
    // yards, gates, poles with wires, small real things
    this.ft = new Map(); this.gt = new Map(); this.pl2 = []; this.pr = []; this.po = new Map(); this.fences = !!S[13]; const own = (x, z) => this.pl.some(e => cleared(e, x, z)), tl = (x, z) => Math.floor((x-x0)/200) + Math.floor((z-z0)/200)*16, add2 = (m, t, o) => (m.get(t) || m.set(t, []).get(t)).push(o);
    if (S[13]) {
      p = pts(S[14]); k = 0; for (let i = 0; i < S[13].length; i += 4) { const n = S[13][i], kd = S[13][i+1], sd = S[13][i+2]+S[13][i+3]*256; let run = []; const put = cutOff => { if (run.length && !(cutOff && run.reduce((t, f) => t+f.hl*2, 0) < 4)) for (const f of run) add2(this.ft, tl(f.x, f.z), f); run = []; }; let off = false; for (let q = 0; q < n; q++, k += 2) { if (!q) continue; const xa = X(p[k-2]), za = Z(p[k-1]), xb = X(p[k]), zb = Z(p[k+1]), L = Math.hypot(xb-xa, zb-za), x = (xa+xb)/2, z = (za+zb)/2; if (L < .3) continue; if (own(x, z)) { put(true); off = true; continue; } run.push({ k: kd, s: sd, x0: xa, z0: za, x1: xb, z1: zb, x, z, ux: (xb-xa)/L, uz: (zb-za)/L, hl: L/2, hb: kd === 6 ? .35 : kd === 1 ? .22 : .12 }); } put(off); }      // no short stumps where a hand-built place cut a fence
      p = pts(S[15]); for (let i = 0; i < p.length; i += 4) { const x = X(p[i]), z = Z(p[i+1]), a = p[i+2]/65536*2*Math.PI; if (!own(x, z)) add2(this.gt, tl(x, z), { x, z, a, k: p[i+3]&255, s: p[i+3]>>8, ux: Math.cos(a), uz: Math.sin(a), hl: 1.9, hb: .14 }); }
      p = pts(S[17]); k = 0; for (let i = 0; i < S[16].length; i += 4) { const n = S[16][i]+S[16][i+1]*256, l = { n, k: S[16][i+2], s: S[16][i+3], X: [], Z: [], A: [], F: [], O: [] }; for (let q = 0; q < n; q++, k += 3) { const x = p[k]/13+x0-800, z = p[k+1]/13+z0-800; l.X.push(x); l.Z.push(z); l.A.push((p[k+2]&65534)/65536*2*Math.PI); l.F.push(p[k+2]&1); const o = own(x, z); l.O.push(o); if (!o) add2(this.po, tl(x, z), l.k === 1 ? { x, z, ux: 1, uz: 0, hl: 1.9, hb: 1.9 } : { x, z, ux: 1, uz: 0, hl: .14, hb: .14 }); } this.pl2.push(l); }
      v = new DataView(S[18].buffer, S[18].byteOffset, S[18].length); for (let i = 0; i < S[18].length; i += 8) { const x = X(v.getUint16(i, true)), z = Z(v.getUint16(i+2, true)); if (!own(x, z)) this.pr.push({ x, z, k: v.getUint8(i+4), s: v.getUint8(i+5), nm: v.getUint16(i+6, true), hl: .3, hb: .3, ux: 1, uz: 0 }); const q = this.pr[this.pr.length-1]; if (q && q.x === x && q.z === z && (q.k > 19 || q.k === 0 || q.k === 1 || q.k === 5 || q.k === 10)) add2(this.po, tl(x, z), q.k > 19 ? { x, z, ux: 1, uz: 0, hl: .15, hb: .15 } : q); }
    }
    // gardens: within 40 m of a house the trees are garden trees, even where the satellite sees "forest"
    this.yd = new Uint8Array(16384); for (const b of this.b) for (const q of b.P) { const R = 40+q.hl, i0 = Math.max(Math.floor((q.x-R-x0)/25), 0), i1 = Math.min(Math.floor((q.x+R-x0)/25), 127), j0 = Math.max(Math.floor((q.z-R-z0)/25), 0), j1 = Math.min(Math.floor((q.z+R-z0)/25), 127); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot(x0+i*25+12-q.x, z0+j*25+12-q.z) < R) this.yd[j*128+i] = 1; }
    // water surfaces
    p = pts(S[10]); const nv = p.length/3; this.wv = new Float32Array(nv*3); for (let i = 0; i < nv; i++) { this.wv[i*3] = p[i*3]*Q - 100; this.wv[i*3+1] = H(p[i*3+2]) - .15; this.wv[i*3+2] = p[i*3+1]*Q - 100; }
    this.wi = new Uint32Array(S[11].buffer.slice(S[11].byteOffset, S[11].byteOffset + S[11].length)); this.wt = pts(S[12]);
    // roads and paths climb with ground that a hand-built place reshapes
    for (const e of this.pl) if (e.terrain) for (const r of this.roads) if (!r.br) for (let q = 0; q < r.n; q++) if ((r.X[q]-e.x)**2+(r.Z[q]-e.z)**2 < e.r*e.r) r.H[q] = e.terrain(...local(e, r.X[q], r.Z[q]), r.H[q], r.X[q], r.Z[q]);
    // everything that shapes the ground, in 25 m cells
    const seg = [], ref = []; const add = (r, type, hw, i) => { const dx = r.X[i+1]-r.X[i], dz = r.Z[i+1]-r.Z[i]; seg.push(r.X[i], r.Z[i], dx, dz, r.H[i], r.H[i+1]-r.H[i], hw, 1/Math.max(dx*dx+dz*dz, 1e-4)); ref.push(r); this._t.push(type); };
    this._t = []; for (const r of this.roads) for (let i = 0; i+1 < r.n; i++) add(r, r.br ? 2 : 0, r.hw, i); for (const r of this.wl) for (let i = 0; i+1 < r.n; i++) add(r, 1, r.w/2, i);
    this.sg = new Float64Array(seg); this.ref = ref; this.ty = new Uint8Array(this._t); this.head = new Int32Array(16384).fill(-1); const nx = [], es = [];
    for (let s = 0; s < ref.length; s++) {
      const a = s*8, m = this.sg[a+6] + 7.2, xa = this.sg[a], xb = xa + this.sg[a+2], za = this.sg[a+1], zb = za + this.sg[a+3];
      const i0 = Math.max(Math.floor((Math.min(xa, xb)-m-x0)/25), 0), i1 = Math.min(Math.floor((Math.max(xa, xb)+m-x0)/25), 127), j0 = Math.max(Math.floor((Math.min(za, zb)-m-z0)/25), 0), j1 = Math.min(Math.floor((Math.max(za, zb)+m-z0)/25), 127);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { nx.push(this.head[j*128+i]); this.head[j*128+i] = es.length; es.push(s); }
    }
    this.nx = new Int32Array(nx); this.es = new Int32Array(es);
    // places that shape the ground themselves; the distant terrain gets the same shape on its coarse squares
    this.ml = []; for (const q of this.pl) for (const m of q.mounds || []) { const a = m.a*Math.PI/180, e = -Math.cos(a), f = -Math.sin(a), X = q.x+m.x*q.c+m.z*q.s, Z = q.z-m.x*q.s+m.z*q.c, M = { ...m, x: X, z: Z, ux: e, uz: f, cx: X+f*m.d/2, cz: Z-e*m.d/2, r: Math.hypot(m.w, m.d/2) }; this.ml.push(M); this.mc ||= new Map(); for (let j = Math.max((M.cz-M.r-z0)/25|0, 0); j < 128 && z0+j*25 < M.cz+M.r; j++) for (let i = Math.max((M.cx-M.r-x0)/25|0, 0); i < 128 && x0+i*25 < M.cx+M.r; i++) { const k = j*128+i; (this.mc.get(k) || this.mc.set(k, []).get(k)).push(M); } }
    this.fh = this.dem.h; const sh = this.pl.filter(q => q.terrain); if (sh.length) { this.tc = new Uint8Array(16384); this.sh = sh; this.fh = this.dem.h.slice(); sh.forEach((q, n) => { for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) if (Math.hypot(x0+i*25+12.5-q.x, z0+j*25+12.5-q.z) < q.r+18) this.tc[j*128+i] = n+1; for (let j = 0; j < 131; j++) for (let i = 0; i < 131; i++) { const x = x0-25+i*25, z = z0-25+j*25; if (Math.hypot(x-q.x, z-q.z) < q.r) this.fh[j*131+i] = q.terrain(...local(q, x, z), this.fh[j*131+i], x, z); } }); }
  }
  plant(x, z) { const c = this.cls(x, z); if (c !== 2 && c !== 9) return c; const i = Math.min(Math.max((x-this.x0)/25|0, 0), 127), j = Math.min(Math.max((z-this.z0)/25|0, 0), 127); return this.yd[j*128+i] ? 5 : c; }   // which kind of trees grows here
  cls(x, z) { let i = (x-this.x0)/10|0, j = (z-this.z0)/10|0; i = i < 0 ? 0 : i > 319 ? 319 : i; j = j < 0 ? 0 : j > 319 ? 319 : j; return this.c[j*320+i]; }
  cv(x, z) { let i = (x-this.x0)/20|0, j = (z-this.z0)/20|0; i = i < 0 ? 0 : i > 159 ? 159 : i; j = j < 0 ? 0 : j > 159 ? 159 : j; return this.cov[j*160+i]/240; }
  wm(x, z) { const u = (x-this.x0)/10-.5, v = (z-this.z0)/10-.5, i = Math.floor(u), j = Math.floor(v), f = u-i, g = v-j, c = (a, b) => this.c[(b < 0 ? 0 : b > 319 ? 319 : b)*320 + (a < 0 ? 0 : a > 319 ? 319 : a)] === 6 ? 1 : 0; return (c(i, j)*(1-f)+c(i+1, j)*f)*(1-g) + (c(i, j+1)*(1-f)+c(i+1, j+1)*f)*g; }
}
export class World {
  constructor(base) { this.base = base; this.m = new Map(); this.w = new Map(); this.lb = null; this.dip = 0; this.rd = 1e9; this.rr = null; }
  async init() {
    const [w, o] = await Promise.all([get(this.base + 'world.json').then(r => r.json()), gunz(this.base + 'over.bin')]); this.meta = w; this.has = new Map(w.blocks.map(b => [b[0]+'_'+b[1], b])); this.pk = new Map(); const f = this.frame = w.frame, nx = (f[2]-f[0])*32+1, nz = (f[3]-f[1])*32+1;
    this.over = new Grid(undelta(o, nx, nz, HQ, HO, false), nx, nz, f[0]*BLOCK, f[1]*BLOCK, 100); return this;
  }
  load(bx, bz) {
    const k = bx + '_' + bz; if (this.w.has(k)) return this.w.get(k);
    const e = this.has.get(k), p = e ? this.piece(e).then(u => { const b = new Block(bx, bz, u, this.meta.cliffs); this.m.set(k, b); return b; }) : Promise.resolve(null); p.catch(() => this.w.delete(k)); this.w.set(k, p); return p;
  }
  async piece([i, j, o, n]) {                    // blocks travel 4 x 4 in one file; the last few files stay in memory
    const k = (i >> 2) + '_' + (j >> 2), P = this.pk; let f = P.get(k); if (!f) { f = get(this.base + 'p/' + k + '.bin').then(r => { if (!r.ok) throw new Error(k + ' ' + r.status); return r.arrayBuffer(); }); f.catch(() => P.delete(k)); } P.delete(k); P.set(k, f); if (P.size > 9) P.delete(P.keys().next().value);
    return unzip(new Blob([new Uint8Array(await f, o, n)]).stream());
  }
  // forgets blocks far from the rider, except around the place we are about to jump to (hold)
  drop(cx, cz, r) { const h = this.hold; for (const [k, b] of this.m) if (Math.max(Math.abs(b.bx-cx), Math.abs(b.bz-cz)) > r && !(h && Math.max(Math.abs(b.bx-h[0]), Math.abs(b.bz-h[1])) < 3)) { this.m.delete(k); this.w.delete(k); if (this.lb === b) this.lb = null; } }
  blk(x, z) { const b = this.lb; if (b && x >= b.x0 && x < b.x0+BLOCK && z >= b.z0 && z < b.z0+BLOCK) return b; const n = this.m.get(Math.floor(x/BLOCK) + '_' + Math.floor(z/BLOCK)) || null; if (n) this.lb = n; return n; }
  around(x0, z0, x1, z1) { const a = []; for (let i = Math.floor(x0/BLOCK); i <= Math.floor(x1/BLOCK); i++) for (let j = Math.floor(z0/BLOCK); j <= Math.floor(z1/BLOCK); j++) a.push(this.load(i, j)); return Promise.all(a); }
  // THE ground height. Roads, houses, trees, the bicycle and the terrain picture all use this.
  // Also leaves: dip (how far the plain terrain mesh ducks under a road here), rd (metres to the nearest road edge), rr (that road)
  ground(x, z) { const h = this.plain(x, z), b = this.lb; return b && b.mc && x >= b.x0 && x < b.x0+BLOCK && z >= b.z0 && z < b.z0+BLOCK ? h+this.mound(b, x, z) : h; }
  mound(b, x, z) {                                // earth heaped over shelters. coarse: size of the ground squares being built (they keep clear of the wall), 0 = exact, -1 = without the cut at the wall
    const L = b.mc.get(((z-b.z0)/25|0)*128 + ((x-b.x0)/25|0)); let h = 0; if (L) for (const m of L) { const dx = x-m.x, dz = z-m.z, u = dx*m.ux+dz*m.uz, v = dx*m.uz-dz*m.ux; if (u > -m.w && u < m.w && v > 0 && v < m.d) h += m.f(u, v, this.coarse || 0); } return h;
  }
  plain(x, z) {
    this.dip = 0; this.rd = 1e9; this.rr = null; const b = this.blk(x, z); if (!b) return this.over.at(x, z);
    let h; if (b.cc) { sharpen(b, x, z, SP); h = b.dem.at(SP[0], SP[1]); } else h = b.dem.at(x, z); this.sl = 0; if (b.rough) { h = carve(b, x, z, h); this.sl = R.sl; this.ga = R.a; this.gt = R.t; } else this.ga = 0; if (b.tc) { const k = b.tc[((z-b.z0)/25|0)*128 + ((x-b.x0)/25|0)]; if (k) { const q = b.sh[k-1]; if ((x-q.x)**2+(z-q.z)**2 < q.r*q.r) h = q.terrain(...local(q, x, z), h, x, z); } } if (b.hasW) { const m = b.wm(x, z); if (m > .2) h -= 1.9*ss(.2, .75, m); }
    let e = b.head[((z-b.z0)/25|0)*128 + ((x-b.x0)/25|0)]; if (e < 0) return h; const g = b.sg; let mw = 0, sw = 0, sh = 0, cv = 0, lo = 1e9, lw = 0;
    for (; e >= 0; e = b.nx[e]) {
      const s = b.es[e], a = s*8; let px = x-g[a], pz = z-g[a+1], t = (px*g[a+2] + pz*g[a+3])*g[a+7]; t = t < 0 ? 0 : t > 1 ? 1 : t; px -= g[a+2]*t; pz -= g[a+3]*t; const d = Math.sqrt(px*px + pz*pz), hw = g[a+6];
      if (d > hw+7) continue; const T = b.ty[s];
      if (T === 0) { const w = d <= hw+.8 ? 1 : 1 - ss(hw+.8, hw+7, d), q = d/hw, r = w*w*hw*hw/(.15 + q*q); sw += r; sh += r*(g[a+4] + g[a+5]*t); if (w > mw) mw = w; const p = 1 - ss(hw+2.8, hw+6.4, d); if (p > this.dip) this.dip = p; if (d-hw < this.rd) { this.rd = d-hw; this.rr = b.ref[s]; } }
      else if (T === 1) { const c = b.ref[s].dep*(1 - ss(hw*.6, hw+2.4, d)); if (c > cv) cv = c; }
      else { const w = 1 - ss(hw+1, hw+6, d), y = g[a+4] + g[a+5]*t - 1.5; if (w > lw) lw = w; if (y < lo) lo = y; if (d-hw < this.rd) { this.rd = d-hw; this.rr = b.ref[s]; } }
    }
    h -= cv; if (lw > 0 && h > lo) h += (lo-h)*lw; if (mw > 0) h += (sh/sw - h)*mw; return h;
  }
  clear(x, z, grass) { const b = this.blk(x, z); if (b) for (const p of b.pl) if (cleared(p, x, z) && !(grass && p.lawn && lawned(p, x, z))) return true; return false; }   // kept free of trees, grass and fences for a hand-built place
  walk(x, z) { let h = this.ground(x, z); const r = this.rr, d = this.rd; if (r && d > 0 && d < PW && paved(r, x, z)) h += PH*ss(0, .06, d); if (this.fl) for (const e of this.fl) { const a = x-e.x, c = z-e.z; if (Math.abs(a*e.ux+c*e.uz) < e.hl && Math.abs(-a*e.uz+c*e.ux) < e.hb && e.y > h && e.y < h+3) h = e.y; } return h; }   // ground plus pavement: what a wheel stands on
  deck(x, z) {                                   // bridge surface above this point, or null
    const b = this.blk(x, z); if (!b) return null; const g = b.sg; let y = null;
    for (let e = b.head[((z-b.z0)/25|0)*128 + ((x-b.x0)/25|0)]; e >= 0; e = b.nx[e]) { const s = b.es[e]; if (b.ty[s] !== 2) continue; const a = s*8; let px = x-g[a], pz = z-g[a+1], t = (px*g[a+2] + pz*g[a+3])*g[a+7]; if (t < -.02 || t > 1.02) continue; px -= g[a+2]*t; pz -= g[a+3]*t; if (px*px+pz*pz < (g[a+6]+.3)**2) y = g[a+4] + g[a+5]*t; }
    return y;
  }
  nearRoad(x, z, R = 600, ok = null) {                      // closest rideable road among the loaded blocks: where, and which way it runs
    let m = R, o = null; for (let i = Math.floor((x-R)/BLOCK); i <= Math.floor((x+R)/BLOCK); i++) for (let j = Math.floor((z-R)/BLOCK); j <= Math.floor((z+R)/BLOCK); j++) { const b = this.m.get(i+'_'+j); if (!b) continue; for (const r of b.roads) { if (r.cl === 12 || r.cl === 3 || (ok && !ok(r))) continue; for (let q = 0; q+1 < r.n; q++) { const dx = r.X[q+1]-r.X[q], dz = r.Z[q+1]-r.Z[q], t = Math.min(Math.max(((x-r.X[q])*dx+(z-r.Z[q])*dz)/(dx*dx+dz*dz || 1), 0), 1), a = r.X[q]+dx*t, c = r.Z[q]+dz*t, d = Math.hypot(x-a, z-c)+(r.cl === 1 || r.cl === 2 ? 6 : 0); if (d < m) { m = d; o = { x: a, z: c, yaw: Math.atan2(-dx, -dz), d, r, q }; } } } } return o;
  }
  inside(x, z) { const o = this.meta.outline; let c = false; for (let i = 0, j = o.length-1; i < o.length; j = i++) if ((o[i][1] > z) !== (o[j][1] > z) && x < (o[j][0]-o[i][0])*(z-o[i][1])/(o[j][1]-o[i][1]) + o[i][0]) c = !c; return c; }
  edge(x, z) { const o = this.meta.outline; let m = 1e18; for (let i = 0, j = o.length-1; i < o.length; j = i++) { const dx = o[j][0]-o[i][0], dz = o[j][1]-o[i][1]; let t = ((x-o[i][0])*dx + (z-o[i][1])*dz)/(dx*dx+dz*dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const a = x-o[i][0]-dx*t, b = z-o[i][1]-dz*t; m = Math.min(m, a*a+b*b); } return Math.sqrt(m); }
}
