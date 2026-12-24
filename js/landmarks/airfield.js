// Shiraki airfield near Zemo Kedi: aircraft shelters with block fronts, steel doors and earth on their backs, the Su-17 wreck, roofless buildings.
// Runway, taxiways and stubs are roads (tools/airfield.py); the earth is ground (mounds).
import { noise3 } from './kit.js';
import { ll, inv, rnd, clamp } from '../geo.js';
import { BASE, SHELTERS } from './airfield_pts.js';
const [X0, Z0] = ll(...BASE), PI = Math.PI, hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i+2), 16)), lerp = (a, b, t) => a.map((e, i) => e+(b[i]-e)*t), dim = (c, f) => c.map(e => Math.min(e*f, 255));
const css = c => '#'+c.map(e => Math.round(clamp(e, 0, 255)).toString(16).padStart(2, '0')).join('');
// mesh with a colour at every point
function skin(k, V, N, C, I) { const g = k.g, o = g.n; V.forEach((v, i) => { const p = k.p(v), n = k.d(N[i]), t = k.uv([p], n)[0], c = C[i]; g.P.push(...p); g.N.push(n[0]*127, n[1]*127, n[2]*127, 0); g.U.push(t[0], t[1]); g.C.push(c[0], c[1], c[2], 255); g.L.push(k.k); }); for (const e of I) g.I.push(o+e); g.n += V.length; }

