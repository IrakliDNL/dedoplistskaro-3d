// Things that stand on open land: vine rows, graves, hay bales, and rails with sleepers. Where they are is real (land map, railway map); single vines, graves and bales are estimated.
import { rnd } from './geo.js';
import { LAY } from './arch.js';
import { runs } from './build.js';
const hx = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 255], pick = (a, r) => a[Math.min(a.length-1, r*a.length|0)], VINE = [[120, 150, 78, 255], [138, 158, 84, 255], [112, 138, 70, 255]], STONE = ['#3a3b3d', '#2d2e30', '#4a4a4b', '#8f8c85', '#a7a39a'].map(hx), PLOT = ['#9c988f', '#b4afa4', '#7d7a74'].map(hx), HAY = ['#d8bf7c', '#cdb26c', '#e0ca8c'].map(hx), WOOD = hx('#8a7a66'), RAIL = hx('#75665c'), SLEEP = [hx('#8d8a84'), hx('#6f5a49')];
export function addFields(G, L, P, W, b, x0, z0, lod) {
  let vine = 0, grave = 0, crop = 0; for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) { const c = b.cls(x0+i*10+5, z0+j*10+5); if (c === 8) vine++; else if (c === 11) grave++; else if (c === 1) crop++; }
  const mx = x0+100, mz = z0+100, ok = (x, z, c, need) => x >= x0 && z >= z0 && x < x0+200 && z < z0+200 && b.cls(x, z) === c && !(b.pl.length && W.clear(x, z));
  if (vine > 2) {                                // rows on wires, one direction per vineyard
    const q = rnd(Math.floor(mx/700), Math.floor(mz/700), 61), a = q < .4 ? .1+q : q < .8 ? 1.4+q*.3 : q*3, c = Math.cos(a), s = Math.sin(a), st = lod ? 20 : 8; for (let v = -141; v < 141; v += 2.5) for (let u = -144; u < 144; u += st) {
      const xa = mx+c*u-s*v, za = mz+s*u+c*v, xb = xa+c*st, zb = za+s*st, x = (xa+xb)/2, z = (za+zb)/2; if (!ok(x, z, 8) || rnd(u, v*2, 62) < .03) continue; const ya = W.ground(xa, za); if (W.rd < 3.5) continue; const yb = W.ground(xb, zb), t = pick(VINE, rnd(u, v*2, 63)), h = 1.5+.35*rnd(u, v*2, 64);
      for (const d of lod ? [0] : [.14, -.14]) { const n = [-s*(Math.sign(d) || 1), .6, c*(Math.sign(d) || 1)], X = e => -s*d*e-x0, Z = e => c*d*e-z0; L.face([[xa+X(1.6), ya+.42, za+Z(1.6)], [xb+X(1.6), yb+.42, zb+Z(1.6)], [xb+X(.5), yb+h, zb+Z(.5)], [xa+X(.5), ya+h, za+Z(.5)]], n, [[u/1.4, 1], [(u+st)/1.4, 1], [(u+st)/1.4, 0], [u/1.4, 0]], 0, t); }
      if (!lod) P.box(xa, za, c, s, .04, .04, ya-.2, ya+1.75, LAY.wood, WOOD, false); }
  }
  if (grave > 1) {                               // family plots: slab, stone, sometimes a low iron fence or a cross
    const q = rnd(Math.floor(mx/400), Math.floor(mz/400), 71), a = 1.45+q*.25, c = Math.cos(a), s = Math.sin(a); for (let v = -140; v < 140; v += 4.4) for (let u = -140; u < 140; u += 3.3) {
      const r = k => rnd(u*10|0, v*10|0, 72+k), x = mx+c*u-s*v+(r(1)-.5)*.7, z = mz+s*u+c*v+(r(2)-.5)*.7; if (r(0) > .62 || !ok(x, z, 11)) continue; const y = W.ground(x, z); if (W.rd < 2.4) continue; const k = r(3), col = pick(STONE, r(4)), g = k < .62 ? LAY.granite : LAY.stone, n = r(5) < .35 ? 2 : 1;
      if (!lod) P.box(x, z, c, s, .55*n, 1.05, y-.4, y+.13, LAY.conc, pick(PLOT, r(6)), true); for (let e = 0; e < n; e++) { const o = n > 1 ? (e-.5)*1.05 : 0, X = x+c*o+s*.8, Z = z+s*o-c*.8; if (k > .88) { P.box(X, Z, c, s, .05, .05, y, y+1.25, LAY.tin, STONE[1], true); P.box(X, Z, c, s, .32, .045, y+.82, y+.91, LAY.tin, STONE[1], true); } else { if (!lod) P.box(X, Z, c, s, .40, .16, y+.1, y+.28, LAY.granite, col, true); P.box(X, Z, c, s, .30, .06, y+(lod ? 0 : .26), y+1.0+.35*r(7+e), g, col, true); } }
      if (!lod && r(9) < .4) { const w = .75*n+.25, e = [[-w, -1.35], [w, -1.35], [w, 1.35], [-w, 1.35]].map(([p, d]) => [x+c*p-s*d, z+s*p+c*d]); for (let i = 0; i < 4; i++) { const A = e[i], B = e[(i+1) % 4]; P.see(A, B, W.ground(...A), W.ground(...B), 0, .62, r(10) < .5 ? 6 : 7, pick(STONE, r(11)), .7, 0); } } }
  }
  if (crop > 150 && rnd(Math.floor(mx/600), Math.floor(mz/600), 81) < .20) for (let i = 0; i < 11; i++) {    // round bales left on the stubble
    const r = k => rnd(x0+i, z0+i*7, 82+k), x = x0+r(1)*200, z = z0+r(2)*200; if (!ok(x, z, 1)) continue; const y = W.ground(x, z); if (W.rd < 6 || W.sl > .3) continue; const a = r(3)*6.28, c = Math.cos(a), s = Math.sin(a), R = .72, h = .62, m = lod ? 7 : 12, col = pick(HAY, r(4)), at = (t, e) => [x+c*Math.cos(t)*R-s*e-x0, y+R*.96+Math.sin(t)*R, z+s*Math.cos(t)*R+c*e-z0]; const e0 = [], e1 = [];
    for (let k = 0; k < m; k++) { const t0 = k/m*6.2832, t1 = (k+1)/m*6.2832, tm = (t0+t1)/2; G.face([at(t0, -h), at(t1, -h), at(t1, h), at(t0, h)], [c*Math.cos(tm), Math.sin(tm), s*Math.cos(tm)], [[k*.2, 0], [k*.2+.2, 0], [k*.2+.2, .7], [k*.2, .7]], LAY.wood, col); e0.push(at(t0, -h)); e1.push(at(t0, h)); } const uv = e0.map((_, k) => [.5+.4*Math.cos(k/m*6.28), .5+.4*Math.sin(k/m*6.28)]); G.face(e0, [s, 0, -c], uv, LAY.wood, col); G.face(e1, [-s, 0, c], uv, LAY.wood, col); }
  for (const { r, p } of runs(b, x0, z0, 200, lod ? 24 : 9)) if (r.cl === 12) for (let i = 1; i < p.length; i++) {   // rails
    const A = p[i-1], B = p[i], ya = r.br ? A.y : W.ground(A.x, A.z), yb = r.br ? B.y : W.ground(B.x, B.z); for (const o of [-.76, .76]) P.bar([A.x+A.nx*o, ya+.17, A.z+A.nz*o], [B.x+B.nx*o, yb+.17, B.z+B.nz*o], .05, LAY.tin, RAIL);
    if (!lod) for (let k = Math.ceil((A.s-.124)/.62); k*.62+.124 < B.s; k++) { const t = (k*.62+.124-A.s)/((B.s-A.s) || 1), x = A.x+(B.x-A.x)*t, z = A.z+(B.z-A.z)*t, y = ya+(yb-ya)*t; P.box(x, z, A.nx, A.nz, 1.28, .11, y-.06, y+.11, LAY.conc, SLEEP[r.X.length & 1], true); } }
}
