// Khornabuji castle: a limestone crag with ruined field-stone walls. Real: place, path, outline seen from the west (photo 013), the roofless
// room on the top (photo 014), heights (30 m satellite heights, photo angles). Estimated: the north, east and south faces, the walls there.
// The first half is the rock maker that elia.js and gorges.js use too.
import { ss } from '../geo.js';
import { LAY, SU, SV } from '../arch.js';

// ---- rock maker ------------------------------------------------------------------------------------------------------------------------
const T = new Float32Array(4096); for (let i = 0, s = 9; i < 4096; i++) { s = Math.imul(s ^ s>>>15, 0x2c1b3c6d)+i|0; s = Math.imul(s ^ s>>>12, 0x297a2d39)|0; T[i] = ((s ^ s>>>15)>>>0)/2147483648-1; }
const hs = (i, j, k) => { let h = Math.imul(i, 374761393)+Math.imul(j, 668265263)+Math.imul(k, 1440662683)|0; h = Math.imul(h ^ h>>>13, 1274126177); return T[(h ^ h>>>16)&4095]; };
export const rand = (a, b = 0) => hs(a, b, 77)*.5+.5;
export function n3(x, y, z) {                    // smooth noise -1..1
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x-i, v = y-j, w = z-k; u = u*u*(3-2*u); v = v*v*(3-2*v); w = w*w*(3-2*w);
  const a = hs(i, j, k), b = hs(i, j+1, k), c = hs(i, j, k+1), d = hs(i, j+1, k+1), p = a+(hs(i+1, j, k)-a)*u, q = b+(hs(i+1, j+1, k)-b)*u, r = c+(hs(i+1, j, k+1)-c)*u, s = d+(hs(i+1, j+1, k+1)-d)*u, e = p+(q-p)*v, f = r+(s-r)*v; return e+(f-e)*w;
}
// A block of rock: flat faces round an oval (x, z, half length, half width, turned by deg), widening downwards, with a sloping top.
// o.lean: metres outwards per metre down; o.cut: fall of the top towards +x and +z; o.n: number of faces
let seed = 1; export function block(x, z, a, b, deg, top, o = {}) {
  const n = o.n || 8, P = [], t0 = deg*Math.PI/180, ct = Math.cos(t0), st = -Math.sin(t0), q = o.seed || seed++*7;
  for (let i = 0; i < n; i++) { const t = (i+.5*rand(q, i))*2*Math.PI/n, c = Math.cos(t), s = Math.sin(t), r = Math.hypot(a*(c*ct+s*st), b*(s*ct-c*st))*(.90+.2*rand(q, i+40)), k = (o.lean ?? .16)*(.4+1.2*rand(q, i+80)), l = Math.hypot(1, k); P.push(c/l, k/l, s/l, (c*x+s*z+r+k*top)/l); }
  const [sx, sz] = o.cut || [0, 0], l = Math.hypot(1, sx, sz); P.push(sx/l, 1/l, sz/l, (sx*x+sz*z+top)/l); return new Float64Array(P);
}
export function union(B, soft = .7) {            // several blocks grown together
  return (x, y, z) => { let m = 1e9; for (const P of B) { let d = -1e9; for (let i = 0; i < P.length; i += 4) { const e = P[i]*x+P[i+1]*y+P[i+2]*z-P[i+3]; if (e > d) { d = e; if (d > m+soft) break; } } const h = soft-Math.abs(d-m); m = Math.min(d, m); if (h > 0) m -= h*h/(4*soft); } return m; };
}
export const crack = (v, w) => { v = Math.abs(v); return v < w ? (1-v/w)**2 : 0; };
export function facets(x, y, z, a, b, c, joint = 0) {     // broken into flat, slightly tilted faces of about a x b x c metres, with joints of this depth between them
  x /= a; y /= b; z /= c; const i = Math.floor(x-.5), j = Math.floor(y-.5), k = Math.floor(z-.5); let d0 = 9, d1 = 9, v0 = 0, v1 = 0; for (let q = 0; q < 8; q++) { const e = i+(q&1), f = j+(q>>1&1), g = k+(q>>2), h = hs(e, f, g), u = x-e-.5-.34*h, l = z-g-.5-.34*hs(g, e, f+9), w = y-f-.5-.34*hs(f, g+5, e), d = u*u+w*w+l*l; if (d >= d1) continue; const v = .55*hs(e+3, g, f)+1.1*(u*hs(g, f, e+1)+l*hs(e, g+2, f)); if (d < d0) { d1 = d0; v1 = v0; d0 = d; v0 = v; } else { d1 = d; v1 = v; } }
  const t = Math.sqrt(d1)-Math.sqrt(d0), m = t < .2 ? v0+(v1-v0)*.5*(1-t/.2) : v0; return joint && t < .16 ? m+joint*(1-t/.16) : m;
}
export function limestone(x, y, z) {             // weathered, cracked surface: how much is taken away here
  const w = n3(x*.05+3, y*.04, z*.05)*4, e = n3(x*.35, y*.10, z*.35); return 1.1*n3(x*.085, y*.05, z*.085)+1.0*crack(n3((x+w)*.17, y*.026, (z-w)*.17), .13)+.95*facets(x+w*.3+.5*e, y, z-.5*e, 3.4, 10, 3.4, .5)+.30*facets(x+9+.3*e, y, z+4, 1.35, 3.8, 1.35)+.10*n3(x*1.45, y*1.0, z*1.45);
}
export const skin = (body, bark, deep = 3.6) => (x, y, z) => { const d = body(x, y, z); return d > deep || d < -deep ? d : Math.max(d+bark(x, y, z), d-.7); };
export function level(k, x0, x1, z0, z1, s) {    // the ground under a place, remembered on a grid
  const nx = Math.ceil((x1-x0)/s)+1, nz = Math.ceil((z1-z0)/s)+1, G = new Float32Array(nx*nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) G[j*nx+i] = k.ground(x0+i*s, z0+j*s);
  return (x, z) => { const u = Math.min(Math.max((x-x0)/s, 0), nx-1.001), v = Math.min(Math.max((z-z0)/s, 0), nz-1.001), i = u|0, j = v|0, f = u-i, g = v-j, q = j*nx+i; return (G[q]*(1-f)+G[q+1]*f)*(1-g)+(G[q+nx]*(1-f)+G[q+nx+1]*f)*g; };
}
// Turns f(x, y, z) < 0 into a surface of about `cell` metres. paint(x, y, z, nx, ny, nz, light) gives the colour of every point; ground(x, z): what lies under it is left out.
export function rock(k, f, lo, hi, cell, paint, ground, tex = 'rock', deep = k.lod ? 6 : .5, crisp = 0) {     // tex: 'rock' or [name, metres per tile]; crisp 0..1: how much of the flat look of each small face is kept
  const B = 6, N = lo.map((v, i) => Math.ceil((hi[i]-v)/cell/B)*B+1), [nx, ny, nz] = N, F = new Float32Array(nx*ny*nz).fill(NaN), id = new Int32Array(F.length).fill(-1), on = [], half = cell*B*.87+3.7, sy = nx, sz = nx*ny;
  for (let c = 0; c+1 < nz; c += B) for (let b = 0; b+1 < ny; b += B) for (let a = 0; a+1 < nx; a += B) { const x = lo[0]+(a+B/2)*cell, y = lo[1]+(b+B/2)*cell, z = lo[2]+(c+B/2)*cell; if (ground && y+B*cell < ground(x, z)-6) continue; if (Math.abs(f(x, y, z)) < half) on.push(a, b, c); }
  for (let o = 0; o < on.length; o += 3) for (let c = on[o+2]; c <= on[o+2]+B; c++) for (let b = on[o+1]; b <= on[o+1]+B; b++) for (let a = on[o], q = a+b*sy+c*sz; a <= on[o]+B; a++, q++) if (F[q] !== F[q]) F[q] = f(lo[0]+a*cell, lo[1]+b*cell, lo[2]+c*cell);
  const V = [], Nn = [], C = [], w = [0, 1, sy, sy+1, sz, sz+1, sz+sy, sz+sy+1], v = new Float64Array(8), e = Math.min(cell*.45, .5);
  for (let o = 0; o < on.length; o += 3) for (let c = on[o+2]; c < on[o+2]+B; c++) for (let b = on[o+1]; b < on[o+1]+B; b++) for (let a = on[o]; a < on[o]+B; a++) {
    const q = a+b*sy+c*sz; let s = 0; for (let i = 0; i < 8; i++) { v[i] = F[q+w[i]]; if (v[i] < 0) s++; } if (!s || s === 8) continue; let x = 0, y = 0, z = 0, m = 0;
    for (let i = 0; i < 8; i++) for (const d of [1, 2, 4]) if (!(i&d) && (v[i] < 0) !== (v[i|d] < 0)) { const t = v[i]/(v[i]-v[i|d]); x += (i&1)+(d === 1 ? t : 0); y += (i>>1&1)+(d === 2 ? t : 0); z += (i>>2&1)+(d === 4 ? t : 0); m++; }
    x = lo[0]+(a+x/m)*cell; y = lo[1]+(b+y/m)*cell; z = lo[2]+(c+z/m)*cell; let gx = f(x+e, y, z)-f(x-e, y, z), gy = f(x, y+e, z)-f(x, y-e, z), gz = f(x, y, z+e)-f(x, y, z-e); const l = Math.hypot(gx, gy, gz) || 1; let t = f(x, y, z)*2*e/l; t = Math.max(-.6*cell, Math.min(.6*cell, t)); gx /= l; gy /= l; gz /= l; x -= gx*t; y -= gy*t; z -= gz*t;
    const o1 = f(x+gx*1.3, y+gy*1.3+.2, z+gz*1.3)/1.4, o2 = f(x+gx*4, y+gy*4+1.5, z+gz*4)/4.6, light = (.42+.58*Math.min(Math.max(o1, 0), 1))*(.55+.45*Math.min(Math.max(o2, 0), 1)); id[q] = V.length/3; V.push(x, y, z); Nn.push(gx, gy, gz); C.push(...paint(x, y, z, gx, gy, gz, light));
  }
  const I = [], use = new Int32Array(V.length/3).fill(-1), g = k.g, [tn, ts] = [].concat(tex); k.use(tn, '#ffffff'); const L = k.k, uv = (p, n) => { if (!ts) g.U.push(0, 0); else { const a = Math.abs(n[0]), b = Math.abs(n[1]), c = Math.abs(n[2]); g.U.push((b > .8 ? p[0] : a > c ? p[2] : p[0])/ts, (b > .8 ? p[2] : p[1])/ts); } }, keep = i => { if (use[i] < 0) { use[i] = g.n++; const p = k.p([V[i*3], V[i*3+1], V[i*3+2]]), n = k.d([Nn[i*3], Nn[i*3+1], Nn[i*3+2]]); g.P.push(p[0], p[1], p[2]); g.N.push(n[0]*127, n[1]*127, n[2]*127, 0); uv(p, n); g.C.push(C[i*3], C[i*3+1], C[i*3+2], 255); g.L.push(L); } return use[i]; }, under = i => ground && V[i*3+1] < ground(V[i*3], V[i*3+2])-deep, d2 = (a, b) => (V[a*3]-V[b*3])**2+(V[a*3+1]-V[b*3+1])**2+(V[a*3+2]-V[b*3+2])**2;
  const Q = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0 || (under(a) && under(b) && under(c) && under(d))) return; if (!fl) { const t = b; b = d; d = t; } if (d2(a, c) <= d2(b, d)) I.push(a, b, c, a, c, d); else I.push(b, c, d, b, d, a); };
  for (let o = 0; o < on.length; o += 3) for (let c = Math.max(on[o+2], 1); c < on[o+2]+B; c++) for (let b = Math.max(on[o+1], 1); b < on[o+1]+B; b++) for (let a = Math.max(on[o], 1); a < on[o]+B; a++) { const q = a+b*sy+c*sz, s = F[q] < 0; if (s !== F[q+1] < 0) Q(id[q-sy-sz], id[q-sz], id[q], id[q-sy], s); if (s !== F[q+sy] < 0) Q(id[q-1-sz], id[q-1], id[q], id[q-sz], s); if (s !== F[q+sz] < 0) Q(id[q-1-sy], id[q-sy], id[q], id[q-1], s); }
  const up = Int32Array.from({ length: use.length }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, size = new Int32Array(use.length); for (let i = 0; i < I.length; i += 3) { const a = top(I[i]), b = top(I[i+1]), c = top(I[i+2]); up[b] = a; up[top(c)] = a; } for (let i = 0; i < I.length; i += 3) size[top(I[i])]++;     // loose splinters are left out
  const face = (a, b, c) => { const p = [a, b, c].map(i => [V[i*3], V[i*3+1], V[i*3+2]]), u = p[1].map((v, i) => v-p[0][i]), w = p[2].map((v, i) => v-p[0][i]); let m = [u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]]; const l = Math.hypot(...m) || 1, s = (m[0]*Nn[a*3]+m[1]*Nn[a*3+1]+m[2]*Nn[a*3+2] < 0 ? -1 : 1)*crisp/l, q = 1+.20*crisp*(rand(a, c)-.5); [a, b, c].forEach((i, j) => { const e = [0, 1, 2].map(d => m[d]*s+Nn[i*3+d]*(1-crisp)), r = Math.hypot(...e) || 1, n = k.d(e.map(v => v/r)), o = k.p(p[j]); use[i] = 1; g.P.push(o[0], o[1], o[2]); g.N.push(n[0]*127, n[1]*127, n[2]*127, 0); uv(o, m); g.C.push(Math.min(255, C[i*3]*q), Math.min(255, C[i*3+1]*q), Math.min(255, C[i*3+2]*q), 255); g.L.push(L); g.I.push(g.n++); }); };
  const big = size.reduce((a, b) => a > b ? a : b, 0)*.02; let tri = 0; for (let i = 0; i < I.length; i += 3) if (size[top(I[i])] > big) { if (crisp && !k.lod) face(I[i], I[i+1], I[i+2]); else g.I.push(keep(I[i]), keep(I[i+1]), keep(I[i+2])); tri++; } return { V, N: Nn, n: V.length/3, tri, on: i => use[i] >= 0 };
}
// From far away the engine's ground has squares of 50 m and more and loses a small hill: the light version brings its own hill, with a skirt that goes down into the slope.
// h(x, z) = the real ground, colour(x, z, steepness)
export function plug(k, x0, x1, z0, z1, s, h, colour, inside = () => true, skirt = 45) {
  const nx = Math.round((x1-x0)/s), nz = Math.round((z1-z0)/s), g = k.g, id = new Map(), at = (i, j) => [x0+i*s, z0+j*s], ok = (i, j) => i >= 0 && j >= 0 && i <= nx && j <= nz && inside(...at(i, j)); k.use('rock', '#ffffff'); const L = k.k;
  const v = (i, j, d) => { const q = i+j*1000+(d ? 1e6 : 0); if (id.has(q)) return id.get(q); const [x, z] = at(i, j), gx = (h(x+3, z)-h(x-3, z))/6, gz = (h(x, z+3)-h(x, z-3))/6, p = k.p([x, h(x, z)-.6-d, z]), n = k.d([-gx, 1, -gz]), c = colour(x, z, Math.hypot(gx, gz)); g.P.push(p[0], p[1], p[2]); g.N.push(n[0]*127, n[1]*127, n[2]*127, 0); g.U.push(0, 0); g.C.push(c[0], c[1], c[2], 255); g.L.push(L); id.set(q, g.n); return g.n++; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const c = [[i, j], [i, j+1], [i+1, j+1], [i+1, j]]; if (!c.every(e => ok(...e))) continue; const [a, b, d, e] = c.map(q => v(...q, 0)); g.I.push(a, b, d, a, d, e); [[-1, 0, 0, 1], [0, 1, 1, 2], [1, 0, 2, 3], [0, -1, 3, 0]].forEach(([u, w, p, q]) => { if ([[i, j], [i, j+1], [i+1, j+1], [i+1, j]].every(([m, n]) => ok(m+u, n+w))) return; const A = v(...c[p], 0), B = v(...c[q], 0), C = v(...c[q], skirt), D = v(...c[p], skirt); g.I.push(A, D, C, A, C, B); }); }
}
export function shrub(k, x, y, z, h, kind = 4, tone = .5) { const p = k.p([x, y, z]); k.plants.push(p[0]+k.ox, p[1]-.12, p[2]+k.oz, h, (x*1.7+z*2.3) % 6.28, kind, tone, .5); }     // a bush or tree at any height (k.tree only stands on the ground)
export function barrier(k, m, ground, s = 2) {   // the rock stops the bicycle where its foot meets the ground
  const S = new Map(); for (let i = 0; i < m.n; i++) { if (!m.on(i)) continue; const x = m.V[i*3], z = m.V[i*3+2], h = m.V[i*3+1]-ground(x, z); if (h > .35 && h < 2.4) { const a = Math.floor(x/s), b = Math.floor(z/s); (S.get(b) || S.set(b, new Set()).get(b)).add(a); } }
  for (const [b, r] of S) { const a = [...r].sort((p, q) => p-q); for (let i = 0; i < a.length;) { let j = i; while (j+1 < a.length && a[j+1]-a[j] < 2) j++; k.solid(a[i]*s, (a[j]+1)*s, b*s, (b+1)*s); i = j+1; } }
}
// Loose blocks of rock with flat faces. boulder: one stone of about 2r metres, half sunk; scree: many small ones, pick(i) gives [x, z, size] or nothing
const ICO = (() => { const t = (1+Math.sqrt(5))/2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => v.map(e => e/Math.hypot(1, t))), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map(f => f.map(i => V[i])), h = (a, b) => { const m = a.map((v, i) => v+b[i]), l = Math.hypot(...m); return m.map(v => v/l); }; return [F, F.flatMap(([a, b, c]) => { const p = h(a, b), q = h(b, c), r = h(c, a); return [[a, p, r], [p, b, q], [r, q, c], [p, q, r]]; })]; })();
export function boulder(k, x, y, z, r, q = 1, c = [150, 147, 138], o = {}) {
  const g = k.g, P = [], sx = r*(.85+.6*rand(q, 1)), sz = r*(.85+.6*rand(q, 2)), sy = r*(o.flat ?? .8), f = .86+.28*rand(q, 3); k.use(o.tex || 'rock', '#ffffff'); const L = k.k;
  for (let i = 0; i < 14; i++) { const a = 2.4*i+1.2*rand(q, i+9), u = 1-2*(i+.5)/14+.2*(rand(q, i+20)-.5), s = Math.sqrt(Math.max(0, 1-u*u)); P.push(Math.cos(a)*s, u, Math.sin(a)*s, .60+.40*rand(q, i+40)); }
  const at = d => { let t = 1.15; for (let i = 0; i < P.length; i += 4) { const e = d[0]*P[i]+d[1]*P[i+1]+d[2]*P[i+2]; if (e > .05) t = Math.min(t, P[i+3]/e); } return [x+d[0]*t*sx, y+d[1]*t*sy, z+d[2]*t*sz]; };
  for (const T of ICO[r > (o.fine ?? .55) && !k.lod ? 1 : 0]) { if (T[0][1]+T[1][1]+T[2][1] < -1.2) continue; const [a, b, d] = T.map(at), n = [(b[1]-a[1])*(d[2]-a[2])-(b[2]-a[2])*(d[1]-a[1]), (b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2]), (b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])], l = Math.hypot(...n) || 1; for (const v of [a, b, d]) { const s = .35/Math.max(r, .01), N = k.d([n[0]/l+(v[0]-x)*s, n[1]/l+(v[1]-y)*s, n[2]/l+(v[2]-z)*s].map((e, i, m) => e/Math.hypot(...m))); const e = k.p(v), w = f*(.62+.38*Math.min(1, Math.max(0, (v[1]-y)/sy+.45)))*(.9+.2*rand(Math.round(n[0]/l*3), Math.round(n[2]/l*3)+q)); g.P.push(e[0], e[1], e[2]); g.N.push(N[0]*127, N[1]*127, N[2]*127, 0); g.U.push(0, 0); g.C.push(Math.min(255, c[0]*w), Math.min(255, c[1]*w), Math.min(255, c[2]*w), 255); g.L.push(L); g.I.push(g.n++); } }
}
export function scree(k, n, pick, ground, c) { for (let i = 0; i < n; i++) { const e = pick(i); if (e) boulder(k, e[0], ground(e[0], e[1])+e[2]*.15, e[1], e[2], i+500, c, { flat: .65 }); } }
export const mix = (a, b, t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t]; };
// A ruined wall of field stones from a to b (outside on the left): foot at y0, broken top given as [[metres from a, height], ...], t thick.
// o.holes: [u, y, w, h, through] = openings, middle at u, foot at y; without `through` a dark recess on the outside only
export function ruin(k, a, b, y0, top, t = 1, o = {}) {
  const L = Math.hypot(b[0]-a[0], b[1]-a[1]), far = k.lod, ux = (b[0]-a[0])/L, uz = (b[1]-a[1])/L, nx = uz, nz = -ux, q = (o.seed || 1)*31, g = k.g, n0 = g.n, hl = far ? (o.holes || []).filter(h => h[4]) : o.holes || [], cut = (n, s, l) => { const r = [s]; for (let i = 1; i < n; i++) r.push(s+(l-s)*i/n); r.push(l); return r; };
  const prof = u => { let i = 0; while (i+2 < top.length && u > top[i+1][0]) i++; const [p, y] = top[i], [r, z] = top[i+1]; return y+(z-y)*Math.min(Math.max((u-p)/((r-p) || 1), 0), 1); }, hi = Math.max(...top.map(e => e[1])), uniq = (A, e) => A.sort((p, r) => p-r).filter((v, i, z) => !i || v-z[i-1] > e);
  const U = uniq([...hl.flatMap(h => [h[0]-h[2]/2, h[0]+h[2]/2]), ...cut(Math.max(1, Math.round(L/(far ? 2.6 : .42))), 0, L)], .05), Y = uniq([...hl.flatMap(h => [h[1], h[1]+h[3]]), ...cut(Math.max(1, Math.round((hi+.4-y0)/(far ? 9 : .75))), y0, hi+.4)], .05), inH = (u, y) => hl.find(h => Math.abs(u-h[0]) < h[2]/2 && y > h[1] && y < h[1]+h[3]);
  const T = U.map((u, i) => Math.round((prof(u)+(far ? 0 : (.8*n3(u*.75, q, 1)+.5*n3(u*2.2, q, 5)-.15)*(o.rough ?? .55)))/.09)*.09), at = (i, y, d, s) => { const u = U[i], e = far ? 0 : .10*n3(u*.8+q, y*.8, s*5)+.06*n3(u*2.1, y*2.1, q+s*7), f = d+s*e+(o.batter || 0)*s*(hi-y); return [a[0]+ux*u+nx*f, y, a[1]+uz*u+nz*f]; }, V = (i, j, d, s) => at(i, Math.min(Y[j], T[i]), d, s);
  k.use(o.tex || 'rubble', o.tint || '#b9a88a', { dirt: false, scale: o.scale || 1.4 }); const F = [[0, 1], [-t, -1]], su = (SU[k.k] || .5)*k.op.s, sv = (SV[k.k] || .5)*k.op.s;
  for (const [d, s] of F) for (let i = 0; i+1 < U.length; i++) for (let j = 0; j+1 < Y.length; j++) { if (Y[j] >= T[i] && Y[j] >= T[i+1]) break; const h = inH((U[i]+U[i+1])/2, (Y[j]+Y[j+1])/2); if (h && (h[4] || s > 0)) continue; const e = [V(i, j, d, s), V(i+1, j, d, s), V(i+1, j+1, d, s), V(i, j+1, d, s)].map((p, m) => [p, U[i+(m === 1 || m === 2)]]).filter(([p], m, z) => { const r = z[(m+3)%4][0]; return Math.hypot(p[0]-r[0], p[1]-r[1], p[2]-r[2]) > 1e-4; }); k.poly(e.map(p => p[0]), [nx*s, 0, nz*s], e.map(([p, u]) => [(u*s+q)*su, -p[1]*sv])); }
  for (let i = 0; i+1 < U.length; i++) { const A = at(i, T[i], 0, 1), B = at(i+1, T[i+1], 0, 1), C = at(i+1, T[i+1], -t, -1), D = at(i, T[i], -t, -1), m = far ? null : at(i, (T[i]+T[i+1])/2+.16*(rand(q, i+70)-.35), -t/2, 0); if (m) { m[0] += ux*(U[i+1]-U[i])/2; m[2] += uz*(U[i+1]-U[i])/2; for (const [p, r] of [[A, B], [B, C], [C, D], [D, A]]) k.poly([p, r, m], [0, 1, 0]); } else { k.poly([A, B, C], [0, 1, 0]); k.poly([A, C, D], [0, 1, 0]); } }
  for (const [i, s] of [[0, -1], [U.length-1, 1]]) for (let j = 0; j+1 < Y.length && Y[j] < T[i]; j++) k.poly([V(i, j, 0, 1), V(i, j, -t, -1), V(i, j+1, -t, -1), V(i, j+1, 0, 1)], [ux*s, 0, uz*s]);
  for (const h of hl) { const P = (u, y, d) => [a[0]+ux*u+nx*d, y, a[1]+uz*u+nz*d], e = h[4] ? t+.1 : .55, l = h[0]-h[2]/2, r = h[0]+h[2]/2, y = h[1], z = y+h[3]; k.poly([P(l, y, .08), P(l, y, -e), P(l, z, -e), P(l, z, .08)], [ux, 0, uz]); k.poly([P(r, y, .08), P(r, y, -e), P(r, z, -e), P(r, z, .08)], [-ux, 0, -uz]); k.poly([P(l, z, .08), P(r, z, .08), P(r, z, -e), P(l, z, -e)], [0, -1, 0]); if (!h[4]) { k.poly([P(l, y, .08), P(r, y, .08), P(r, y, -e), P(l, y, -e)], [0, 1, 0]); k.poly([P(l, y, -e), P(r, y, -e), P(r, z, -e), P(l, z, -e)], [nx, 0, nz]); } }
  for (let i = n0; i < g.n; i++) { const x = g.P[i*3]+k.ox % 512, y = g.P[i*3+1], z = g.P[i*3+2]+k.oz % 512, f = (.95+.22*n3(x*.45, y*.4, z*.45)+.12*n3(x*1.7, y, z*1.7)-.30*ss(.15, .6, n3(x*.8, y*.13, z*.8)))*(1-.18*ss(1.2, 0, hi-y)), m = .55*ss(-.3, .5, n3(x*.23+5, y*.2, z*.23)); for (let c = 0; c < 3; c++) g.C[i*4+c] = Math.min(255, Math.max(0, (g.C[i*4+c]*(1-m)+[150, 145, 135][c]*m)*f)); }
  if (o.solid) { const S = hl.filter(h => h[4]).sort((p, r) => p[0]-r[0]); let u = 0; for (const e of [...S.map(h => [h[0]-h[2]/2, h[0]+h[2]/2]), [L, L]]) { const x = [a[0]+ux*u, a[0]+ux*e[0], a[0]+ux*u-nx*t, a[0]+ux*e[0]-nx*t], z = [a[1]+uz*u, a[1]+uz*e[0], a[1]+uz*u-nz*t, a[1]+uz*e[0]-nz*t]; k.solid(Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)); u = e[1]; } }
}