// ==== shelters. Local frame: x along the front, z out of the door, the earth lies on the -z side =========================
const H = .80, HALF = [12.7, 12.7, 12.2, 10.9, 9.6, 8.3, 7, 5.6, 4.2, 2.8], DOOR = [[.3, 6.5], [1.6, 6.5], [3.5, 5.6], [5.2, 4.2], [6.4, 1.9]];
const doorAt = y => { for (let i = 0; i+1 < DOOR.length; i++) { const [a, b] = DOOR[i], [c, d] = DOOR[i+1]; if (y <= c) return b+(d-b)*clamp((y-a)/(c-a), 0, 1); } return 0; };
const heap = (w, d, h, full) => (u, v, step) => { if (v < (step > 0 ? 1+1.45*step : step < 0 ? -1e9 : 1)) return 0; const t = v < full ? 1 : .5+.5*Math.cos(PI*Math.min((v-full)/(d-full), 1)); return h*t*(.5+.5*Math.cos(PI*Math.min(Math.abs(u)/w, 1))); };
const OCHRE = hex('#d9b874'), RUST = hex('#a97c58'), BROWN = hex('#80664f'), GREEN = hex('#858c62'), DEEP = hex('#69704f'), SAND = hex('#e9d9ac'), PALE = hex('#dfd2b2'), OLIVE = hex('#a7a97d'), LIMEW = hex('#d2cfc4');
const camo = (u, y, s) => { const a = noise3(u*.27+s*7.1, y*.42+s*1.7, s*3.3), b = noise3(u*.45-s*2.7, y*.8, 8.8+s), w = .90+.22*noise3(u*1.7, y*1.1, s+4.4); return dim(y < 1.75 ? b > .12 ? GREEN : RUST : a > -.02 ? OCHRE : a > -.22 ? b > -.05 ? RUST : BROWN : b > 0 ? GREEN : DEEP, w); };
const paint = (u, i, s) => { const a = noise3(u*.21+s*5.3, i*.31, s*1.9), j = rnd(u*10|0, i, s*97|0); return dim(i === 0 ? LIMEW : a > .12 ? lerp(OLIVE, SAND, j*.45) : lerp(SAND, PALE, j), .86+.20*rnd(u*7|0, i+50, s*31|0)); };
const DIGIT = { 1: [[.2, .75], [.55, 1], [.55, 0]], 4: [[.75, 0], [.75, 1], [0, .32], [1, .32]], 3: [[0, 1], [.9, 1], [.4, .58], [.95, .3], [.6, 0], [0, .06]], 9: [[.9, .55], [.1, .55], [.1, 1], [.9, 1], [.9, .4], [.45, 0]] };
function front(k, S, s, b) {                     // the stepped wall of concrete blocks
  const far = k.lod, step = far ? 2.9 : 1.2; k.base(b);
  for (let i = 0; i < 10; i++) {
    const y = b+i*H, w = HALF[i]*S, up = i < 9 ? HALF[i+1]*S : 0, hide = i*H+H < 6.5 ? doorAt(Math.max(i*H+H, .3))-2.4 : 0, n = Math.max(2, Math.round(2*w/step)), L = 2*w/n, cut = [-w]; for (let j = 0; j <= n; j++) { const u = -w+(j+(i&1 ? .5 : 0))*L; if (u > -w+.3 && u < w-.3) cut.push(u); } cut.push(w);
    if (!far) { k.use('conc', '#5f594c', { dirt: false }); k.quad([-w, y, -.06], [w, y, -.06], [w, y+H, -.06], [-w, y+H, -.06], [0, 0, 1]); }
    for (let j = 0; j+1 < cut.length; j++) {
      const u0 = cut[j], u1 = cut[j+1], m = (u0+u1)/2, a = Math.max(Math.abs(u0), Math.abs(u1)); if (a < hide) continue; const q = rnd(j, i, s*53|0), e = far ? 0 : .014, z = far ? 0 : q*.06, open = Math.min(Math.abs(u0), Math.abs(u1)); k.use('conc', css(paint(m, i, s)), { scale: far ? 1 : 1.3 });
      k.box(u0+e, u1-e, y+e-(i ? 0 : .8), y+H-e, -1.15, z, 'b'+(a > up-.1 ? '' : 't')+(j === 0 ? '' : 'w')+(j === cut.length-2 ? '' : 'e')+(far && open < 9 ? 'n' : ''));
    }
  }
  k.base();
}
function door(k, s, b, nums) {
  const far = k.lod, nx = far ? 8 : 36, ny = far ? 5 : 19, V = [], N = [], C = [], I = [], F = .95; k.push().move(0, b, 0); k.use('tin', '#ffffff', { scale: .8 });
  for (let j = 0; j <= ny; j++) { const y = .3+6.1*j/ny, w = doorAt(y); for (let i = 0; i <= nx; i++) { const u = w*(2*i/nx-1); V.push([u, y, F]); N.push([0, 0, 1]); C.push(camo(u, y, s)); if (i && j) { const a = j*(nx+1)+i, c = a-nx-1; I.push(c-1, c, a, c-1, a, a-1); } } } skin(k, V, N, C, I);
  const P = [...DOOR.map(([y, w]) => [w, y]), ...DOOR.slice().reverse().map(([y, w]) => [-w, y])]; k.use('tin', '#80624c'); for (let i = 0; i+1 < P.length; i++) { const [a, y] = P[i], [c, z] = P[i+1]; k.quad([a, y, F], [a, y, .35], [c, z, .35], [c, z, F], [z-y || 0, a > 0 && c > 0 ? a-c : a === -c ? 1 : a-c, 0]); }
  k.use('dark', '#1b1916', { dirt: false }); k.poly(P.map(([u, y]) => [u*.62, y*.93, .02]), [0, 0, 1]); k.quad([-6.3, -.1, .37], [6.3, -.1, .37], [6.3, .3, .37], [-6.3, .3, .37], [0, 0, 1]);
  if (!far) {
    const rib = c => k.use('tin', c, { scale: .8 }); for (const u of [-5.2, -3.9, -2.6, -1.3, 1.3, 2.6, 3.9, 5.2]) { let y = 1.7; while (y < 6.4 && doorAt(y+.05) > Math.abs(u)+.05) y += .05; rib(css(dim(camo(u, 2.6, s), .72))); k.box(u-.03, u+.03, 1.7, y, F-.01, F+.045, 'nb'); }
    for (const y of [1.7, 3.5, 5.2]) { const w = doorAt(y); for (let i = 0; i < 8; i++) { const a = -w+w*i/4, c = a+w/4; rib(css(dim(camo((a+c)/2, y, s), .70))); k.box(a, c, y-.045, y+.045, F-.01, F+.06, 'new'); } }
    k.use('dark', '#14110f', { dirt: false }); k.box(-.035, .035, .3, 6.4, F, F+.012, 'nb'); rib('#7f5e49'); k.box(-.16, -.05, .3, 6.38, F, F+.05, 'n'); k.box(.05, .16, .3, 6.38, F, F+.05, 'n'); k.box(-6.5, 6.5, .22, .42, F-.5, F+.05); }
  for (const c of [-2.3, 3.3]) { const w = .27, a = [[2.35, F], [.5, F], [.28, 3.05], [.78, 3.05]]; k.use('tin', c < 0 ? '#8c6146' : '#7f6a4b', { scale: .8 }); for (const e of [-1, 1]) k.quad(...a.map(([y, z]) => [c+e*w, y, z]), [e, 0, 0]); k.use('tin', '#9b6d4e', { scale: .8 }); k.quad([c-w, 2.35, F], [c+w, 2.35, F], [c+w, .78, 3.05], [c-w, .78, 3.05], [0, 1, 1]); k.quad([c-w, .28, 3.05], [c+w, .28, 3.05], [c+w, .78, 3.05], [c-w, .78, 3.05], [0, 0, 1]);
    if (!far) { k.use('tin', '#4a3228'); for (const z of [1.3, 2.7]) k.push().move(c-.2, .24, z).roll(-90).cyl(.24, .24, 0, .4, 10, 'tb').pop(); k.solid(c-w, c+w, F, 3.05); } }
  if (!far) { for (const u of [-5.3, -.9, .9, 5.2]) { k.use('tin', '#a35f43'); k.box(u-.5, u+.5, .06, .58, .4, F-.04, 'b'); k.use('tin', '#40302a'); for (const e of [-.28, .28]) k.push().move(u+e, .2, .5).tilt(90).cyl(.2, .2, 0, .5, 10, 't').pop(); } k.solid(-6.6, 6.6, 0, F); }
  if (nums && !far) { k.use('plaster', '#f1e8cf', { dirt: false }); nums.forEach(([d, u]) => { const q = DIGIT[d]; const seg = d === 4 ? [[0, 1], [1, 2], [2, 3]] : q.slice(1).map((_, i) => [i, i+1]); for (const [a, c] of seg) k.beam([u+q[a][0]*.26, 1.82+q[a][1]*.46, F+.06], [u+q[c][0]*.26, 1.82+q[c][1]*.46, F+.06], .012, .06); }); }
  k.pop();
}
const big = (k, w, s, nums) => { const S = clamp(w/26, .86, 1.06), g = []; for (let u = -12; u <= 12; u += 4) g.push(k.ground(u*S, .6)); const b = Math.min(...g, k.ground(0, 1.4)+.04); front(k, S, s, b); door(k, s, Math.max(b, k.ground(0, 1.4)-.02), nums); if (!k.lod) k.solid(-HALF[0]*S, HALF[0]*S, -1.15, .1); };
function small(k, s) {                           // bunker with a low door
  const b = Math.min(k.ground(-3.5, .5), k.ground(3.5, .5), k.ground(0, .5)), W = [3.9, 3.9, 3.9, 3.2, 2.4, 1.6]; k.base(b); for (let i = 0; i < 6; i++) { const y = b+i*.58, n = Math.round(W[i]*2/1.2), L = W[i]*2/n; for (let j = 0; j < n; j++) { const u = -W[i]+j*L; if (y < b+2 && Math.max(Math.abs(u), Math.abs(u+L)) < 1.35) continue; k.use('conc', css(paint(u, i+1, s)), { scale: 1.3 }); k.box(u+.012, u+L-.012, y+.012-(i ? 0 : .6), y+.57, -1.1, rnd(j, i, 7)*.05, 'b'); } }
  k.use('tin', '#94543c').box(-1.3, 1.3, b+.05, b+2.15, -.5, -.35, 'n'); k.use('conc', '#b7ab8a').box(-1.6, 1.6, b+2.1, b+2.34, -1.1, .12); if (!k.lod) k.solid(-3.9, 3.9, -1.1, .1); k.base();
}
function earth(k, f, w, d) {                     // light copy of the mound for the distance, a little lower than the real ground
  const nu = 10, nv = 7, V = [], N = [], C = [], I = [], q = (u, v) => f(u, v, -1); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = w*(2*i/nu-1), v = .8+(d-.8)*j/nv, e = .6, n = [-(q(u+e, v)-q(u-e, v))/(2*e), 1, (q(u, v+e)-q(u, v-e))/(2*e)], l = Math.hypot(...n), g = noise3(u*.12, v*.12, 3); V.push([u, k.ground(u, 2)+q(u, v)-.5, -v]); N.push(n.map(a => a/l)); C.push(lerp([140, 131, 92], [112, 116, 74], clamp(.5+g, 0, 1))); if (i && j) { const a = j*(nu+1)+i, c = a-nu-1; I.push(c-1, c, a-1, c, a, a-1); } }
  k.use('plaster', '#ffffff', { dirt: false }); skin(k, V, N, C, I);
}

