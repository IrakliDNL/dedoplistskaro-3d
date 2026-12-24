// Mount Elia with Saint Elias' monastery built against the rock, and its twin peak Nikoratsikhe.
// Real: church and bell tower outlines, paths, summits, heights of the peaks from the map; shapes and colours from photos 099 (south side),
// 100 (both peaks from the east), 016 (bell tower from above), 000 and 004 (from the town). Estimated: north sides, doors, the shed's back.
import { ss } from '../geo.js';
import { n3, block, union, facets, skin, level, rock, shrub, barrier, plug, mix, rand, crack, boulder, scree } from './castle.js';

const F = 937, cap = (x, a, b) => x < a ? a : x > b ? b : x, step = (P, v) => { let i = 0; while (i+2 < P.length && v > P[i+1][0]) i++; const [a, p] = P[i], [b, q] = P[i+1]; return p+(q-p)*cap((v-a)/(b-a), 0, 1); };
const away = (x, z, L) => { let m = 1e9; for (let i = 1; i < L.length; i++) { const [a, b] = L[i-1], u = L[i][0]-a, v = L[i][1]-b, t = cap(((x-a)*u+(z-b)*v)/(u*u+v*v), 0, 1); m = Math.min(m, Math.hypot(x-a-u*t, z-b-v*t)); } return m; };
const STAIR = [[-19, 35], [-20, 33], [-17, 29], [-18, 27], [-21, 25], [-18, 23], [-17, 18], [-12, 11], [-8, 9], [-7, 6.6], [-7, 3.4]], UP = [[-7, 3], [-14, 0], [-14, -2], [-7, -4], [-5, -9]], FOOT = [[34, -43], [33, -33], [30, -10], [28, 0], [22, 13], [16, 21], [4, 25], [-7, 28], [-12, 31], [-19, 35]], TOP = [[-31, 3], [-24, -5], [-20, -11], [-13, -30], [-12, -38]];

