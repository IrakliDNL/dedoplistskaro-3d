// Turns map data into geometry for one 200 m tile (near) or one 3.2 km block (far). Runs in a worker, or in slices on the page.
import { TILE, BLOCK, ss, rnd } from './geo.js';
import { Geo, addBuilding, farBuilding, LAY } from './arch.js';
import { paved, PW, PH } from './world.js';
import { addStreet } from './street.js';
//            dry grass, green grass, soil, forest floor | clay, rock, gravel, crop rows
const WT = [[.85, .15, 0, 0, 0, 0, 0, 0], [.22, 0, .78, 0, 0, 0, 0, 1], [0, .2, 0, .8, 0, 0, 0, 0], [.72, .13, 0, 0, .15, 0, 0, 0], [.12, 0, 0, 0, .66, .22, 0, 0], [.22, .50, .14, 0, 0, 0, .14, 0], [0, 0, .5, 0, .3, 0, .2, 0], [0, 1, 0, 0, 0, 0, 0, 0], [.1, .4, .5, 0, 0, 0, 0, 1], [0, .45, 0, .55, 0, 0, 0, 0], [0, 0, 0, 0, .1, .35, .55, 0], [.3, .7, 0, 0, 0, 0, 0, 0], [.1, .9, 0, 0, 0, 0, 0, 0]];
const TAP = [[0, 0], [7, 4], [-4, 7], [-7, -4], [4, -7]], OFF = [.06, .045, .03, .035, .05, .055], ORD = [4, 2, 0, 1, 3, 5], w8 = new Float32Array(8);
export const RAIL = 12;
function weights(W, x, z, slope, near, out) {
  w8.fill(0); for (const [a, b] of TAP) { const k = W.blk(x+a, z+b), w = WT[k ? k.cls(x+a, z+b) : 0]; for (let i = 0; i < 8; i++) w8[i] += w[i]*51; }
  const r = ss(.55, 1.0, slope); if (r > 0) { for (let i = 0; i < 7; i++) w8[i] *= 1-r; w8[5] += 150*r; w8[4] += 105*r; w8[7] *= 1-r; } if (near > 0) { for (let i = 0; i < 6; i++) w8[i] *= 1-near*.6; w8[6] += 153*near; w8[7] *= 1-near; } for (let i = 0; i < 8; i++) out.push(w8[i]);
}
export function runs(b, x0, z0, S, step) {       // pieces of every road inside a square, cut exactly on its edges
  const out = [];
  for (const r of b.roads) {
    let cur = null; const n = r.n, X = r.X, Z = r.Z; let nx0, nz0;
    if (!r.N) { r.N = new Float32Array(n*2); for (let i = 0; i < n; i++) { const a = Math.max(i-1, 0), c = Math.min(i+1, n-1); let dx = X[c]-X[a], dz = Z[c]-Z[a]; if (i > 0 && i < n-1) { const l1 = Math.hypot(X[i]-X[a], Z[i]-Z[a]) || 1, l2 = Math.hypot(X[c]-X[i], Z[c]-Z[i]) || 1; dx = (X[i]-X[a])/l1 + (X[c]-X[i])/l2; dz = (Z[i]-Z[a])/l1 + (Z[c]-Z[i])/l2; } const l = Math.hypot(dx, dz) || 1; r.N[i*2] = -dz/l; r.N[i*2+1] = dx/l; } let a = 1e9, c = -1e9, d = 1e9, e = -1e9; for (let i = 0; i < n; i++) { a = Math.min(a, X[i]); c = Math.max(c, X[i]); d = Math.min(d, Z[i]); e = Math.max(e, Z[i]); } r.bb = [a, d, c, e]; }
    if (r.bb[0] > x0+S || r.bb[2] < x0 || r.bb[1] > z0+S || r.bb[3] < z0) continue;
    for (let i = 0; i+1 < n; i++) {
      const dx = X[i+1]-X[i], dz = Z[i+1]-Z[i]; let t0 = 0, t1 = 1, ok = true;
      for (const [p, q] of [[-dx, X[i]-x0], [dx, x0+S-X[i]], [-dz, Z[i]-z0], [dz, z0+S-Z[i]]]) { if (p === 0) { if (q < 0) ok = false; } else { const t = q/p; if (p < 0) { if (t > t0) t0 = t; } else if (t < t1) t1 = t; } } if (!ok || t0 >= t1) { cur = null; continue; }
      const m = Math.max(1, Math.ceil(Math.hypot(dx, dz)*(t1-t0)/step)), pt = t => { let a = r.N[i*2]+(r.N[i*2+2]-r.N[i*2])*t, c = r.N[i*2+1]+(r.N[i*2+3]-r.N[i*2+1])*t; const l = Math.hypot(a, c) || 1; return { x: X[i]+dx*t, z: Z[i]+dz*t, y: r.H[i]+(r.H[i+1]-r.H[i])*t, s: r.S[i]+(r.S[i+1]-r.S[i])*t, nx: a/l, nz: c/l }; };
      if (!cur || t0 > 0) { cur = { r, p: [pt(t0)] }; out.push(cur); } for (let q = 1; q <= m; q++) cur.p.push(pt(t0+(t1-t0)*q/m)); if (t1 < 1) cur = null;
    }
  }
  return out;
}
const pushN = (N, x, y, z) => { const l = 127/Math.hypot(x, y, z); N.push(x*l, y*l, z*l, 0); };
export function* buildTile(W, tx, tz, lod) {
  const x0 = tx*TILE, z0 = tz*TILE, b = W.blk(x0+1, z0+1); let st0 = 0; if (b && b.rough) { const i0 = tx*8-b.bx*128+1, j0 = tz*8-b.bz*128+1; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const k = (j0+j)*131+i0+i; if (b.op[k] > .12) st0 = Math.max(st0, 1.6*Math.hypot(b.gx[k], b.gz[k])); } } if (b && b.cc) for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (b.cc[(tz*8-b.bz*128+j)*128+tx*8-b.bx*128+i]) st0 = 1; if (b && b.sh) for (const q of b.sh) if (Math.hypot(q.x-x0-100, q.z-z0-100) < q.r+140) st0 = 1; if (b) for (const m of b.ml) if (Math.hypot(Math.max(x0-m.cx, 0, m.cx-x0-TILE), Math.max(z0-m.cz, 0, m.cz-z0-TILE)) < m.r) st0 = 1;
  const n = st0 > .36 ? (lod ? 40 : 80) : lod ? 20 : 40, s = TILE/n, m = n+3, H = new Float32Array(m*m), dip = new Float32Array(m*m); let lo = 1e9, hi = -1e9;
  // 1. plain ground
  W.coarse = s;
  for (let j = 0, k = 0; j < m; j++) { for (let i = 0; i < m; i++, k++) { H[k] = W.ground(x0+(i-1)*s, z0+(j-1)*s); dip[k] = W.dip; if (H[k] < lo) lo = H[k]; if (H[k] > hi) hi = H[k]; } if (j % 14 === 13) yield; }
  // where a road is cut into a slope, the coarse ground squares duck under the finely modelled verge
  const Y = H.map((h, k) => h-dip[k]*.42), low = new Float32Array(m*m), duck = (a, c, x, z) => { if (dip[a] <= 0 && dip[c] <= 0) return; const g = W.ground(x, z), e = (Y[a]+Y[c])/2-g+W.dip*.3; if (e <= 0) return; const v = Math.min(dip[a] > 0 && dip[c] > 0 ? e : 2*e, 9); if (dip[a] > 0 && v > low[a]) low[a] = v; if (dip[c] > 0 && v > low[c]) low[c] = v; };
  for (let j = 0; j < m; j++) { for (let i = 0; i < m; i++) { const k = j*m+i, x = x0+(i-1)*s, z = z0+(j-1)*s; if (i+1 < m) duck(k, k+1, x+s/2, z); if (j+1 < m) duck(k, k+m, x, z+s/2); if (i+1 < m && j+1 < m) (i+j)&1 ? duck(k+m, k+1, x+s/2, z+s/2) : duck(k, k+m+1, x+s/2, z+s/2); } if (j % 14 === 13) yield; }
  W.coarse = 0; const P = [], N = [], WW = [], I = []; const w = n+1;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const k = (j+1)*m+i+1, gx = (H[k+1]-H[k-1])/(2*s), gz = (H[k+m]-H[k-m])/(2*s); P.push(i*s, Y[k]-low[k], j*s); pushN(N, -gx, 1, -gz); weights(W, x0+i*s, z0+j*s, Math.hypot(gx, gz), 0, WW); }
  yield; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j*w+i; if ((i+j)&1) I.push(a, a+w, a+1, a+1, a+w, a+w+1); else I.push(a, a+w, a+w+1, a, a+w+1, a+1); }
  const sk = 2.5+lod*4, edge = (f, flip) => { const o = P.length/3; for (let i = 0; i <= n; i++) { const k = f(i); P.push(P[k*3], P[k*3+1]-sk, P[k*3+2]); for (let q = 0; q < 4; q++) N.push(N[k*4+q]); for (let q = 0; q < 8; q++) WW.push(WW[k*8+q]); if (i < n) { const c = f(i+1); flip ? I.push(k, o+i, c, c, o+i, o+i+1) : I.push(k, c, o+i, c, o+i+1, o+i); } } };
  edge(i => i, true); edge(i => n*w+i, false); edge(i => i*w, false); edge(i => i*w+n, true);
  // where an earth mound meets the wall of a shelter: a fine strip of ground right up to the wall
  if (b) for (const m of b.ml) if (Math.floor(m.x/TILE) === tx && Math.floor(m.z/TILE) === tz) { const o = P.length/3, F = m.fine*(lod ? 2.6 : 1), nu = F ? Math.round(2*m.w/F) : lod ? 12 : 24, V = F ? Array.from({ length: Math.round(m.d/F)+1 }, (_, q, n = Math.round(m.d/F)) => q/n) : [0, .1, .3, .6, .95, 1.1], nv = V.length, e = F ? .45 : 1; for (let j = 0; j < nv; j++) for (let i = 0; i <= nu; i++) { const u = (i/nu*2-1)*m.w*.999, v = F ? .01+V[j]*(m.d-.02) : 1.02+V[j]*2.95*s, x = m.x+u*m.ux+v*m.uz, z = m.z+u*m.uz-v*m.ux, y = W.ground(x, z); W.coarse = -1; const ax = W.ground(x+e, z)-W.ground(x-e, z), az = W.ground(x, z+e)-W.ground(x, z-e); W.coarse = 0; P.push(x-x0, y+(j === nv-1 || F && j === 0 || i === 0 || i === nu ? -.25 : .04), z-z0); pushN(N, -ax/(2*e), 1, -az/(2*e)); weights(W, x, z, Math.hypot(ax, az)/(2*e), 0, WW); if (m.wet) WW[WW.length-1] = 255*m.wet(u, v, W); if (i && j) { const a = o+j*(nu+1)+i, c = a-nu-1; I.push(c-1, c, a-1, c, a, a-1); } } }
  // 2. roads and their verges
  const G = new Geo(), rp = [], rn = [], rr = [], rm = [], pieces = [], R = b ? runs(b, x0, z0, TILE, lod ? 11 : 5) : [];
  for (const { r, p } of R) {
    const hw = r.hw, T = r.cl === RAIL ? 4 : r.s === 4 ? 5 : r.s, E = T === 0 ? .9 : T === 4 ? 1.9 : T === 5 ? .4 : .8, lat = lod ? [-hw-E, -hw*.6, hw*.6, hw+E] : [-hw-E, -hw, 0, hw, hw+E], c = lat.length, o = rp.length/3, ix = [], off = OFF[T], line = T === 0 && r.cl >= 8 && r.cl < 12 ? 255 : 0, seed = rnd(r.nm, r.L*10|0)*255;
    p.forEach((q, j) => { const gk = b && hw < 1.7 && !r.br ? (Math.min(Math.max(Math.round((q.z-b.z0)/25)+1, 0), 130))*131+Math.min(Math.max(Math.round((q.x-b.x0)/25)+1, 0), 130) : -1, mk = line*Math.min(r.ja ? ss(5, 9, q.s) : 1, r.jb ? ss(5, 9, r.L-q.s) : 1), al = T === 5 ? 255 : 255*(gk < 0 ? 1 : 1-ss(.36, .58, Math.hypot(b.gx[gk], b.gz[gk])))*Math.min(r.ja ? 1 : ss(-.5, 4, q.s), r.jb ? 1 : ss(-.5, 4, r.L-q.s)); for (let i = 0; i < c; i++) { const x = q.x+q.nx*lat[i], z = q.z+q.nz*lat[i], y = r.br ? q.y : W.ground(x, z); rp.push(x-x0, y+off, z-z0); rr.push(lat[i], q.s, hw, T); rm.push(mk, r.cl >= 9 && r.cl < 12 ? 255 : 0, seed, al); rn.push(0, 127, 0, 0); if (j && i) { const a = o+j*c+i; ix.push(a-c-1, a-c, a-1, a-c, a, a-1); } } });
    for (let j = 1; j < p.length; j++) { const dy = (rp[(o+j*c)*3+1]-rp[(o+(j-1)*c)*3+1])/Math.max(Math.hypot(p[j].x-p[j-1].x, p[j].z-p[j-1].z), .1), tx = p[j].nz, tz = -p[j].nx, l = 127/Math.hypot(1, dy); for (let i = 0; i < c; i++) { const a = (o+j*c+i)*4; rn[a] = -tx*dy*l; rn[a+1] = l; rn[a+2] = -tz*dy*l; if (j === 1) { rn[a-c*4] = rn[a]; rn[a-c*4+1] = rn[a+1]; rn[a-c*4+2] = rn[a+2]; } } }
    pieces.push([ORD[T]*100+r.cl, ix]);
    // rounded ends so that crossing roads join without a notch
    if (T < 2 && hw > 1.7) for (const [q, end, dir] of [[p[0], r.ja && Math.abs(p[0].s) < .05, -1], [p[p.length-1], r.jb && Math.abs(r.L-p[p.length-1].s) < .1, 1]]) if (end) { const o = rp.length/3, ix = [], a0 = Math.atan2(q.nz, q.nx), rad = hw+E, k = 10; rp.push(q.x-x0, W.ground(q.x, q.z)+off, q.z-z0); rr.push(0, q.s, hw, T); rm.push(0, 0, seed, 255); rn.push(0, 127, 0, 0); for (let i = 0; i <= k; i++) { const a = a0+Math.PI*i/k*(dir > 0 ? -1 : 1), x = q.x+Math.cos(a)*rad, z = q.z+Math.sin(a)*rad; rp.push(x-x0, W.ground(x, z)+off, z-z0); rr.push(rad, q.s, hw, T); rm.push(0, 0, seed, 255); rn.push(0, 127, 0, 0); if (i) dir > 0 ? ix.push(o, o+i, o+i+1) : ix.push(o, o+i+1, o+i); } pieces.push([ORD[T]*100+r.cl-.5, ix]); }
    if (T === 5) for (const [q, end, dir] of [[p[0], r.ja && Math.abs(p[0].s) < .05, -1], [p[p.length-1], r.jb && Math.abs(r.L-p[p.length-1].s) < .1, 1]]) if (end) { const o = rp.length/3, ix = [], a0 = Math.atan2(q.nz, q.nx), k = 12; for (let i = -1; i <= k; i++) { const t = Math.PI*i/k*(dir > 0 ? -1 : 1), R = i < 0 ? 0 : hw, x = q.x+Math.cos(a0+t)*R, z = q.z+Math.sin(a0+t)*R; rp.push(x-x0, W.ground(x, z)+off, z-z0); rr.push(R*Math.cos(t), q.s+dir*Math.abs(Math.sin(t))*R, hw, T); rm.push(0, 0, seed, 255); rn.push(0, 127, 0, 0); if (i > 0) dir > 0 ? ix.push(o, o+i, o+i+1) : ix.push(o, o+i+1, o+i); } pieces.push([ORD[T]*100+r.cl-.5, ix]); }
    if (r.br) { bridge(G, W, r, p, x0, z0); continue; }
    if (T === 0 && r.cl >= 5 && r.hw >= 2.4) pavement(G, W, r, p, x0, z0, lod);
    if (r.cl === 1 && lod) continue;
    const V = [hw-.35, hw+.9, hw+2.4, hw+4.4, hw+6.9], nv = lod ? [0, 2, 4] : [0, 1, 2, 3, 4]; for (const sd of [-1, 1]) { const o = P.length/3, c = nv.length; p.forEach((q, j) => nv.forEach((vi, i) => { const l = V[vi]*sd, x = q.x+q.nx*l, z = q.z+q.nz*l, y = W.ground(x, z), e = 1.6, ax = W.ground(x+e, z)-W.ground(x-e, z), az = W.ground(x, z+e)-W.ground(x, z-e); P.push(x-x0, y-(vi === 4 ? .16 : vi === 3 ? .01 : 0), z-z0); pushN(N, -ax/(2*e), 1, -az/(2*e)); weights(W, x, z, Math.hypot(ax, az)/(2*e), vi < 2 ? (T < 2 ? .55 : .2) : 0, WW); if (j && i) { const a = o+j*c+i; sd > 0 ? I.push(a-c-1, a-c, a-1, a-c, a, a-1) : I.push(a-c-1, a-1, a-c, a-c, a-1, a); } })); }
    if (P.length > 9000) yield;
  }
  pieces.sort((a, c) => a[0]-c[0]); yield;
  // 3. buildings
  const B = b && b.bt.get((tx-b.bx*16) + (tz-b.bz*16)*16) || []; let q = 0; for (const e of B) { addBuilding(G, e, W, x0, z0, lod); if (++q % 6 === 0) yield; }
  const st = addStreet(G, W, b, tx, tz, x0, z0, lod); yield;
  // 4. trees
  const tr = trees(W, b, tx, tz, x0, z0); yield;
  // 5. water
  const wv = [], wi = []; if (b) { const ti = (tx-b.bx*16) + (tz-b.bz*16)*16, mp = new Map(); for (let t = 0; t < b.wt.length; t++) if (b.wt[t] === ti) for (let e = 0; e < 3; e++) { const v = b.wi[t*3+e]; if (!mp.has(v)) { mp.set(v, wv.length/3); wv.push(b.wv[v*3]+b.x0-x0, b.wv[v*3+1], b.wv[v*3+2]+b.z0-z0); } wi.push(mp.get(v)); } streams(W, b, x0, z0, TILE, wv, wi); }
  const big = P.length/3 > 65535;
  return { x0, z0, lo, hi, ground: { P: new Float32Array(P), N: new Int8Array(N), W: new Uint8Array(WW), I: big ? new Uint32Array(I) : new Uint16Array(I) }, road: rp.length ? { P: new Float32Array(rp), N: new Int8Array(rn), R: new Float32Array(rr), M: new Uint8Array(rm), I: new Uint32Array(pieces.flatMap(e => e[1])) } : null, arch: G.n ? G.pack() : null, ...st, trees: tr, water: wi.length ? { P: new Float32Array(wv), I: new Uint32Array(wi) } : null };
}
function streams(W, b, x0, z0, S, wv, wi) {
  for (const r of b.wl) { if (r.dry || r.kind === 4) continue; for (let i = 0; i+1 < r.n; i++) { const mx = (r.X[i]+r.X[i+1])/2, mz = (r.Z[i]+r.Z[i+1])/2; if (mx < x0 || mx >= x0+S || mz < z0 || mz >= z0+S || W.blk(mx, mz)?.cls(mx, mz) === 6) continue; const o = wv.length/3, dx = r.X[i+1]-r.X[i], dz = r.Z[i+1]-r.Z[i], l = Math.hypot(dx, dz) || 1, h = r.w*.62; for (const [e, sd] of [[0, -1], [0, 1], [1, -1], [1, 1]]) { const x = r.X[i]+dx*e, z = r.Z[i]+dz*e, y = Math.min(r.H[i+e], W.ground(x, z)+r.dep)-r.dep*.55; wv.push(x-dz/l*h*sd-x0, y, z+dx/l*h*sd-z0); } wi.push(o, o+1, o+2, o+1, o+3, o+2); } }
}
function pavement(G, W, r, p, x0, z0, lod) {     // slabs with a kerb stone, left out where another road comes in
  const hw = r.hw, sl = [196, 190, 180, 255], kb = [214, 211, 204, 255], up = [0, 1, 0], m = lod ? 1 : 2;
  for (const s of [1, -1]) { let a = null; for (let j = 0; j < p.length; j++) for (let e = j ? 1 : m; e <= m; e++) {
    const q = p[j], b = p[j-1] || q, k = e/m, c = { x: b.x+(q.x-b.x)*k, z: b.z+(q.z-b.z)*k, nx: b.nx+(q.nx-b.nx)*k, nz: b.nz+(q.nz-b.nz)*k, s: b.s+(q.s-b.s)*k }, at = l => [c.x+c.nx*l*s, c.z+c.nz*l*s]; const [mx, mz] = at(hw+PW*.55); let ok = paved(r, c.x, c.z);
    if (ok) { W.ground(mx, mz); ok = W.rd > PW*(W.rr === r ? .3 : .5); } if (!ok) { a = null; continue; }
    const pt = (l, h) => { const [x, z] = at(l); return [x-x0, W.ground(x, z)+h, z-z0]; }, n = { r0: pt(hw, -.03), r1: pt(hw, PH), k1: pt(hw+.15, PH), o1: pt(hw+PW, PH), o0: pt(hw+PW, -.12), s: c.s, n: [-c.nx*s, 0, -c.nz*s] };
    if (a) { const A = a.s*.5, C = n.s*.5, uv = w => [[A, 0], [C, 0], [C, w], [A, w]]; G.face([a.k1, n.k1, n.o1, a.o1], up, uv(.8), LAY.cinder, sl); if (!lod) { G.face([a.r1, n.r1, n.k1, a.k1], up, uv(.1), LAY.conc, kb); G.face([a.r0, n.r0, n.r1, a.r1], n.n, uv(.1), LAY.conc, kb); G.face([a.o1, n.o1, n.o0, a.o0], n.n.map(v => -v), uv(.1), LAY.conc, kb); } } a = n; } }
}
function bridge(G, W, r, p, x0, z0) {            // slab, kerb and railing
  const e = r.hw+.5, foot = r.hw < 1, M = foot ? LAY.wood : LAY.conc, g = foot ? [172, 148, 116, 255] : [205, 203, 196, 255], st = [150, 165, 172, 255], v = (q, l, y) => [q.x+q.nx*l-x0, q.y+y, q.z+q.nz*l-z0]; let acc = 0;
  for (let j = 1; j < p.length; j++) { const a = p[j-1], c = p[j], L = Math.hypot(c.x-a.x, c.z-a.z); for (const s of [1, -1]) {
      const n = [a.nx*s, 0, a.nz*s], ni = [-a.nx*s, 0, -a.nz*s], up = [0, 1, 0], u = [[a.s*.33, 0], [c.s*.33, 0], [c.s*.33, .3], [a.s*.33, .3]];
      G.face([v(a, e*s, -.7), v(c, e*s, -.7), v(c, e*s, .3), v(a, e*s, .3)], n, u, M, g); G.face([v(a, (e-.3)*s, .3), v(c, (e-.3)*s, .3), v(c, e*s, .3), v(a, e*s, .3)], up, u, M, g); G.face([v(a, (e-.3)*s, 0), v(c, (e-.3)*s, 0), v(c, (e-.3)*s, .3), v(a, (e-.3)*s, .3)], ni, u, M, g);
      if (r.hw > 1.5) for (const h of [.65, 1.05]) for (const d of [n, ni]) G.face([v(a, (e-.15)*s, h-.03), v(c, (e-.15)*s, h-.03), v(c, (e-.15)*s, h+.03), v(a, (e-.15)*s, h+.03)], d, u, LAY.tin, st);
      if (r.hw > 1.5) for (let t = (2-acc % 2) % 2; t < L; t += 2) { const k = t/L, q = { x: a.x+(c.x-a.x)*k, z: a.z+(c.z-a.z)*k, y: a.y+(c.y-a.y)*k, nx: a.nx, nz: a.nz, s: 0 }, f = { ...q, x: q.x+a.nz*.07, z: q.z-a.nx*.07 }; for (const d of [n, ni]) G.face([v(q, (e-.15)*s, .3), v(f, (e-.15)*s, .3), v(f, (e-.15)*s, 1.08), v(q, (e-.15)*s, 1.08)], d, u, LAY.tin, st); } }
    G.face([v(a, -e, -.7), v(a, e, -.7), v(c, e, -.7), v(c, -e, -.7)], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], M, g); acc += L; }
}
function trees(W, b, tx, tz, x0, z0) {
  if (!b) return new Float32Array(0); const out = [], n = 30, s = TILE/n, bs = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const u = tx-b.bx*16+i, v = tz-b.bz*16+j; if (u >= 0 && v >= 0 && u < 16 && v < 16) for (const e of b.bt.get(u+v*16) || []) bs.push(...e.P); }
  const sg = (W.meta.signs || []).filter(s => s[0] > x0-20 && s[0] < x0+TILE+20 && s[1] > z0-20 && s[1] < z0+TILE+20), hid = (x, z) => { for (const [a, c, t] of sg) { const dx = x-a, dz = z-c, f = dx*Math.sin(t)+dz*Math.cos(t), l = dx*Math.cos(t)-dz*Math.sin(t); if (f > -1.5 && f < 34 && Math.abs(l) < 2.6+f*.10) return true; } return false; };      // signs stay readable
  const gt = b.gt.get((tx-b.bx*16) + (tz-b.bz*16)*16) || []; for (const p of b.pr) if ((p.k === 20 || p.k === 21) && !(sg.length && hid(p.x, p.z)) && p.x >= x0 && p.x < x0+TILE && p.z >= z0 && p.z < z0+TILE) { const r = k => rnd(p.x*10|0, p.z*10|0, k); out.push(p.x, W.ground(p.x, p.z)-.08, p.z, 6.2+r(1)*3.6+(p.k === 21 ? 1.8 : 0), r(2)*6.283, p.k === 21 ? 0 : 7, r(3), r(4)); }   // rows of whitewashed street trees
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const r = k => rnd(tx*n+i, tz*n+j, k), x = x0+(i+.1+r(1)*.8)*s, z = z0+(j+.1+r(2)*.8)*s, c = b.plant(x, z), v = b.cv(x, z), q = r(3); let p = 0, k = 0, h = 6, wide = 0;
    if (c === 2) { p = .60+.34*v; k = q < .50 ? 0 : q < .72 ? 1 : q < .86 ? 4 : 3; h = k === 4 ? 1.8+r(4)*1.8 : 4.6+r(4)*3.6+(r(12) < .10 ? 2.4 : 0); wide = 1.3; }      // low closed thicket of hornbeam and oak, as in photos 95, 232, 236
    else if (c === 9) { p = .5+.3*v; k = q < .28 ? 2 : q < .62 ? 0 : q < .85 ? 3 : 4; h = k === 2 ? 14+r(4)*9 : k === 4 ? 1.5+r(4)*2 : 8+r(4)*7; }
    else if (c === 3) { p = .015+v*.75; k = q < .52 ? 4 : q < .9 ? 5 : 0; h = k === 4 ? .9+r(4)*1.5 : k === 5 ? 2.6+r(4)*2.6 : 5+r(4)*3; }
    else if (c === 5) { p = .10+v*.38; k = q < .60 ? 0 : q < .74 ? 3 : q < .80 ? 6 : q < .85 ? 2 : 4; h = k === 0 ? 3.6+r(4)*4.6 : k === 4 ? 1+r(4)*1.2 : k === 2 ? 11+r(4)*6 : k === 6 ? 7+r(4)*7 : 4+r(4)*4; }
    else if (c === 11 || c === 12) { p = .16+v*.3; k = q < .4 ? 6 : q < .85 ? 0 : 4; h = k === 4 ? 1.3 : 6+r(4)*6; }
    else { p = v*(c === 1 ? .16 : .42); k = q < .55 ? 4 : q < .82 ? 5 : 0; h = k === 4 ? .8+r(4)*1.4 : k === 5 ? 2.4+r(4)*2.2 : 4.5+r(4)*4; }
    const p0 = p, gu = b.rough && c !== 2 && c !== 9 ? b.op[((z-b.z0)/25+1|0)*131+((x-b.x0)/25+1|0)] : 0; if (gu > .25) { p = Math.max(p, .15+.45*gu); if (r(5) >= p0) { k = q < .72 ? 4 : 5; h = k === 4 ? 1+r(4)*1.7 : 2.2+r(4)*2.4; } }     // bushes grow in the bottoms of gullies
    if (r(5) >= p || (b.pl.length && W.clear(x, z))) continue; const y = W.ground(x, z); if (r(5) >= p0 && (W.ga < .2 || W.gt > .36)) continue; if (W.sl > (wide ? .92 : .62)+.5*r(9) || (W.ga > .3 && W.gt > .45 && r(10) < .8)) continue; if (W.rd < (k === 4 ? .9 : 1.7) || (W.rd < PW+.5 && paved(W.rr, x, z)) || (b.hasW && b.wm(x, z) > .15)) continue; let hit = false; for (const g of gt) if ((g.x-x)**2+(g.z-z)**2 < 9) hit = true; for (const e of bs) { const dx = x-e.x, dz = z-e.z, g = k === 4 ? .8 : 1.7; if (Math.abs(dx*e.ux+dz*e.uz) < e.hl+g && Math.abs(-dx*e.uz+dz*e.ux) < e.hb+g) { hit = true; break; } } if (hit || (sg.length && hid(x, z))) continue; out.push(x, y-.08, z, h, r(6)*6.283, k, r(7), r(8)+wide);
  }
  return new Float32Array(out);
}
// on hills shaped by a hand-built place the distant terrain is rounder than the real one: trees there stand on what is seen
function broad(W, b, x, z) { for (const q of b.sh) if ((x-q.x)**2+(z-q.z)**2 < (q.r+60)**2) return (W.ground(x-45, z)+W.ground(x+45, z)+W.ground(x, z-45)+W.ground(x, z+45))/4+1; return 1e9; }
// A whole block, simply: seen from a few hundred metres to several kilometres.
export function buildFar(W, bx, bz) {
  const x0 = bx*BLOCK, z0 = bz*BLOCK, b = W.m.get(bx+'_'+bz); if (!b) return null; const o = { P: [], N: [], C: [], T: [], I: [] };
  for (const e of b.b) { const p = e.P[0]; farBuilding(o, e, W, x0, z0, [((Math.floor(p.x/TILE) % 32)+32) % 32, ((Math.floor(p.z/TILE) % 32)+32) % 32]); }
  const rp = [], rc = [], ri = [], rn = [], RC = [[118, 116, 112], [186, 174, 150], [178, 158, 124], [170, 165, 155], [184, 177, 161]];
  for (const { r, p } of runs(b, x0, z0, BLOCK, 40)) { if (r.cl === 1 || r.cl === 3) continue; const c = RC[r.s], hw = r.hw+.25, k = rp.length/3; p.forEach((q, j) => { rp.push(q.x-q.nx*hw-x0, q.y+.3, q.z-q.nz*hw-z0, q.x+q.nx*hw-x0, q.y+.3, q.z+q.nz*hw-z0); rc.push(...c, 255, ...c, 255); rn.push(-q.nx*hw*15.9, 0, -q.nz*hw*15.9, 0, q.nx*hw*15.9, 0, q.nz*hw*15.9, 0); if (j) { const a = k+j*2; ri.push(a-2, a-1, a, a-1, a+1, a); } }); }
  const cl = []; for (let j = 0; j < 160; j++) for (let i = 0; i < 160; i++) { const v = b.cov[j*160+i]/240; if (v < .24) continue; const r = k => rnd(bx*160+i, bz*160+j, k), x = x0+(i+.15+r(1)*.7)*20, z = z0+(j+.15+r(2)*.7)*20, c = b.plant(x, z), f = c === 2 || c === 9; if (!f && r(3) > v*(c === 5 ? .85 : 1.2)) continue; if (c === 6 || (b.pl.length && W.clear(x, z))) continue; let y = W.ground(x, z); if (W.rd < 3 || W.sl > (c === 2 ? .92 : .62)+.5*r(9) || (W.ga > .3 && W.gt > .45 && r(10) < .8)) continue; const k = c === 9 ? (r(4) < .3 ? 2 : r(4) < .6 ? 3 : 0) : f ? (r(4) < .6 ? 0 : 1) : c === 5 ? 0 : c === 3 && r(4) < .75 ? 5 : 0; if (b.sh) y = Math.min(y, broad(W, b, x, z)); const low = c === 2, h = f ? (k === 2 ? 17+r(5)*7 : low ? 6.6+r(5)*2.8 : 10.5+r(5)*5) : c === 5 ? 5+r(5)*4 : 3.2+r(5)*2.6; cl.push(x, y-.4, z, h, f && k !== 2 ? (low ? 2.7 : 1.75)+r(6)*.6 : 1.15, k, r(7), 0);
    if (f && v > .5 && r(8) < .85) { const X = x+(r(11) < .5 ? 10 : -10), Z = z+(r(12)-.5)*16, Y0 = W.ground(X, Z), ok = W.rd > 5 && W.sl < (c === 2 ? .92 : .62), Y = b.sh ? Math.min(Y0, broad(W, b, X, Z)) : Y0; if (ok) cl.push(X, Y-.4, Z, h*(.82+.25*r(13)), (low ? 2.5 : 1.6)+r(14)*.6, r(15) < .6 ? 0 : 1, r(16), 0); } }
  const ls = []; for (const l of b.pl2) if (l.k === 1) for (let i = 0; i < l.n; i++) { const x = l.X[i], z = l.Z[i]; if (x < x0 || z < z0 || x >= x0+BLOCK || z >= z0+BLOCK) continue; const y = W.ground(x, z), n = i+1 < l.n ? [l.X[i+1], l.Z[i+1]] : null, dx = n ? n[0]-x : x-l.X[i-1], dz = n ? n[1]-z : z-l.Z[i-1], d = Math.hypot(dx, dz) || 1, ux = -dz/d, uz = dx/d, q = (o, h) => ls.push(x+ux*o-x0, y+h, z+uz*o-z0); q(-2.3, 0); q(-.2, 23); q(2.3, 0); q(.2, 23); q(-4.2, 14.4); q(4.2, 14.4); q(-3.6, 17.4); q(3.6, 17.4); q(-2.9, 20.4); q(2.9, 20.4); q(-1.8, 5); q(1.1, 11); q(1.8, 5); q(-1.1, 11); }
  const gl = [], lit = (x, z, h, w) => { if (x >= x0 && z >= z0 && x < x0+BLOCK && z < z0+BLOCK) gl.push(x-x0, W.ground(x, z)+h, z-z0, w); };      // lights of the settlement, seen from far
  b.b.forEach((e, i) => { const p = e.P[0], q = rnd(i, bx*31+bz, 91); if (e.t === 2) for (let k = 0; k < e.F*3; k++) lit(p.x+p.ux*p.hl*(rnd(i, k, 92)*1.8-.9), p.z+p.uz*p.hl*(rnd(i, k, 92)*1.8-.9), 2+2.85*(k % e.F), .30+.2*rnd(i, k, 93)); else if (q < (e.t === 0 ? .42 : e.t === 3 ? .2 : e.t === 7 ? .5 : 0)) lit(p.x, p.z, 2.2+(q < .2 && e.F > 1 ? 2.8 : 0), .32+q*.5); });
  for (const l of b.pl2) if (l.F) for (let i = 0; i < l.n; i++) if (l.F[i]) lit(l.X[i], l.Z[i], 6.5, .8); for (const p of b.pr) if (p.k === 22 || p.k === 23) lit(p.x, p.z, 8.5, 1);
  const wv = Array.from(b.wv), wi = Array.from(b.wi); streams(W, b, x0, z0, BLOCK, wv, wi);
  return { x0, z0, build: o.P.length ? { P: new Float32Array(o.P), N: new Int8Array(o.N), C: new Uint8Array(o.C), T: new Uint8Array(o.T), I: new Uint32Array(o.I) } : null, road: rp.length ? { P: new Float32Array(rp), N: new Int8Array(rn), C: new Uint8Array(rc), I: new Uint32Array(ri) } : null, clump: new Float32Array(cl), lines: ls.length ? new Float32Array(ls) : null, glow: gl.length ? new Float32Array(gl) : null, water: wi.length ? { P: new Float32Array(wv), I: new Uint32Array(wi) } : null };
}