// ==== roofless buildings: outline from the map ======================================================================
function ruin(k, pts, h, o = {}) {
  let A = 0, best = 0, deg = 0; pts.forEach((a, i) => { const b = pts[(i+1) % pts.length], l = Math.hypot(b[0]-a[0], b[1]-a[1]); A += a[0]*b[1]-b[0]*a[1]; if (l > best) { best = l; deg = Math.atan2(-(b[1]-a[1]), b[0]-a[0])*180/PI; } }); const P = A > 0 ? pts : pts.slice().reverse(), t = deg*PI/180, c = Math.cos(t), s = Math.sin(t), Q = P.map(([x, z]) => [c*x-s*z, s*x+c*z]), far = k.lod;
  k.push().turn(deg); const g = Q.map(q => k.ground(...q)), y0 = Math.min(...g)-.3, f = Math.max(...g)+.12; k.base(Math.min(...g)); k.use('conc', '#a8a08e').prism(Q, y0, f, { sides: true });
  Q.forEach((a, i) => { const b = Q[(i+1) % Q.length], L = Math.hypot(b[0]-a[0], b[1]-a[1]); if (L < .3) return; const n = Math.max(1, Math.round(L/2.2)), seed = (o.seed || 1)*19+i, top = Array.from({ length: n+1 }, (_, j) => [L*j/n, f+h-(rnd(j, seed) < .3 ? .4+.9*rnd(j, seed, 2) : .22*rnd(j, seed, 3))]), holes = [], m = Math.floor((L-.8)/2.7);
    for (let r = 0; r < (o.floors || 1); r++) for (let j = 0; j < m; j++) { const u = L/2+(j-(m-1)/2)*2.7, dr = !r && rnd(j, seed, 9) < .22; holes.push({ u, w: dr ? 1.1 : 1.35, y: f+r*3.4+(dr ? .02 : .95), h: dr ? 2.1 : 1.45, fill: far ? null : 'open', deep: .2 }); }
    k.use(o.tex || 'plaster', o.tint || '#d5c7a3'); k.wall(a, b, y0, f+h, { t: .4, both: true, holes, top, reveal: ['cinder', '#9b917d'], solid: !far }); });
  if (!far) { k.use('rubble', '#a59a86'); for (let i = 0; i < 9; i++) { const a = Q[i % Q.length], b = Q[(i+2) % Q.length], u = .2+.6*rnd(i, 5), x = a[0]+(b[0]-a[0])*u, z = a[1]+(b[1]-a[1])*u, r = .3+.5*rnd(i, 6); k.at(x, f, z, rnd(i, 7)*180, q => q.box(-r, r, -.1, r*.5, -r*.6, r*.6)); } }
  k.base(); k.pop();
}