// ---- Mount Elia -----------------------------------------------------------------------------------------------------------------------
// Heights were read off photo 099 (camera 202 m south-west below the church) and set level with photo 100, where the summit is 26 m above the church.
const foot = x => step([[-88, 34], [-75, 33], [-56, 30], [-39, 32], [-28, 24], [-18, 14], [-14.5, 5], [-13, -4], [3, -4], [8, -9]], x), under = x => step([[-88, 911], [-75, 911], [-56, 914], [-39, 916], [-28, 923], [-18, 931], [-12, 937], [4, 937], [8, 936]], x);
const EDGE = [[-86, 923], [-75, 929.5], [-66, 935], [-57.2, 940], [-53.2, 944.3], [-49.2, 946.4], [-46.4, 944.6], [-44.3, 946.4], [-40.6, 951], [-37.9, 954], [-34.7, 956.3], [-31.1, 956.4], [-26.5, 953.9], [-20.8, 950], [-15, 950.4]];      // skyline of the photo where the rock face meets the top (z = 8)
const WALL = [[8, -8], [11.4, -10.4], [15.2, -13.4], [18.6, -15.4], [22.8, -16.2], [25, -18.8], [27.4, -15.6], [34.6, -17.8]];      // outer edge of the stairs: behind the white walls the slope drops away
function apron(x, z) {                           // ground at the foot of the rock: ledge with the church, stairs, stony meadow
  let a = step([[4, 937], [9, 935], [19, 929.5], [28, 922], [35, 918], [50, 910], [65, 903.5], [80, 897], [95, 892]], z); if (x > 5) a -= 11*ss(5.5, 12, x)*ss(32, 12, z); if (x < -20) a -= ss(-20, -42, x)*4.2; a -= 4.5*ss(-2, 9, x)*ss(6, 16, z)*ss(74, 56, z); a -= 4.2*ss(.3, 3.4, x-step(WALL, z))*ss(9.2, 12.5, z)*ss(34, 24, z); return a+.5*n3(x*.11, 3, z*.11)*ss(30, 40, z);
}
// where bare rock stands out of the ground, 0..1
function bare(x, z) {
  const fz = x > -20 && x < -8 ? step([[-20, 15.6], [-14, 10.5], [-10.4, 8], [-9, 0], [-8, -4]], x) : foot(x), n = n3(x*.07+4, 2, z*.07)+.5*n3(x*.19, 6, z*.19); let m = 0;
  if (x < -8) m = ss(fz+1.5, fz-2, z)*ss(-79, -70, x+4*n)*(z > -4 ? 1 : .35+.65*ss(-20, -4, z)+(.6*n-.15)*ss(-4, -14, z))*ss(-52, -34, z);
  if (x > -10) m = Math.max(m, ss(-6, 2, x)*ss(32, 18, x)*ss(-64, -52, z)*ss(-5, -11, z)*(.75+.55*n), ss(5, 8, x)*ss(16, 11, x)*ss(-10, -3, z)*ss(22, 13, z)*(.85+.3*n));
  m = Math.max(m, ss(.1, 1.1, x-step(WALL, z))*ss(9, 5, x)*ss(9, 11.5, z)*ss(29, 21, z)*(.78+.36*n)); const p = Math.min(x > step(WALL, z)+.2 && z > 10.5 ? 9 : away(x, z, STAIR), away(x, z, FOOT), away(x, z, TOP)); return cap(m, 0, 1)*ss(1.1, 2.4, p)*((x > -9.6 && x < 7 && z > -5 && z < 8) ? 0 : 1);
}
const h0 = z => 935.5+(9.5-z)*.95;               // rough slope between the stairs and the cave
export function terrainElia(x, z, h) {
  const w = 1-ss(66, 93, Math.hypot(x+3, z)); if (w <= 0) return h; const fz = foot(x); let t;
  if (z > fz) { t = apron(x, z); if (x > 8) t = Math.min(t, h+3); if (x < -8.5 && x > -20 && z < 12) t = Math.max(t, 935.5+Math.max(0, 9.5-z)*.95*ss(-8.5, -11.5, x)); }
  else {
    const e = step(EDGE, x), u = under(x), top = z > 8 ? e+.3*(8-z) : cap(h, e+.12*(8-z), e+.4*(8-z)), v = fz > 9 ? cap((fz-z)/(fz-8), 0, 1) : 1; t = z > 8 ? Math.min(top, u+(e-u)*(.35*v+.65*v*v)) : top; if (x < -72) t += (h-t)*ss(-72, -88, x); if (z < -24) t += (h-t)*ss(-24, -40, z);
    const q = ss(-20, -15, x)*ss(9, 5, x); t += (Math.min(h, 938)+(h-Math.min(h, 938))*ss(-15, -25, z)-t)*q; if (x < -8.5 && x > -22 && z > -5 && z < 10) t = Math.max(t, h0(z)-9*(1-ss(-8.5, -11.5, x)*ss(-22, -17, x))); if (x > 5) t += (h-t)*ss(5, 10, x);
    if (x < -42 && z > -10) t -= 2.6*Math.exp(-(((x-notch(t))/2.4)**2))*ss(-10, 0, z);
  }
  return h+(t-2*bare(x, z)*(z > fz ? .6 : 1)-h)*w;
}
const CRAG = [
  // the big south face with its summit, the left peak, ribs at the foot
  block(-39.8, 3, 5, 8, 0, 953.4, { lean: .30, cut: [-.95, .3], seed: 61, n: 9 }), block(-32, 2.5, 4.6, 8, -8, 958, { lean: .34, cut: [.02, .3], seed: 62, n: 9 }), block(-25.4, 1.5, 4.2, 8, 0, 955.4, { lean: .32, cut: [.62, .3], seed: 63, n: 9 }), block(-20.4, -1, 3.4, 8, 0, 952.6, { lean: .24, cut: [.05, .3], seed: 71 }), block(-50, 5, 2.8, 7, 8, 947.4, { lean: .30, cut: [-.28, .3], seed: 64 }), block(-56, 4, 4, 7, 0, 943, { lean: .34, cut: [-.9, .3], seed: 65 }), block(-64, 5, 3.6, 8, 0, 938, { lean: .36, cut: [-.7, .3], seed: 73 }), block(-71, 8, 3, 6, 0, 932.6, { lean: .4, cut: [-.6, .4], seed: 74 }),
  block(-42.5, 20, 2.6, 5, 0, 935, { lean: .30, cut: [-.35, .6], seed: 66 }), block(-34, 17, 3.4, 4.6, 0, 941, { lean: .34, cut: [.15, .8], seed: 67 }), block(-54, 22, 2.8, 4.4, 0, 929, { lean: .3, cut: [-.2, .7], seed: 68 }), block(-25, 11, 3, 4, 0, 942, { lean: .32, cut: [.45, .7], seed: 69 }), block(-38.4, 27, 2.6, 3, 0, 924.5, { lean: .35, cut: [.2, .7], seed: 70 }),
  // overhang with the cave, the ochre rocks under it
  block(-9.4, -14.6, 8.4, 7.8, 0, 958.9, { lean: .02, cut: [.05, .02], seed: 51, n: 10 }), block(-2.9, -13, 4.4, 7.7, 0, 957.4, { lean: -.05, cut: [.34, .02], seed: 52, n: 9 }), block(1.8, -13.6, 3.4, 6, 0, 953.8, { lean: .22, cut: [1.0, .05], seed: 53 }), block(-17, -8, 4, 8, 0, 957, { lean: .16, cut: [.0, .28], seed: 54 }), block(-13.8, -4.4, 2.2, 3, 0, 949.8, { lean: .3, cut: [.15, .25], seed: 58 }), block(-7.4, -5.2, 2.6, 2.2, 0, 947.4, { lean: .28, cut: [.05, .2], seed: 59 }),
  // rocks that carry the church
  block(6.9, 2.4, 2.4, 4, 0, 936.4, { lean: .32, cut: [.5, .2], seed: 55 }), block(-1.4, 8.6, 3.0, 1.6, 0, 935.6, { lean: .35, cut: [.1, .5], seed: 56 }), block(4.2, 9.2, 2.6, 2.2, 0, 931.6, { lean: .45, cut: [.5, .5], seed: 57 }), block(8.6, 9, 2, 3.2, 0, 929.4, { lean: .4, cut: [.7, .4], seed: 60 }),
];
const cragBody = union(CRAG, .5), dig = (x, y, z) => { const a = (x+7.9)/5.7, b = (y-951.3+(x+8)*.19)/1.95, c = (z+6)/4.9; return (Math.sqrt(a*a+b*b+c*c)-1)*1.95; };      // the wide cave under the overhang
const fan = (x, y) => { const u = 24*Math.tanh((x+36)/24), v = 978-y; return [Math.atan2(u, v)*36, Math.hypot(u, v)]; };      // the slabs of the face spread out from above the summit
const PALE = [186, 182, 169], GREY = [134, 132, 124], DARK = [74, 72, 66], RUST = [186, 128, 66], GRASS = [128, 120, 74], LEAF = [82, 88, 50], BRUSH = [96, 90, 62], notch = y => -46.4-(944.6-y)*.33;
const EARTH = [150, 142, 116], OLIVE = [122, 119, 82];   // the game's own slope colours, for the light models
const hill = (k, R) => (x, z) => k.ground(x, z)-16*ss(R*.78, R*1.02, Math.hypot(x, z)), grassy = (x, z, s) => mix(mix(OLIVE, EARTH, .5+.8*n3(x*.05, 1, z*.05)+.5*ss(.4, .8, s)), [138, 135, 125], ss(.85, 1.2, s)*.7);      // light models: the hill dives into the slope at its edge
const moss = (x, y, z) => n3(x*.12+21, y*.10, z*.12)+.5*n3(x*.33, y*.3, z*.33+5);
const slabs = (x, y, z) => {                      // how the weather has broken the face: big and small flat pieces, steep joints along the slabs, some slanting ledges
  const [a, r] = fan(x, y); return .9*n3(x*.07, y*.055, z*.07)+1.75*facets(a, r, z, 4.4, 6.5, 4.4)+.85*facets(a+5, r+9, z+2, 2.1, 3, 2.1)+.22*facets(x+3, y, z, 1.2, 1.6, 1.2)+.55*crack(n3(a*.15, r*.022, z*.11), .08)+.4*crack(n3(x*.08+9, (y+.4*x)*.17, z*.08), .07);
};
export const metaElia = { ka: 'ელიას მთა', lon: 46.1090, lat: 41.4417, r: 95, near: 420, far: 14000, gone: [[0, 3, 13]], clear: [[[-70, 6], [-60, -16], [-30, -20], [-24, -48], [4, -50], [16, -40], [18, 0], [18, 40], [6, 58], [-30, 58], [-56, 46], [-72, 40]]], note: 'Church, bell tower, stairs, overhang and south face follow photo 099 and the map; north side, doors and the big cross are estimated.' };
export function buildElia(k) {
  k.push().move(0, -k.y0, 0); const far = k.lod, low = level(k, -86, 36, -66, 92, 1.5);
  const O = new Map(), amp = (x, z) => { const s = far ? 3 : 1.5, i = Math.floor(x/s), j = Math.floor(z/s), g = (a, b) => { const q = a*4096+b; let v = O.get(q); if (v === undefined) O.set(q, v = -1.7+4.3*bare(a*s, b*s)); return v; }, u = x/s-i, v = z/s-j; return (g(i, j)*(1-u)+g(i+1, j)*u)*(1-v)+(g(i, j+1)*(1-u)+g(i+1, j+1)*u)*v; };
  const bark = far ? (x, y, z) => { const [a, r] = fan(x, y); return .9*n3(x*.085, y*.05, z*.085)+1.1*facets(a, r, z, 3.4, 8, 3.4); } : slabs, body = (x, y, z) => Math.min((y-low(x, z)-amp(x, z))*.66, cragBody(x, y, z)), f0 = skin(body, bark, 3.4);
  const f = (x, y, z) => {
    let d = f0(x, y, z); if (x < -42 && y < 947 && z > -2) d += 2.3*Math.exp(-(((x-notch(y))/1.6)**2)); if (x > -15 && x < 0 && y > 946 && y < 956 && z > -12) d = Math.max(d, -dig(x, y, z)+(far ? 0 : .45*n3(x*.5, y*.5, z*.5)));
    if (x > -24 && x < -5.5 && z > 5 && z < 37) { const g = y-low(x, z); if (g > -.6 && g < 2.8) d = Math.max(d, 1.25-away(x, z, STAIR)); if (x > -12) d = Math.max(d, 2.1-Math.hypot(x+8.2, z-8.6)); }
    const u = (x+.2)*.927-(z-.3)*.375, v = (x+.2)*.375+(z-.3)*.927, c = Math.max(Math.abs(u)-6.2, Math.abs(v)-3.3, F-1.5-y), w = Math.max(Math.abs(x+7.6)-1.7, Math.abs(z-1.5)-3.6, F-.3-y, y-F-3.2); return Math.max(d, -c, -w);
  };
  const paint = (x, y, z, nx, ny, nz, light) => {
    const [a, r] = fan(x, y); let c = mix(GREY, PALE, .35+.9*n3(a*.10, r*.06, z*.09)+.5*n3(a*.55, r*.3, z*.6)); c = mix(c, DARK, .9*ss(.0, .55, n3(a*.5, r*.07, z*.45)+.3*n3(a*1.4, r*.4, z*1.3)+.15*ny));
    const o = Math.exp(-((x+13.8)**2/9+(y-948.6)**2/8+(z+2)**2/26))+Math.exp(-((x+7.4)**2/9+(y-946.6)**2/4+(z+3)**2/20))+.45*Math.exp(-((x+19)**2/6+(y-942)**2/8))+.4*Math.exp(-((x+35)**2/14+(y-941)**2/10)); c = mix(c, RUST, cap(o*1.5+.6*n3(x*.5, y*.5, z*.5)*o, 0, .9)); const g = moss(x, y, z), low1 = ss(940, 922, y)*ss(-45, -30, x);
    c = mix(c, BRUSH, .8*ss(.1-.45*low1, .5-.3*low1, g+.25*n3(x*.9, y*.9, z*.9))*ss(-.1, .25, ny)); if (ny > .5) c = mix(c, g > .1 ? LEAF : GRASS, ss(.5, .85, ny)*(.45+.45*ss(-.2, .3, g))); if (x > -15 && x < 0 && y > 946 && y < 955) c = mix(c, [40, 38, 36], .85*ss(.9, -.1, dig(x, y, z))*ss(-2.4, -5.5, z)); const l = .27+.86*light**1.25; return c.map(v => Math.min(255, v*l));
  };
  const m = rock(k, f, [-80, 902, -62], [30, 966, 36], far ? 3.9 : .66, paint, low, 'rock', far ? 6 : .5, .75);
  if (far) plug(k, -92, 92, -92, 92, 11.5, hill(k, 95), grassy, (x, z) => Math.hypot(x, z) < 96, 14);
  church(k); steps(k, low);
  if (!far) {
    barrier(k, m, low); const P = []; let q = 0;
    for (let i = 0; i < m.n && q < 330; i += 3) { if (!m.on(i)) continue; const x = m.V[i*3], y = m.V[i*3+1], z = m.V[i*3+2], ny = m.N[i*3+1], g = moss(x, y, z), gully = x < -42 && Math.abs(x-notch(y)) < 2; if ((ny < .3 && !gully) || y < low(x, z)-.1 || (x > -12 && x < 8 && z > -9 && z < 8) || (!gully && g < .15-.5*ss(940, 922, y)*ss(-45, -30, x)) || rand(i, 5) < .5 || P.some(p => (p[0]-x)**2+(p[1]-z)**2 < 2.6)) continue; P.push([x, z]); q++; shrub(k, x, y, z, .55+1.5*rand(i, 6)**1.5+(gully ? .8 : 0), rand(i, 7) < .45 ? 4 : 5, .2+.5*rand(i, 8)); }
    for (const [x, z, h, t] of [[-29, 35, 3, 4], [-27, 36, 2.6, 4], [-31, 37, 2.8, 4], [-12.6, 21, 2.2, 4], [-11, 23, 2, 4], [-38, 40, 3.4, 3], [-44, 39, 3.6, 3], [-52, 38, 3.4, 5], [-57, 36, 4, 3], [-14, 60, 3.8, 0], [-2, 66, 4, 3], [6, 62, 3.6, 0], [-26, 64, 4.2, 0], [-40, 60, 3.6, 3], [22, 34, 3.6, 0], [9, 19, 1.8, 4], [13, 16, 2, 4], [15, 9, 2.2, 4]]) k.tree(x, z, t, h, rand(x*10|0, z*10|0));
    for (let i = 0; i < 70; i++) { const x = -62+rand(i, 21)*86, z = 34+rand(i, 22)*50; if (Math.min(away(x, z, FOOT), away(x, z, STAIR)) < 2.4 || (x > -18 && x < -3 && z > 28 && z < 39)) continue; k.tree(x, z, rand(i, 23) < .4 ? 4 : 5, .6+1.3*rand(i, 24), rand(i, 25)); }
    // boulders and small white stones on the meadow, bedrock further down (photo 099)
    const clear = (x, z, d) => Math.min(away(x, z, FOOT), away(x, z, STAIR)) > d && !(x > -17 && x < -2 && z > 29 && z < 39);
    for (let i = 0; i < 74; i++) { const x = -52+rand(i, 61)*74, z = 28+rand(i, 62)**.8*60, r = .28+1.25*rand(i, 63)**3+(z > 62 ? .5*rand(i, 64) : 0); if (clear(x, z, r+1.5) && low(x, z) > 880) boulder(k, x, Math.min(low(x-r, z), low(x+r, z), low(x, z+r), low(x, z-r))+r*.12, z, r, i, [168, 165, 154], { flat: .8 }); }
    scree(k, 260, i => { const x = -30+rand(i, 71)*52, z = 22+rand(i, 72)*36; return clear(x, z, 1.1) && [x, z, .07+.17*rand(i, 73)**2]; }, low, [206, 202, 190]);
  }
  // the big iron cross on the summit
  const cy = k.ground(-15, -43); k.use('rubble', '#cfc8b8', { dirt: false }).box(-16, -14, cy-1, cy+.5, -44, -42); k.use('conc', '#c2bcae', { dirt: false }).box(-15.6, -14.4, cy+.4, cy+1.5, -43.6, -42.4); k.use('iron', '#5b5550', { dirt: false }); k.at(-15, cy+1.5, -43, 14, () => { k.box(-.2, .2, 0, 10, -.2, .2); k.box(-2.3, 2.3, 6.9, 7.28, -.18, .18); });
  k.pop();
}
function church(k) {
  const far = k.lod, white = ['conc', '#fffdf4', { dirt: false }], old = ['rubble', '#e2d3b2', { dirt: false, scale: 1.3 }], tile = ['clay', '#a0664f', { dirt: false }], H = 7.1, R = 9.6, X = 5.3, Z = 2.5;
  k.at(-.2, F, .3, 22, () => {
    // foundations of older stonework that grow out of the rock, then the limewashed walls
    k.use(...old); k.box(-X, X, -4, .9, -Z, Z, 'tb'); k.use(...white); const slit = (u, y) => ({ u, w: .3, y, h: 1.35, arch: 1, deep: .35, fill: 'glass', tint: '#1d1a18' });
    k.wall([X, Z], [-X, Z], .9, H, { t: .6 }); k.wall([-X, Z], [-X, -Z], .9, H, { t: .6, holes: [slit(2.5, 4), { u: 2.5, w: 1, y: .95, h: 2, arch: .5, deep: .4, fill: 'dWood', tint: '#7a5a40' }], top: [[0, H], [2.5, R], [5, H]] }); k.wall([-X, -Z], [X, -Z], .9, H, { t: .6 }); k.wall([X, -Z], [X, Z], .9, H, { t: .6, top: [[0, H], [2.5, R], [5, H]] });
    k.use(...tile); k.gable(-X, X, -Z, Z, H, R-H, { over: .3, verge: .22, thick: .16, under: ['plaster', '#d9d0c0'] }); if (!far) for (let x = -X-.1; x < X; x += .42) k.beam([x, R+.06, 0], [x+.40, R+.09, 0], .26, .16);
    // the round south apse, set towards the west, and the small east apse behind
    for (const [cx, cz, r, a0, a1, y1, y2] of [[-1.3, Z-.35, 3.2, -90, 90, 4.4, 5.7], [X-.2, 0, 1.75, 0, 180, 6.1, 7.2]]) k.at(cx, 0, cz, a0 < 0 ? -90 : -90, () => {
      const t0 = a0 < 0 ? -90 : 0, t1 = t0+180; k.use(...old); k.lathe([[r+.12, -4.6], [r+.05, a0 < 0 ? 1.6 : 1]], 22, { a0: t0, a1: t1 }); k.use(...white); k.lathe([[r, a0 < 0 ? 1.5 : .9], [r, y1]], 22, { a0: t0, a1: t1 }); k.lathe([[r, y1], [r+.14, y1+.06], [r+.14, y1+.16]], 22, { a0: t0, a1: t1 }); k.use(...tile); k.lathe([[r+.3, y1+.12], [.05, y2]], 22, { a0: t0, a1: t1 }); k.lathe([[r+.14, y1+.05], [r+.3, y1+.12]], 22, { a0: t0, a1: t1 });
      if (!far && a0 < 0) { k.use('plaster', '#1d1a18', { dirt: false }); const a = 24*Math.PI/180, e = r+.012, q = (t, y) => [Math.cos(t)*e, y, -Math.sin(t)*e]; k.poly([q(a-.05, 2.1), q(a+.05, 2.1), q(a+.05, 3.35), q(a, 3.48), q(a-.05, 3.35)], [Math.cos(a), 0, -Math.sin(a)]); }
    });
    if (!far) { k.use('iron', '#2d2b2a', { dirt: false }); k.at(3.4, R+.05, 0, 0, () => { k.box(-.04, .04, 0, 1.25, -.04, .04); k.box(-.04, .04, .78, .86, -.36, .36); k.box(-.04, .04, 1.02, 1.08, -.16, .16); }); }
    if (!far) { k.use('conc', '#d6cebd', { dirt: false }); for (let i = 0; i < 6; i++) k.box(-X-.3-.29*i, -X-.29*i, -1.2, .95-.158*i, -.85, .85, 'b'); }
    k.solid(-X, X, -Z, Z); k.solid(-4.3, 1.7, Z, Z+3); k.solid(X, X+1.6, -1.6, 1.6);
  });
  // bell tower over the stairs: arched passage below, open bell floor, gabled tile roof, golden cross on the south gable
  const B = F-2; k.at(-7.5, B, 7.7, -30, () => {
    const s = 1.35, E = 5.2, A = 6.4, st = ['rubble', '#f6efdf', { dirt: false, scale: 1.3 }], bell = { u: 1.35, w: .6, y: 3.5, h: 1.4, arch: 1, fill: 'open' }, gate = { u: 1.35, w: 1.05, y: -.05, h: 2.25, arch: 1, fill: 'open' }; k.use(...st);
    const Q = [[s, s], [-s, s], [-s, -s], [s, -s]], tt = [[0, E], [1.35, A], [2.7, E]], n = s-.42;
    for (let i = 0; i < 4; i++) k.wall(Q[i], Q[(i+1)%4], -1.5, E, { t: .42, holes: i % 2 ? [bell] : [gate, bell], ...(i % 2 ? {} : { top: tt }), solid: false }); k.use('rubble', '#6e685c', { dirt: false, scale: 1.3 }); for (let i = 0; i < 4; i++) k.wall(Q[(i+1)%4].map(v => v/s*n), Q[i].map(v => v/s*n), -1.5, E+.3, { holes: (i % 2 ? [bell] : [gate, bell]).map(h => ({ ...h, u: n, deep: 0 })), solid: false });
    k.solid(-s, -.55, -s, s); k.solid(.55, s, -s, s);
    k.use('wood', '#8c7a64', { dirt: false }).box(-s+.3, s-.3, 2.85, 3, -s+.3, s-.3); k.use(...tile); k.push().turn(90); k.gable(-s, s, -s, s, E, A-E, { over: .22, verge: .2, thick: .12, under: ['wood', '#8c7a64'] }); k.pop();
    if (!far) { k.use('tin', '#a07a34', { dirt: false }); k.lathe([[.30, 3.75], [.24, 3.86], [.17, 4.2], [.09, 4.36], [0, 4.4]], 14); k.use('wood', '#6d5b48', { dirt: false }).beam([-s+.3, 4.45, 0], [s-.3, 4.45, 0], .12, .14); k.use('conc', '#a8a49a', { dirt: false }).box(-.16, .16, A-.02, A+.16, s-.2, s+.12); k.use('tin', '#e0b24a', { dirt: false }); k.at(0, A+.16, s-.05, 0, () => { k.ball(0, .13, 0, .12); k.box(-.035, .035, .2, .95, -.035, .035); k.box(-.27, .27, .56, .63, -.035, .035); k.box(-.13, .13, .77, .82, -.03, .03); for (const [x, y] of [[-.27, .595], [.27, .595], [0, .95]]) k.ball(x, y, 0, .06); }); }
  });
  // the small room between tower and church
  k.at(-4.9, B, 5.6, -30, () => { k.use('rubble', '#f4eddd', { dirt: false, scale: 1.3 }); k.wall([1.7, 1.5], [-1.5, 1.5], -2.2, 4, { t: .4, holes: [{ u: 1.5, w: .62, y: 2.35, h: .62, arch: 1, deep: .25, fill: 'glass', tint: '#22201e' }] }); k.wall([1.7, -1.4], [1.7, 1.5], -2.2, 4, { t: .4 }); k.wall([-1.5, 1.5], [-1.5, -1.4], -2.2, 3.4, { t: .4 }); k.use(...tile); k.quad([-1.6, 3.6, 1.75], [1.9, 4.35, 1.75], [1.9, 4.6, -1.5], [-1.6, 3.85, -1.5], [0, 1, 0]); k.quad([-1.6, 3.48, 1.75], [1.9, 4.23, 1.75], [1.9, 4.35, 1.75], [-1.6, 3.6, 1.75], [0, 0, 1]); });
}
function steps(k, low) {
  const far = k.lod, lime = ['rubble', '#fbf5e6', { dirt: false, scale: 1.2 }], B = F-2;
  // round bastion under the tower
  k.at(-8.7, B, 10.1, 0, () => { k.use(...lime); k.lathe([[2.05, -5], [1.85, .02], [1.85, .35], [1.5, .35], [1.5, .02]], 24, { a0: 175, a1: 385 }); k.use('pave', '#b9b2a2', { dirt: false }); k.lathe([[1.6, .03], [0, .03]], 20); });
  // white walls on the outer side of the stairs, their tops following the steps
  const W = [[-10.4, 11.4], [-13.4, 15.2], [-15.4, 18.6], [-16.2, 22.8], [-18.8, 24.9]], L = [[-15.6, 27.4], [-15.4, 30], [-17.8, 34.6]], M = [[-23, 24], [-20.2, 28.2], [-21.8, 33.6]];
  for (const P of [W, L, M]) for (let i = 1; i < P.length; i++) { const [a, b] = [P[i-1], P[i]], ya = low(...a)+.95, yb = low(...b)+.95; k.use(...lime); k.wall(a, b, Math.min(ya, yb)-3.4, Math.max(ya, yb), { t: .5, both: true, top: [[0, ya], [Math.hypot(b[0]-a[0], b[1]-a[1]), yb]] }); }
  if (far) return;
  // stone steps on the mapped line
  let s = 0; for (let i = 1; i < STAIR.length; i++) { const [a, b] = [STAIR[i-1], STAIR[i]], L = Math.hypot(b[0]-a[0], b[1]-a[1]), n = Math.round(L/.42), g = Math.atan2(b[0]-a[0], b[1]-a[1])*180/Math.PI; for (let j = 0; j < n; j++) { const x = a[0]+(b[0]-a[0])*(j+.5)/n, z = a[1]+(b[1]-a[1])*(j+.5)/n, y = Math.max(low(x, z), low(x-.5, z), low(x+.5, z)); k.use('conc', s++&1 ? '#ddd6c6' : '#d2cab9', { dirt: false }); k.at(x, y, z, g, () => k.box(-.75, .75, -.5, .07, -.23, .23, 'b')); } }
  // wooden shed beside the path, half of it only a frame; a red letter box on a post
  const y = Math.min(low(-12.5, 35), low(-6.5, 32)); k.at(-9.6, y, 34, 20, () => {
    for (let i = 0; i < 6; i++) { k.use('wood', ['#d9d0bf', '#cbc1ae', '#ded6c6'][i%3], { dirt: false, rot: 1 }); k.box(-3.9, 0, .28*i, .28*i+.26, .8, .84); k.box(-3.9, -3.86, .28*i, .28*i+.26, -.8, .84); } k.use('wood', '#a18a6c', { dirt: false }); k.box(-3.9, 0, -.8, .02, -.8, .82); k.box(-3.8, 0, 0, 1.7, -.84, -.8); for (let i = 0; i < 7; i++) k.box(.02+i*.21, .2+i*.21, .55, 1.62, .8, .83); k.use('wood', '#b8ad99', { dirt: false }); for (const x of [-3.88, 0, 1.5, 3.1]) for (const z of [-.8, .8]) k.box(x-.05, x+.05, -.8, 1.78+(z < 0 ? .2 : 0), z-.05, z+.05); for (const h of [.5, 1.0, 1.66]) k.box(1.5, 3.1, h, h+.1, .79, .84);
    k.use('iron', '#8f8a82', { dirt: false }); for (const [a, b, h] of [[-4.1, .25, 0], [1.4, 3.2, -.02]]) for (const [d, n] of [[.03, 1], [0, -1]]) if (a < 0) k.quad([a, 1.8+h+d, 1.05], [b, 1.8+h+d, 1.05], [b, 2.02+h+d, -1], [a, 2.02+h+d, -1], [0, n, 0]); k.solid(-3.9, 3.1, -.9, .9);
  });
  k.at(-20.8, low(-20.8, 31), 31, 20, () => { k.use('iron', '#4a4540', { dirt: false }).box(-.03, .03, -.4, 1.1, -.03, .03); k.use('tin', '#a14a2c', { dirt: false }).box(-.22, .22, 1.1, 1.75, -.16, .16); });
}