// ---- the castle ------------------------------------------------------------------------------------------------------------------------
export const meta = { ka: 'ხორნაბუჯის ციხე', lon: 46.135858, lat: 41.486214, r: 75, near: 420, far: 14000, clear: [[[-104, -10], [-78, -19], [-50, -27], [-20, -28], [6, -27], [22, -30], [46, -27], [54, -10], [50, 12], [32, 25], [2, 30], [-24, 33], [-62, 30], [-104, 20]]], note: 'The west side, the tower and the roofless room follow photos 013 and 014, the way up follows the map; the rest of the rock and the low walls are estimated.' };
const WAY = [[38, -30], [34, -27], [32, -24], [27, -20], [22, -19], [13, -19], [14, -17], [26, -14], [18, -13], [25, -8], [19, -7], [14, -2]], seg = (x, z, a, b) => { const u = b[0]-a[0], v = b[1]-a[1], t = Math.min(Math.max(((x-a[0])*u+(z-a[1])*v)/(u*u+v*v), 0), 1); return Math.hypot(x-a[0]-u*t, z-a[1]-v*t); };     // the mapped footpath
const YARD = 749.6, sq = (x, z) => Math.sqrt(x*x+z*z);          // height above the sea of the ground between the ruins
export function terrain(x, z, h) {
  if (x < -5 && x > -76 && z < 31 && z > -30) {                   // the satellite spreads the rock over the meadow: put back the slope below the north-west side and the flat south-west foot
    const t = Math.min(Math.max((x+66)/50, 0), 1), nw = 718+22.5*t*Math.sqrt(t), sw = 719+2.5*ss(-60, -36, x)-Math.max(0, z-14)*.55, s = ss(-3, 5, z), w = ss(-76, -66, x)*ss(-30, -20, z)*(1-ss(20, 31, z))*(1-ss(-14, -5, x)*s); h += (nw+(sw-nw)*s-h)*w;
  }
  const d = sq(x < 2 ? (2-x)*1.5 : x > 15 ? x-15 : 0, z > 7.5 ? (z-7.5)*3.8 : z < -11 ? -11-z : 0), c = YARD-.72*d-.006*d*d+(d < .5 ? 0 : Math.min(d/9, 1)*(1.7*n3(x*.075, 3, z*.075)+.8*n3(x*.19, 7, z*.19))), e = c-h; return e > 3 ? c : e < -3 ? h : h+(e+3)*(e+3)/12;     // the hill top with the yard
}
const ROCKS = [
  block(-4.7, 3.5, 2.6, 2.1, 0, 758.6, { lean: .20, cut: [.2, .15], seed: 3 }),       // summit pinnacle beside the tower
  block(-2.6, .9, 2.5, 1.7, 0, 757.6, { lean: .14, cut: [-.1, -.1], seed: 4 }),         // rib under the high corner
  block(.2, -3, 5.2, 4.8, 0, 753.4, { lean: .15, cut: [-.05, .03], seed: 5 }),          // under the tower
  block(-8.2, -2.8, 4.2, 6, 0, 749.6, { lean: .5, cut: [-.75, 0], seed: 6 }),           // the broad face below it
  block(-1.4, -11.6, 4.4, 4, 0, 750, { lean: .07, cut: [-.04, .05], seed: 7 }),         // northern block with the lower walls
  block(-4.6, -17, 3.6, 2.4, 0, 742.8, { lean: .3, cut: [-.2, 0], seed: 8 }),
  block(-13.4, 8.6, 5, 3, 0, 752, { lean: .06, cut: [-.12, .22], seed: 9 }),            // right shoulder
  block(-14.6, 9.6, 6.6, 4, 0, 741, { lean: .10, cut: [-.1, .5], seed: 10 }),           // and what carries it
  block(-25.2, 5, 3.1, 2.2, 0, 740, { lean: .10, cut: [-.1, .3], seed: 11 }),           // spur in front of it
  block(-21, 6.4, 4, 3.6, 0, 736, { lean: .12, seed: 12 }),
  block(-31.4, 9, 4.6, 4.6, 0, 733.4, { lean: .07, cut: [-.12, 1.15], seed: 13 }),      // big buttress, its crest falls to the south
  block(-26, 9.4, 4.4, 4.4, 0, 732.4, { lean: .08, cut: [0, .7], seed: 14 }),
  block(-28.5, -.4, 3, 2.8, 0, 733.6, { lean: .4, cut: [-.3, 0], seed: 15 }),           // outcrops in the bushes
  block(-42, -3, 2.4, 3.4, 0, 727.2, { lean: .35, cut: [-.3, .1], seed: 16 }), block(-22, -9.5, 2.6, 2.4, 0, 738.8, { lean: .4, cut: [-.4, 0], seed: 17 }), block(-37, -14, 2.2, 2.4, 0, 729.8, { lean: .4, cut: [-.4, 0], seed: 18 }),
  block(8.4, -14.8, 4.8, 2.8, 0, 752.8, { lean: .16, cut: [.04, -.1], seed: 19 }),          // rocks north of the room
  block(6, 8.6, 9.6, 5, 0, 750.7, { lean: .11, cut: [.02, .03], seed: 20 }),            // south edge of the yard
  block(-4.6, 8.4, 5, 5.2, 0, 749.4, { lean: .10, cut: [-.05, .1], seed: 21 }),
  block(16.6, 7, 5.4, 6, 0, 748.2, { lean: .22, cut: [.25, .12], seed: 22 }), block(24.5, 5, 4.2, 5, 0, 740.6, { lean: .3, cut: [.35, .1], seed: 23 }), block(32.5, 1.5, 3.4, 4, 0, 732.6, { lean: .34, cut: [.4, 0], seed: 24 }),
  block(-11.5, 16.6, 9.4, 4.8, 0, 728.9, { lean: .08, cut: [0, .03], seed: 25 }),       // terrace behind the lower wall
  block(-12.5, 23, 6, 2.7, 0, 735.6, { lean: .035, cut: [-.05, .2], seed: 26 }), block(-14.2, 22.8, 3.4, 2.7, 0, 739.4, { lean: .12, cut: [.3, .15], seed: 43 }), block(-10.2, 23, 2.6, 2.3, 0, 738, { lean: .12, cut: [-.35, .1], seed: 42 }),      // southern spires
  block(4, 15.6, 6.5, 3.4, 0, 731, { lean: .16, cut: [.12, .2], seed: 30 }), block(13.5, 15, 4, 3.4, 0, 737, { lean: .15, cut: [.2, .1], seed: 31 }), block(22.5, 13, 4, 3.6, 0, 727, { lean: .2, cut: [.3, .1], seed: 32 }),
  block(20.6, -.6, 2.8, 3.2, 0, 746.2, { lean: .3, cut: [.3, 0], seed: 33 }), block(31.4, -5, 2.6, 3, 0, 736.8, { lean: .3, cut: [.4, 0], seed: 34 }), block(20, -26, 4, 2.2, 0, 737.6, { lean: .3, cut: [.1, -.4], seed: 35 }),      // ribs beside the way up
  block(10.5, -19.6, 3.2, 2.4, 0, 742.6, { lean: .35, cut: [.3, -.3], seed: 40 }), block(5.4, -21.6, 4.2, 2.4, 0, 743.6, { lean: .25, cut: [0, -.5], seed: 36 }), block(39, -15, 2.6, 2.2, 0, 728.4, { lean: .35, cut: [.5, 0], seed: 37 }), block(40.5, 8, 2.8, 3.6, 0, 722.6, { lean: .35, cut: [.5, 0], seed: 38 }), block(-12, -23, 3, 2, 0, 737, { lean: .3, cut: [-.2, -.3], seed: 39 }),
];
const body = union(ROCKS), room = f => (x, y, z) => { const d = f(x, y, z), c = Math.max(3-x, x-12.6, -11.2-z, z+.9, 748-y)+.35*n3(x*.6, y*.6, z*.6); return d > -c ? d : -c; },      // the room is cut free
  lean = f => (x, y, z) => f(x, y, z-.16*(y-735)), surface = room(skin(body, lean(limestone))), plain = room(skin(body, (x, y, z) => 1.1*n3(x*.085, y*.05, z*.085)+.95*facets(x, y, z-.16*(y-735), 3.4, 10, 3.4)));