// ==== the wreck. z = 0 is the open nose, the body runs towards -z ==================================================
function wreck(k) {
  const far = k.lod, g = Math.max(k.ground(0, -2), k.ground(0, -10)), yc = g+2.02, R = [[0, .72], [.5, .76], [.56, .85], [2, .91], [4.5, 1], [7, 1.06], [10, 1.06], [12.6, 1], [13.7, .94]], rad = z => { for (let i = 0; i+1 < R.length; i++) if (z <= R[i+1][0]) return R[i][1]+(R[i+1][1]-R[i][1])*(z-R[i][0])/(R[i+1][0]-R[i][0]); return .86; };
  const PINK = hex('#efd9ca'), SALM = hex('#e0bfae'), CREAM = hex('#efead8'), MOSS = hex('#b3b8a2'), GREY = hex('#cfcec6'), DARK = '#1c1917';
  const tone = (a, z) => { const y = Math.sin(a), n = noise3(z*.55, y*1.4+Math.cos(a), 2.2), m = noise3(z*1.6, a*1.9, 5.1), c = z < .55 ? GREY : y < -.35+.2*n ? CREAM : n > .22 ? MOSS : n < -.25 ? SALM : PINK; return dim(lerp(c, hex('#93806f'), clamp(m*1.3-.5, 0, .5)), .94+.12*noise3(z*3, a*4, 1)); };
  const nz = far ? 10 : 44, na = far ? 8 : 22, V = [], N = [], C = [], I = []; for (let j = 0; j <= nz; j++) { const z = 13.7*j/nz, r = rad(z); for (let i = 0; i <= na; i++) { const a = i/na*2*PI, c = Math.cos(a), s = Math.sin(a); V.push([c*r, yc+s*r, -z]); N.push([c, s, 0]); C.push(tone(a, z)); if (i && j) { const q = j*(na+1)+i, p = q-na-1; I.push(p-1, q-1, p, p, q-1, q); } } }
  k.use('conc', '#ffffff', { dirt: false, scale: .7 }); skin(k, V, N, C, I); const disc = (z, r, n, c) => { k.use('dark', c, { dirt: false }); k.poly(Array.from({ length: 12 }, (_, i) => [Math.cos(i/6*PI)*r, yc+Math.sin(i/6*PI)*r, z]), [0, 0, n]); }; disc(-.45, .7, 1, '#26221f'); disc(-13.62, .92, -1, '#2a2522');
  if (!far) { k.push().move(0, yc, 0).tilt(90).use('tin', '#b9b8b2', { dirt: false }); k.lathe([[.62, -.9], [.66, -.04], [.70, .02], [.74, -.02]], 22); k.lathe([[.755, -.22], [.80, -.20], [.755, -.16]], 22); k.lathe([[.76, -.44], [.81, -.42], [.76, -.38]], 22); k.pop(); }
  // open panels, slits and hatches on the skin: z from the nose, angle (0 = left side of the aircraft, 90 = top), length, height in degrees
  const hole = (z, a, l, h, c = DARK) => { for (const m of [1, -1]) { const P = []; const n = h > 30 ? 3 : 1; for (let i = 0; i <= n; i++) P.push((a-h/2+h*i/n)*PI/180); for (let i = 0; i < n; i++) { const q = (e, w) => { const r = rad(w)+.006, x = m > 0 ? e : PI-e; return [Math.cos(x)*r, yc+Math.sin(x)*r, -w]; }; k.use('dark', c, { dirt: false }); const x = m > 0 ? (P[i]+P[i+1])/2 : PI-(P[i]+P[i+1])/2; k.quad(q(P[i], z), q(P[i], z+l), q(P[i+1], z+l), q(P[i+1], z), [Math.cos(x), Math.sin(x), 0]); } } };
  if (!far) { for (const [z, a, l, h] of [[1.15, 34, .13, 40], [1.62, 28, .15, 58], [1.98, 22, .12, 66], [2.34, 24, .17, 60], [2.75, 18, .12, 52], [3.35, 30, .20, 44], [3.8, 24, .12, 50], [6.6, 40, .8, 24], [7.8, 44, .5, 18], [8.9, 46, .55, 16], [10, 48, .35, 16], [11, 42, .6, 20], [12.2, 30, .35, 22], [12.6, 58, .3, 14], [1.2, -12, .35, 12], [5.8, -24, .5, 14]]) hole(z, a, l, h); hole(5.0, 2, .85, 52, '#565d50'); hole(9.5, 12, 1.1, 16, '#6e7466');
    k.use('dark', DARK, { dirt: false }); k.quad([-.3, yc+1.0, -4.9], [.3, yc+1.0, -4.9], [.3, yc+1.05, -6.3], [-.3, yc+1.05, -6.3], [0, 1, 0]); k.use('tin', '#7b7a70'); for (const e of [-1, 1]) { k.beam([e*.34, yc+.9, -4.7], [e*.2, yc+1.36, -5.0], .06); k.beam([e*.36, yc+.92, -5.3], [e*.2, yc+1.36, -5.0], .06); } k.beam([-.2, yc+1.36, -5.0], [.2, yc+1.36, -5.0], .06); k.box(-.18, .18, yc+.96, yc+1.26, -5.05, -4.72);
    for (const [x, z, y] of [[0, -3.3, .75], [1.95, -10.2, 0], [-1.95, -10.2, 0]]) { k.use('tin', '#6d6a62'); k.tube([[x, g-.1, z], [x, x ? yc-.4 : yc-.7, z+.12]], .075, 8); k.tube([[x, g+.35, z-.05], [x*.75, yc-.45, z+.75]], .04, 6); k.push().move(x-.14, g+.2, z).roll(-90).use('dark', '#2b2723').cyl(.2, .2, 0, .28, 10, 'tb').pop(); } }
  k.use('tin', '#b7a08c', { dirt: false }); k.box(-.26, .26, yc+.85, yc+1.24, -13.2, -7.2, 'b'); if (!far) { k.use('tin', '#8d8b7b'); k.box(-.29, .29, yc+1.1, yc+1.36, -9.4, -8.1, 'b'); k.box(-.2, .2, yc+1.1, yc+1.44, -12.6, -11.4, 'b'); }
  const wing = (m, P, y, d, t, c) => { const q = P.map(([x, z]) => [m*x, z]), Y = x => y-d*Math.abs(x); k.use('tin', c, { dirt: false, scale: .7 }); k.poly(q.map(([x, z]) => [x, Y(x)+t, z]), [0, 1, 0]); k.use('tin', '#cfc8b4', { dirt: false }); k.poly(q.map(([x, z]) => [x, Y(x), z]), [0, -1, 0]); q.forEach((a, i) => { const b = q[(i+1) % q.length], mx = (a[0]+b[0])/2, mz = (a[1]+b[1])/2, cx = q.reduce((s, e) => s+e[0], 0)/q.length, cz = q.reduce((s, e) => s+e[1], 0)/q.length; k.quad([a[0], Y(a[0]), a[1]], [b[0], Y(b[0]), b[1]], [b[0], Y(b[0])+t, b[1]], [a[0], Y(a[0])+t, a[1]], [mx-cx, 0, mz-cz]); }); };
  wing(1, [[.9, -7.7], [4.1, -10.4], [4.0, -11.2], [4.2, -12.0], [.9, -11.5]], yc-.42, .055, .32, '#d6c0aa'); wing(1, [[4.4, -10.9], [7.4, -13.3], [7.6, -14.4], [5.6, -13.4], [4.5, -12.3]], yc-.58, .03, .2, '#cfc8b4'); wing(-1, [[.9, -7.7], [3.6, -10.0], [3.4, -11.6], [.9, -11.5]], yc-.42, .055, .32, '#cbb6a0');
  if (!far) { k.solid(-1.05, 1.05, -13.7, .05); k.solid(.9, 4.1, -12, -8.6); k.solid(-3.5, -.9, -11.6, -8.6); k.solid(4.4, 7.5, -14, -11.4); k.use('tin', '#c9c2b0'); k.at(1.9, g, 2.4, 25, q => q.box(-.4, .4, -.05, .05, -.12, .12)); }
}

