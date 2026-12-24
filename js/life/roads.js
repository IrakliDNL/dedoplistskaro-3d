// Where moving things can go: road pieces joined end to end, and what stands in the way beside them.
import { PW, paved } from '../world.js';
const K = (x, z) => (Math.round(x*19)+2097152)*4194304+Math.round(z*19)+2097152, OFF = [.06, .045, .03, .035, .05];
export class Net {
  constructor(W) { this.W = W; this.b = new Map(); this.N = new Map(); this.size = -1; this.t = 0; this.id = 0; this.o = { x: 0, z: 0, tx: 0, tz: 0, nx: 0, nz: 0, q: 0 }; }
  sync() {                                       // one newly loaded block per call; blocks the world has dropped are forgotten
    const M = this.W.m; if (M.size === this.size && ++this.t % 90) return false; for (const [k, v] of this.b) if (M.get(k) !== v.b) { this.b.delete(k); for (const n of v.keys) { const a = this.N.get(n); if (!a) continue; let j = 0; for (const e of a) if (e.R.v !== v) a[j++] = e; a.length = j; if (!j) this.N.delete(n); } for (const R of v.roads) R.gone = true; }
    for (const [k, b] of M) if (!this.b.has(k)) { this.add(k, b); return true; } this.size = M.size; return false;
  }
  add(k, b) {
    const v = { b, roads: [], keys: [], tiles: new Map(), edge: [] }; this.b.set(k, v); const x1 = b.x0+3200, z1 = b.z0+3200;
    for (const r of b.roads) {
      if (r.cl === 12 || r.cl === 3 || r.n < 2) continue; const n = r.n, R = { r, v, id: ++this.id, n, X: r.X, Z: r.Z, S: r.S, a: r.S[0], b: r.S[n-1], hw: r.hw, cl: r.cl, s: r.s, br: r.br, one: 0, pk: null, ln: null, nx: new Float32Array(n), nz: new Float32Array(n), vm: null, gone: false, cars: 0 }; v.roads.push(R);
      let px = 0, pz = 0; for (let q = 0; q < n; q++) { let x = 0, z = 0; if (q+1 < n) { const l = Math.hypot(r.X[q+1]-r.X[q], r.Z[q+1]-r.Z[q]) || 1; x = (r.X[q+1]-r.X[q])/l; z = (r.Z[q+1]-r.Z[q])/l; } const u = q ? px+x : x, w = q ? pz+z : z, m = Math.hypot(u, w) || 1; R.nx[q] = -w/m; R.nz[q] = u/m; px = x; pz = z; }      // right-hand side when you follow the points
      for (let q = 0; q < n; q++) { const x = r.X[q], z = r.Z[q], e = q === 0 || q === n-1; if (!e && x > b.x0+45 && x < x1-45 && z > b.z0+45 && z < z1-45) continue; const h = K(x, z); let a = this.N.get(h); if (!a) this.N.set(h, a = []); a.push({ R, q }); v.keys.push(h); if (!R.edge && !(x > b.x0+45 && x < x1-45 && z > b.z0+45 && z < z1-45)) { R.edge = true; v.edge.push(R); } }
      for (let q = 0; q+1 < n; q++) { const x = (r.X[q]+r.X[q+1])/2, z = (r.Z[q]+r.Z[q+1])/2; if (x < b.x0 || x >= x1 || z < b.z0 || z >= z1) continue; const t = Math.floor((x-b.x0)/200)+Math.floor((z-b.z0)/200)*16; let a = v.tiles.get(t); if (!a) v.tiles.set(t, a = []); a.push({ R, q }); }
    }
    // two carriageways side by side: each is one-way in the direction it was drawn
    const D = v.roads.filter(R => R.r.dual || (R.hw === 3.6 && R.cl === 9)); for (const R of D) { const m = R.n >> 1, x = R.X[m], z = R.Z[m]; for (const O of D) if (O !== R) for (let i = 0; i < O.n; i++) { const dx = O.X[i]-x, dz = O.Z[i]-z, l = -(dx*R.nx[m]+dz*R.nz[m]); if (l > 5 && l < 17 && Math.abs(dx*R.nz[m]-dz*R.nx[m]) < 9) R.one = 1; } }
  }
  segs(tx, tz) { const v = this.b.get((tx >> 4)+'_'+(tz >> 4)); return v && v.tiles.get((tx & 15)+(tz & 15)*16) || null; }
  // near the edge of a block the same road is there twice: calls f(road, s, same direction?) for the copies in the neighbour blocks
  twins(R, x, z, tx, tz, f) {
    if (!R.edge) return; const b = R.v.b, i0 = Math.round(b.x0/3200), j0 = Math.round(b.z0/3200); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const v = i || j ? this.b.get((i0+i)+'_'+(j0+j)) : null; if (!v || x < v.b.x0-60 || x > v.b.x0+3260 || z < v.b.z0-60 || z > v.b.z0+3260) continue;
      for (const Q of v.edge) { if (Q.cl !== R.cl) continue; for (let q = 0; q+1 < Q.n; q++) { const l = Q.S[q+1]-Q.S[q] || 1, ux = (Q.X[q+1]-Q.X[q])/l, uz = (Q.Z[q+1]-Q.Z[q])/l, dx = x-Q.X[q], dz = z-Q.Z[q], u = dx*ux+dz*uz; if (u < 0 || u > l || Math.abs(-dx*uz+dz*ux) > .8 || Math.abs(ux*tx+uz*tz) < .95) continue; f(Q, Q.S[q]+u, ux*tx+uz*tz > 0); break; } } }
  }
  // place on a road at distance s along it (q: where to start looking); before the start and after the end it goes straight on
  at(R, s, q, o = this.o) { const S = R.S, n = R.n; if (q > n-2) q = n-2; if (q < 0) q = 0; while (q < n-2 && S[q+1] < s) q++; while (q > 0 && S[q] > s) q--; const l = S[q+1]-S[q] || 1e-6, t = (s-S[q])/l, X = R.X, Z = R.Z, c = t < 0 ? 0 : t > 1 ? 1 : t; o.tx = (X[q+1]-X[q])/l; o.tz = (Z[q+1]-Z[q])/l; o.x = X[q]+(X[q+1]-X[q])*t; o.z = Z[q]+(Z[q+1]-Z[q])*t; o.nx = R.nx[q]+(R.nx[q+1]-R.nx[q])*c; o.nz = R.nz[q]+(R.nz[q+1]-R.nz[q])*c; o.q = q; return o; }
  // what continues at the end of a road: fills out with { R, q, d } (d = +1 or -1 along R); a = turn in radians, right is positive
  exits(R, d, out) {
    const e = d > 0 ? R.n-1 : 0, a = this.N.get(K(R.X[e], R.Z[e])); let n = 0; const f = d > 0 ? e-1 : 1, ix = (R.X[e]-R.X[f]), iz = (R.Z[e]-R.Z[f]), il = Math.hypot(ix, iz) || 1; out.node = a; if (a) for (const { R: Q, q } of a) for (let g = -1; g < 2; g += 2) { const k = q+g; if (k < 0 || k >= Q.n || (Q === R && k === f) || (Q.one && g < 0)) continue; const ux = Q.X[k]-Q.X[q], uz = Q.Z[k]-Q.Z[q], ul = Math.hypot(ux, uz) || 1, c = (ux*ix+uz*iz)/(ul*il), s = (ix*uz-iz*ux)/(ul*il); if (c < -.93) continue; const o = out[n] ||= {}; o.R = Q; o.q = q; o.d = g; o.a = Math.atan2(s, c); n++; } out.n = n; return out;
  }
  limit(R) {                                     // how fast one can take every point of this road (m/s), from its bends
    if (R.vm) return R.vm; const n = R.n, V = R.vm = new Float32Array(n).fill(40); for (let q = 0; q < n; q++) { let i = q, j = q; while (i > 0 && R.S[q]-R.S[i] < 7) i--; while (j < n-1 && R.S[j]-R.S[q] < 7) j++; if (j-i < 2) continue; const ax = R.X[q]-R.X[i], az = R.Z[q]-R.Z[i], bx = R.X[j]-R.X[q], bz = R.Z[j]-R.Z[q], an = Math.abs(Math.atan2(ax*bz-az*bx, ax*bx+az*bz)), k = an/Math.max((R.S[j]-R.S[i])*.5, 1); V[q] = Math.max(2.8, Math.min(40, Math.sqrt(2.1/Math.max(k, 1e-3)))); } return V;
  }
  // height of the road picture under a wheel or a shoe (it lies a few centimetres above the bare ground)
  top(x, z) { const W = this.W, d = W.deck(x, z), h = W.walk(x, z), r = W.rr; this.on = false; if (d !== null && d > h-1.2) { this.on = true; return d+.02; } if (r && W.rd < .9) { this.on = W.rd < 0; if (W.rd <= 0) return h+(r.cl === 12 ? .05 : OFF[r.s] || .03); if (h-W.dip*0 > 0 && paved(r, x, z) && W.rd < PW) return h; return h+(OFF[r.s] || .03)*(W.rd < .45 ? .8 : .35); } return h; }
}
export const over = (a, x, z, ux, uz, hl, hb) => {                      // do two standing boxes touch, seen from above?
  const dx = a.x-x, dz = a.z-z, r = a.hl+a.hb+hl+hb; if (dx*dx+dz*dz > r*r) return false; const c = Math.abs(ux*a.ux+uz*a.uz), s = Math.abs(ux*a.uz-uz*a.ux);
  return Math.abs(dx*ux+dz*uz) < hl+a.hl*c+a.hb*s && Math.abs(-dx*uz+dz*ux) < hb+a.hl*s+a.hb*c && Math.abs(dx*a.ux+dz*a.uz) < a.hl+hl*c+hb*s && Math.abs(-dx*a.uz+dz*a.ux) < a.hb+hl*s+hb*c;
};
const REAL = { 2: [1.7, 1.1], 3: [.7, .7], 6: [1.3, 1.1], 7: [2.2, .3], 8: [3, 3], 9: [3.5, 3.5], 10: [.5, .5], 11: [7, 6] };      // half sizes of small real things that have no box of their own
export class Space {                             // everything solid in and around one 200 m square
  constructor(W, tiles, marks) { this.W = W; this.tiles = tiles; this.marks = marks; }
  collect(t) {                                   // t.B every solid box, t.near only houses, t.gates gates, t.props benches and the like
    const { tx, tz } = t, x0 = tx*200-9, z0 = tz*200-9, x1 = x0+218, z1 = z0+218, B = t.B = [], near = t.near = [], gates = t.gates = [], put = a => { const r = a.hl+a.hb; if (a.x+r > x0 && a.x-r < x1 && a.z+r > z0 && a.z-r < z1) { B.push(a); return true; } return false; };
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const u = tx+i, v = tz+j, b = this.W.m.get((u >> 4)+'_'+(v >> 4)); if (!b) continue; const k = (u & 15)+(v & 15)*16; for (const e of b.bt.get(k) || []) for (const q of e.P) if (put(q)) near.push(q); for (const q of b.ft.get(k) || []) put(q); for (const q of b.gt.get(k) || []) if (put(q)) gates.push(q); for (const q of b.po.get(k) || []) put(q); const t = this.tiles.t.get(u+'_'+v), a = t && t.trees; if (a) for (let k = 0; k < a.length; k += 8) if (a[k] > x0 && a[k] < x1 && a[k+2] > z0 && a[k+2] < z1) { const h = a[k+5] === 4 ? .55 : .16+a[k+3]*.012; B.push({ x: a[k], z: a[k+2], ux: 1, uz: 0, hl: h, hb: h }); } }
    const own = this.W.m.get((tx >> 4)+'_'+(tz >> 4)); t.props = []; t.b = own && own.bt.get((tx & 15)+(tz & 15)*16) || []; if (own) for (const p of own.pr) { if (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) continue; if (p.k < 3 && Math.floor(p.x/200) === tx && Math.floor(p.z/200) === tz) t.props.push(p); if (REAL[p.k]) B.push({ x: p.x, z: p.z, ux: 1, uz: 0, hl: REAL[p.k][0], hb: REAL[p.k][1] }); } for (const q of this.marks.solids || []) put(q); return B;
  }
  hit(B, x, z, ux, uz, hl, hb) { for (let i = 0; i < B.length; i++) if (over(B[i], x, z, ux, uz, hl, hb)) return B[i]; return null; }
  land(x, z) { const b = this.W.blk(x, z); return b ? b.cls(x, z) : -1; }
  // height of the drawn grass or field: the terrain picture is made of 5 m triangles, so ask those instead of the exact ground
  stand(x, z) {
    const W = this.W, h = W.walk(x, z); if (W.rd < 6.3) return h+(W.rd < 0 ? OFF[W.rr.s] || .03 : W.rd < .5 && !paved(W.rr, x, z) ? .015 : 0); const t = this.tiles.t.get(Math.floor(x/200)+'_'+Math.floor(z/200)); if (!t || !t.ms[0]) return h; const P = t.ms[0].geometry.attributes.position.array, st = P[3]-P[0], n = Math.round(200/st), w = n+1; if (!(n > 5 && n < 200) || P.length < w*w*3) return h; const u = (x-t.x0)/st, v = (z-t.z0)/st, i = Math.min(Math.max(Math.floor(u), 0), n-1), j = Math.min(Math.max(Math.floor(v), 0), n-1), f = u-i, g = v-j, a = (j*w+i)*3+1, A = P[a], B = P[a+3], C = P[a+w*3], D = P[a+w*3+3];
    return (i+j)&1 ? f+g < 1 ? A+(B-A)*f+(C-A)*g : D+(C-D)*(1-f)+(B-D)*(1-g) : f > g ? A+(B-A)*f+(D-B)*g : A+(C-A)*g+(D-C)*f;
  }
}