const PALE = [200, 190, 168], GREY = [160, 154, 141], DARK = [108, 104, 95], OCHRE = [212, 184, 134], GRASS = [150, 134, 82], LEAF = [92, 98, 56];
const SHRUBS = [[466, 192, 2.8], [452, 215, 2], [585, 138, 2.2], [636, 158, 1.5], [672, 160, 1.7], [292, 216, 3.2], [240, 292, 4], [212, 318, 3], [262, 330, 3], [325, 172, 2.2], [345, 252, 1.4], [396, 184, 1.1], [550, 298, 3.2], [578, 312, 2.4], [482, 304, 3], [516, 276, 2.2], [655, 378, 2.1], [668, 400, 1.8], [690, 438, 2.6], [716, 462, 2.6], [738, 484, 2.2], [676, 566, 2.4], [672, 596, 2.2], [620, 498, 1.3], [641, 462, 1.2], [612, 240, 1], [352, 318, 3], [310, 350, 3.4], [430, 350, 2.4], [540, 384, 1.8], [500, 250, 1.6], [760, 520, 1.6], [420, 262, 1.2]];     // bushes on the rock, by their place in photo 013 (its lower two thirds)
const green = (x, y, z) => n3(x*.13+11, y*.10, z*.13)+.5*n3(x*.34, y*.3, z*.34+5);                                     // where soil and bushes hold on
function paint(x, y, z, nx, ny, nz, light) {
  let c = mix(GREY, PALE, .5+.8*n3(x*.09, y*.09, z*.09)+.3*n3(x*.6, y*.4, z*.6)); c = mix(c, DARK, .8*ss(.0, .6, n3(x*.45, y*.07, z*.45)+.25*n3(x*1.3, y*.4, z*1.3)+.25*ny)); if (ny < .35) c = mix(c, OCHRE, .7*ss(.22, .55, n3(x*.12+50, y*.12, z*.12)-.35*ny));
  const g = green(x, y, z); if (ny > .45) c = mix(c, g > .05 ? LEAF : GRASS, ss(.45, .8, ny)*(.55+.45*ss(-.3, .2, g))); return c.map(v => Math.min(255, v*(.50+.62*light)));
}
export function build(k) {
  k.push().move(0, -k.y0, 0); const low = level(k, -60, 55, -45, 45, 2.5), far = k.lod, W = { tint: '#a99c88' }, G = { tint: '#b6ac99' };                                 // from here on y is the height above the sea
  const m = rock(k, far ? plain : surface, [-50, 697, -30], [47, 764, 31], far ? 2.6 : .62, paint, low);
  if (far) plug(k, -70, 70, -70, 70, 10, (x, z) => k.ground(x, z)+(sq(x, z) < 20 ? 0 : 1.4+1.3*n3(x*.11, 5, z*.11)), (x, z, s) => mix(mix([74, 86, 46], [104, 112, 62], .5+.7*n3(x*.12, 1, z*.12)), [168, 158, 136], ss(.75, 1.2, s)*.7), (x, z) => sq(x, z) < 73 && (z < 28 || x < -30));
  // the tower: a square standing on its corner; the north-west wall and the high south corner are what one sees from the meadow
  const A = [-4.6, -1.2], N = [-.1, -7], E = [4.9, -3.6], S = [.3, 2.6];
  ruin(k, N, A, 749, [[0, 756.8], [.4, 757.6], [1.3, 757.8], [1.6, 758.4], [3.2, 759.2], [4.7, 759.5], [5, 760.6], [7.3, 760.7]], 1.3, { ...W, seed: 2, batter: .012, holes: [[5.2, 758, .5, .45], [3.4, 757.7, .45, .4]] });
  ruin(k, A, S, 749, [[0, 760.6], [.9, 760.3], [1.3, 758.8], [3.6, 758], [4, 761.6], [5, 762.8], [6.2, 762.4]], 1.3, { ...W, seed: 3, tint: '#c4b596' });
  ruin(k, S, E, 749.6, [[0, 762.5], [1.3, 762], [1.7, 759.4], [2.6, 756.2], [4, 754], [6.4, 753.4], [8.4, 754.4]], 1.3, { ...W, seed: 4, solid: true }); ruin(k, E, N, 749.6, [[0, 754.4], [1.6, 753.6], [3.4, 754.6], [4.8, 755.4], [6, 756.6]], 1.2, { ...W, seed: 6, solid: true });
  // lower walls on the northern block, with the stumps of two merlons, and a small remnant further down
  ruin(k, [-5.5, -7.7], [-5.2, -14.8], 746, [[0, 752.6], [.6, 752.7], [.8, 753.6], [1.7, 753.6], [1.9, 752.7], [2.7, 752.6], [2.9, 753.6], [3.8, 753.5], [4, 752.6], [5.6, 752.2], [7.1, 751.4]], .9, { ...W, seed: 9, rough: .3 }); ruin(k, [-5.2, -14.8], [1.6, -15.8], 746, [[0, 751.6], [2.2, 752], [4, 751.2], [6.8, 751]], .9, { ...W, seed: 8 });
  ruin(k, [-6.6, -16.6], [-5.4, -18.6], 740, [[0, 744.2], [1.4, 744.8], [2.3, 744]], .8, { ...W, seed: 10 });
  // the roofless room east of the tower (photo 014): thick east wall with a ledge inside, south wall with the doorway
  const x1 = 13.5, z0 = -11.6; ruin(k, [x1, z0], [x1, 0], 746.5, [[0, 752.3], [2, 753], [4.6, 752.8], [7.4, 753.4], [7.7, 754.3], [11.6, 754.6]], 1.3, { ...G, seed: 11, solid: true }); ruin(k, [x1-1.25, z0+.4], [x1-1.25, -1.4], 749, [[0, 751.6], [3, 752.2], [6, 751.9], [9.8, 752.3]], .8, { ...G, seed: 15, solid: true, tint: '#beb4a0' });
  ruin(k, [x1, 0], [1.6, 0], 747, [[0, 754.6], [1.6, 754.8], [1.9, 754], [5.4, 753.8], [8.6, 754], [9.4, 753.3], [11.9, 752.6]], 1.25, { ...G, seed: 12, solid: true, holes: [[7.6, 749.3, 1.3, 2.2, true]] });
  // the wall that closes the gap at the foot, on the south-west
  ruin(k, [-20.6, 20.8], [-21.4, 12.6], 714, [[0, 727.4], [2, 728.2], [4.4, 728], [6, 729], [8.2, 729.6]], 1.5, { ...W, seed: 14, tint: '#cdbd9d', holes: far ? [] : [[4.2, 721.6, .5, .5]] });
  if (!far) {
    barrier(k, m, low); let q = 0; const P = [];
    for (const [u, v, h] of SHRUBS) { const a = (u-480)/2080, b = (384-v)/2080, c = Math.cos(.2356), e = Math.sin(.2356), f = c-b*e, y1 = e+b*c, dx = f*.9962-a*.0872*-1, dz = -f*.0872+a*.9962; let t = 40; while (t < 118 && surface(-104+dx*t, 718.9+y1*t, 8+dz*t) > .12) t += .3; if (t >= 118) continue; const x = -104+dx*t, z = 8+dz*t; P.push([x, z]); shrub(k, x, 718.9+y1*t-h*.45, z, h, 4, .35+.4*rand(u, v)); }                                                                          // bushes on the ledges
    for (let i = 0; i < m.n && q < 170; i += 7) { const x = m.V[i*3], y = m.V[i*3+1], z = m.V[i*3+2], ny = m.N[i*3+1]; if (!m.on(i) || ny < .45 || y < low(x, z)+.3 || y > 756 || green(x, y, z) < .05 || rand(i, 5) < .4 || (x > 2 && x < 12 && z > -12 && z < 0)) continue; if (P.some(p => (p[0]-x)**2+(p[1]-z)**2 < 3)) continue; P.push([x, z]); q++; shrub(k, x, y, z, .8+1.9*rand(i, 6), rand(i, 7) < .85 ? 4 : 5, rand(i, 8)); }
    for (let i = 0; i < 520; i++) { const x = -80+rand(i, 1)*70, z = -30+rand(i, 2)*60, y = low(x, z), d = body(x, y+1, z); if (d < 1.2 || (z > 25 && x > -74) || (x < -58 && z > 14) || rand(i, 3) > .30+.7*ss(-76, -52, x)*(1-.4*ss(4, 14, z))) continue; const left = 1-ss(-4, 6, z), h = 1.8+2.2*rand(i, 4)+left*2.4*rand(i, 9)*ss(-14, -40, x), t = rand(i, 5); k.tree(x, z, h > 3.8 ? t < .5 ? 0 : 3 : t < .75 ? 4 : 3, h, rand(i, 6)); }     // thick scrub on the slope below
    for (let i = 0; i < 420; i++) { const x = -22+rand(i, 11)*76, z = -30+rand(i, 12)*48, y = low(x, z), d = body(x, y+1, z); if (d < 1.1 || (x > 11 && x < 37 && WAY.some((p, j) => j && seg(x, z, WAY[j-1], p) < 1.6)) || (x < 17 && z > -12) || (z > 6 && x < 24) || rand(i, 13) < .2) continue; const h = 1.3+3.4*rand(i, 14)*ss(750, 726, y)+.8*rand(i, 15), t = rand(i, 16); k.tree(x, z, h > 3 ? t < .6 ? 0 : 3 : t < .7 ? 4 : t < .85 ? 5 : 3, h, rand(i, 17)); }     // and on the way up
    for (const [x, z, t, h] of [[5, -7, 4, 1.9], [7.4, -4.4, 4, 2.1], [9.6, -8, 4, 1.8], [4.2, -3.4, 4, 2.4], [10, -3.2, 4, 2.3], [6.4, -10, 5, 1.1], [8.6, -6, 4, 2.4], [6.2, -7.8, 4, 1.9], [10.6, -5.2, 4, 1.7], [8, -2.4, 4, 2.1], [11, -9.6, 5, .9], [4.6, -9.4, 4, 1.6], [3.4, 3.4, 4, 1.8], [-1.6, 6, 4, 1.5], [10, 6, 5, 1], [16.5, -13, 4, 1.7], [19, -2, 4, 2.2], [22, -9, 3, 3], [27, -6, 4, 2.2], [30, -14, 3, 3.6], [-92, 2, 3, 5.2], [-88, -7, 0, 6], [-96, -6, 3, 4.6], [-84, 1, 0, 5]]) k.tree(x, z, t, h);
  }
  k.pop();
}