// ==== places =======================================================================================================
const G = { nw: [-890, -800], w: [-600, -230], m: [30, 180], e: [850, 650] }, NAME = 'შირაქის სამხედრო აეროდრომი', where = (x, z) => { const [lon, lat] = inv(X0+x, Z0+z); return { lon, lat }; };
const RUIN = { nw: [[[[-783.1, -495.9], [-804.4, -517.6], [-813.4, -508.9], [-792.1, -487.2]], 3.7, { seed: 3, tint: '#cdbd98' }]], w: [[[[-319.6, -238.2], [-320.1, -225.3], [-296.9, -224.4], [-296.6, -230.2], [-301.8, -230.4], [-301.6, -236.2]], 3.6, { seed: 4, tint: '#d8cdb0' }]], m: [[[[-65.4, -93.4], [-57.6, -101.2], [-78.7, -122], [-86.4, -114.3]], 3.6, { seed: 5, tint: '#cfc4a4' }]], e: [] };
const quad = (x, z, a, P) => { const t = a*PI/180, ux = -Math.cos(t), uz = -Math.sin(t); return P.map(([u, v]) => [x+u*ux+v*uz, z+u*uz-v*ux]); };
function group(key) {
  const [gx, gz] = G[key], S = SHELTERS.filter(s => s[0] === key).map((s, i) => { const lo = s[7], w = lo ? 8.5 : 17*clamp(s[4]/26, .86, 1.06), d = lo ? 20 : s[5]+3; return { x: s[1]-gx, z: s[2]-gz, a: s[3], w, d, W: s[4], lo, s: 1.3+i*1.37+key.charCodeAt(0)*.11, f: lo ? heap(w, d, 3.1, 7) : heap(w, d, 6.9, 12), nums: key === 'w' && Math.abs(s[1]+687) < 9 ? [[1, -1.5], [4, -1.14], [3, 1.0], [9, 1.36]] : null }; });
  return { meta: { ka: NAME, ...where(gx, gz), r: Math.max(...S.map(s => Math.hypot(s.x, s.z)))+45, gone: RUIN[key].map(([p]) => p.map(([x, z]) => [x-gx, z-gz])).map(p => { const cx = p.reduce((s, e) => s+e[0], 0)/p.length, cz = p.reduce((s, e) => s+e[1], 0)/p.length; return [cx, cz, 9]; }), clear: [...S.map(s => quad(s.x, s.z, s.a, [[-10, -30], [10, -30], [10, 0], [-10, 0]])), ...RUIN[key].map(([p]) => [p.reduce((s, e) => s+e[0], 0)/p.length-gx, p.reduce((s, e) => s+e[1], 0)/p.length-gz, 34]), ...S.map(s => quad(s.x, s.z, s.a, [[-s.w-2, -7], [s.w+2, -7], [s.w+2, s.d+3], [-s.w-2, s.d+3]])), ...RUIN[key].map(([p]) => p.map(([x, z]) => [x-gx, z-gz]))], lawn: [...S.map(s => quad(s.x, s.z, s.a, [[-10, -30], [10, -30], [10, 0], [-10, 0]])), ...RUIN[key].map(([p]) => [p.reduce((s, e) => s+e[0], 0)/p.length-gx, p.reduce((s, e) => s+e[1], 0)/p.length-gz, 34]), ...S.map(s => quad(s.x, s.z, s.a, [[-s.w-2, -7], [s.w+2, -7], [s.w+2, s.d+3], [-s.w-2, s.d+3]]))], far: 5000,
    note: key === 'w' || key === 'nw' ? 'Real: airfield, taxiway stubs (map), look of the shelters and the door with 14 and 39 (photo 174). Estimated: these shelters are not outlined on the map and stand at the ends of the stubs; heights, camouflage.' : 'Real: airfield, place, size and direction of the shelters (map outlines), their look (photos 174, 178). Estimated: heights, camouflage pattern.' },
    mounds: S.map(s => ({ x: s.x, z: s.z, a: s.a, w: s.w, d: s.d, f: s.f })),
    build(k) { for (const s of S) k.at(s.x, 0, s.z, 180-s.a, q => { s.lo ? small(q, s.s) : big(q, s.W, s.s, s.nums); if (q.lod) earth(q, s.f, s.w, s.d); }); for (const [p, h, o] of RUIN[key]) ruin(k, p.map(([x, z]) => [x-gx, z-gz]), h, o); } };
}
const BASE_RUINS = [[[-560.1, -637.8], [-572.5, -635.3], [-571.2, -628.6], [-558.8, -631]], [[-506.3, -701.7], [-508.4, -692.4], [-501.6, -690.9], [-499.5, -700.1]], [[-499.5, -604.5], [-503, -612.6], [-511.4, -609.1], [-507.9, -600.9]], [[-448.4, -740.1], [-439.9, -737.5], [-437.4, -745.9], [-445.8, -748.5]], [[-532.6, -592], [-529.3, -590.9], [-526.9, -597.7], [-530.2, -598.9]]];
const PX = -713.4, PZ = -735.9;                   // nose of the wreck
const plane = {
  meta: { ka: 'შირაქის აეროდრომი: სუ-17', ...where(PX, PZ), r: 300, near: 300, far: 3500, gone: [[56.5, 11.5, 9], [16, 47, 14], ...BASE_RUINS.map(p => [p[0][0]-PX, p[0][1]-PZ, 12])], clear: [[16, 26, 80], ...BASE_RUINS.map(p => [p[0][0]-PX, p[0][1]-PZ, 26])], lawn: [[16, 26, 80], ...BASE_RUINS.map(p => [p[0][0]-PX, p[0][1]-PZ, 26])], note: 'Real: the abandoned Su-17 fuselage, its place, direction and colours, and the ruins behind it (photo 173, map outlines). Estimated: details of the skin, heights of the ruins, state of the five smaller buildings to the east.' },
  build(k) { k.at(0, 0, 0, 180-32.5, wreck); if (!k.lod) for (const [x, z, t, h] of [[25.7, 10.1, 0, 4.6], [18.4, 21.2, 0, 6], [15, 28.5, 0, 6.4], [30, 31, 0, 5.2], [21.4, 15.9, 4, 2.4], [23.5, 13.6, 4, 2], [27.2, 18, 4, 2.2], [36, .4, 4, 3.4], [39, 3, 4, 2.6], [-4, 58, 0, 5]]) k.tree(x, z, t, h); const o = p => p.map(([x, z]) => [x-PX, z-PZ]); ruin(k, o([[-692.2, -694.9], [-697.9, -700], [-709.1, -687.7], [-698.4, -678.2]]), 7.4, { seed: 7, floors: 2, tex: 'cinder', tint: '#a3957f' }); ruin(k, o([[-649.3, -724.4], [-658.4, -732.6], [-665.7, -724.6], [-656.6, -716.4]]), 3.4, { seed: 8, tint: '#e0cf9f' }); BASE_RUINS.forEach((p, i) => ruin(k, o(p), 3.1+.3*(i%2), { seed: 11+i, tint: ['#d6cba9', '#cbbf9f', '#dccfa8'][i % 3], tex: i === 3 ? 'cinder' : 'plaster' })); },
};
export const places = [...Object.keys(G).map(group), plane];