// ---- Nikoratsikhe ----------------------------------------------------------------------------------------------------------------------
export const metaNiko = { ka: 'ნიკორაციხე', lon: 46.11082, lat: 41.44328, r: 125, near: 420, far: 14000, clear: [[0, 0, 26]], note: 'Summit height from the map, outline from photos 000, 004 and 100; single rocks estimated.' };
export function terrainNiko(x, z, h) {           // the flat-topped knob that the 30 m heights have worn away
  const e = 1+.18*n3(x*.03+9, 1, z*.03), r = Math.hypot(x/1.15, z)*e, k = 1000.6-(r < 13 ? 0 : r < 30 ? (r-13)*1.02 : 17.3+(r-30)*.72)-.0002*r*r, d = k-h; return d > 4 ? k : d < -4 ? h : h+(d+4)*(d+4)/16;
}
export function buildNiko(k) {
  k.push().move(0, -k.y0, 0); const far = k.lod, R = 112, low = level(k, -R, R, -R, R, far ? 6 : 3), hills = (x, z) => { const s = far ? 6 : 3; return Math.hypot(low(x+s, z)-low(x-s, z), low(x, z+s)-low(x, z-s))/(2*s); };
  // rocks: all round the knob, a broad band on the east and south-east side (photo 100), a rib towards the north-east (photo 000)
  const out = (x, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x)*180/Math.PI, y = low(x, z), n = n3(x*.045+2, 4, z*.045)+.55*n3(x*.12, 8, z*.12), side = ss(118, 78, Math.abs(((a-28+540) % 360)-180)), knob = ss(9, 17, r)*ss(46, 30, r)*(.75+.5*n), band = side*ss(20, 34, r)*ss(R-4, R-24, r)*ss(928, 944, y)*(.15+1.15*n+.35*ss(.5, .8, hills(x, z))), rib = ss(26, 12, Math.abs(((a+42+540) % 360)-180))*ss(26, 40, r)*ss(104, 88, r)*(.35+.9*n), cap = ss(16, 8, r)*(.25+.8*n); return -1.9+4*Math.max(0, knob, band, rib, cap); };
  const O = new Map(), s = far ? 6 : 3, amp = (x, z) => { const i = Math.floor(x/s), j = Math.floor(z/s), g = (a, b) => { const q = a*4096+b; let v = O.get(q); if (v === undefined) O.set(q, v = out(a*s, b*s)); return v; }, u = x/s-i, v = z/s-j; return (g(i, j)*(1-u)+g(i+1, j)*u)*(1-v)+(g(i, j+1)*(1-u)+g(i+1, j+1)*u)*v; };
  const bark = (x, y, z) => 1.3*n3(x*.07, y*.05, z*.07)+1.15*facets(x, y, z, 4.6, 8, 4.6)+(far ? 0 : .5*facets(x+9, y, z+4, 2, 3.6, 2)), f = skin((x, y, z) => (y-low(x, z)-amp(x, z))*.72, bark, 3.6);
  const paint = (x, y, z, nx, ny, nz, light) => { let c = mix(GREY, PALE, .5+.8*n3(x*.07, y*.07, z*.07)+.35*n3(x*.4, y*.3, z*.4)); c = mix(c, DARK, .8*ss(.05, .6, n3(x*.3, y*.06, z*.3)+.3*n3(x*.9, y*.3, z*.9)+.2*ny)); const g = moss(x, y, z); if (ny > .55) c = mix(c, g > .1 ? LEAF : GRASS, ss(.55, .9, ny)*(.4+.5*ss(-.2, .3, g))); return c.map(v => Math.min(255, v*(.48+.64*light))); };
  rock(k, f, [-R, 915, -R], [R, 1006, R], far ? 6.4 : 1.15, paint, low, 'rock', far ? 6 : .5, .7);
  if (far) plug(k, -120, 120, -120, 120, 15, hill(k, 122), grassy, (x, z) => Math.hypot(x, z) < 124, 14);
  else for (let i = 0, q = 0; i < 420 && q < 150; i++) { const x = (rand(i, 31)-.5)*2*R, z = (rand(i, 32)-.5)*2*R, r = Math.hypot(x, z), a = Math.atan2(z, x)*180/Math.PI; if (r < 24 || r > R-6 || rand(i, 33) > .25+.75*ss(120, 60, Math.abs(((a-40+540) % 360)-180)) || n3(x*.04, 3, z*.04) < -.1) continue; q++; k.tree(x, z, rand(i, 34) < .7 ? 4 : 3, .9+1.9*rand(i, 35), rand(i, 36)); }     // low bushes, thicker on the east side
  k.pop();
}
// Rocky bluffs on the open slopes that the 30 m heights show only as steep grass. Steps of rock blocks follow the slope; positions and sizes measured on photo 100.
// o: [direction the bluff faces (compass), half length along the slope, half width down the slope, number of blocks, seed]
function bluff(ka, x0, z0, [face, L, D, N, seed], note) {
  const t = face*Math.PI/180, ox = Math.sin(t), oz = -Math.cos(t), rx = -oz, rz = ox, R = Math.ceil(Math.hypot(L, D))+8;
  const build = k => {
    k.push().move(0, -k.y0, 0); const far = k.lod, low = level(k, -R-12, R+12, -R-12, R+12, far ? 6 : 3), B = []; let lo = 1e9, hi = -1e9;
    for (let i = 0; i < N; i++) { const u = (2*((i*.618034+rand(seed, 1)) % 1)-1)*L*.93, v = (2*((i+.5)/N)-1), w = v*D*Math.sqrt(Math.max(.12, 1-(u/L)**2)), x = rx*u+ox*w, z = rz*u+oz*w, a = 4.5+6*rand(seed, i+20), b = 3.2+3*rand(seed, i+50), g = low(x, z), gx = (low(x+5, z)-low(x-5, z))/10, gz = (low(x, z+5)-low(x, z-5))/10, up = 1.2+3.2*rand(seed, i+80); B.push(block(x, z, a, b, -face+30*(rand(seed, i+110)-.5), g+up, { lean: .10+.22*rand(seed, i+140), cut: [-gx*.42, -gz*.42], seed: seed*100+i, n: 8 })); lo = Math.min(lo, g); hi = Math.max(hi, g); }
    const stones = union(B, .6), bark = (x, y, z) => .9*n3(x*.07, y*.055, z*.07)+1.3*facets(x, y, z, 4.6, 5.6, 4.6)+(far ? 0 : .6*facets(x+5, y+9, z+2, 2.4, 3, 2.4)), f = skin((x, y, z) => Math.min(stones(x, y, z), (y-low(x, z)+1.4-1.6*n3(x*.06, 4, z*.06))*.7), bark, 3.4);
    const paint = (x, y, z, nx, ny, nz, light) => { let c = mix(GREY, PALE, .5+.9*n3(x*.07, y*.07, z*.07)+.4*n3(x*.4, y*.3, z*.4)); c = mix(c, DARK, .85*ss(.05, .55, n3(x*.3, y*.06, z*.3)+.3*n3(x*.9, y*.3, z*.9)+.15*ny)); const g = moss(x, y, z); c = mix(c, BRUSH, .7*ss(.15, .5, g)*ss(0, .3, ny)); if (ny > .55) c = mix(c, g > .1 ? LEAF : GRASS, ss(.55, .85, ny)*(.5+.4*ss(-.2, .3, g))); const l = .30+.70*light**1.2; return c.map(v => Math.min(255, v*l)); };
    const m = rock(k, f, [-R, lo-7, -R], [R, hi+7, R], far ? 5+R/60 : 1+R/300, paint, low, 'rock', far ? 6 : .4, .7);
    if (far) plug(k, -R, R, -R, R, R/7, hill(k, R), grassy, (x, z) => Math.hypot(x, z) < R+2, 14);
    else { barrier(k, m, low, 3); for (let i = 0, q = 0; i < 1500 && q < N*5; i++) { const x = (rand(i, 91)-.5)*2*R, z = (rand(i, 92)-.5)*2*R; if (Math.hypot(x, z) > R-3 || stones(x, low(x, z)+.5, z) < 1.2) continue; q++; k.tree(x, z, rand(i, 93) < .7 ? 4 : 3, .8+1.8*rand(i, 94), rand(i, 95)); } }
    k.pop();
  };
  return { meta: { ka, lon: 46.1090+x0/83442, lat: 41.4417-z0/111132, r: R, near: 420, far: 12000, clear: [[0, 0, R-6]], note }, build };
}
export const places = [
  { meta: metaElia, build: buildElia, terrain: terrainElia }, { meta: metaNiko, build: buildNiko, terrain: terrainNiko },
  bluff('ნიკორაციხე', 286, -100, [126, 114, 48, 66, 3], 'Rocky south-east face of Nikoratsikhe: place, length and height measured on photo 100, single rocks estimated.'),
  bluff('ნიკორაციხე', 440, -300, [110, 64, 27, 24, 4], 'Rocky spur north-east of Nikoratsikhe: measured on photo 100, single rocks estimated.'),
  bluff('ელიას მთა', 30, 100, [125, 22, 32, 15, 5], 'Small crag below Mount Elia: measured on photo 100, single rocks estimated.'),
];
