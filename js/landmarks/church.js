// Church of the Assumption, Shota Rustaveli Street. Real: place, size and direction (map), shape and colours (photos).
// Estimated from photos: heights. Local x = along the church (west -, east +), z = south +.
export const meta = { ka: 'ღვთისმშობლის მიძინების ეკლესია', lon: 46.109587, lat: 41.463565, turn: -15.1, r: 48, gone: [[0, 0, 9], [-14, -14, 6]], clear: [[[-33, -21], [16, -21], [16, 17], [-33, 17]]] };
const brick = ['thin', '#cbab94'], brick2 = ['thin', '#bd9a84'], tile = ['clay', '#c29480'], metal = ['tin', '#8fa39a'], stone = ['conc', '#b9b0a2'], under = ['wood', '#6d5a48'];
const slit = (u, y, h = 1.5, w = .34) => ({ u, w, y, h, arch: 1, fill: 'glass', deep: .28 }), blind = (u, y, w, h) => ({ u, w, y, h, arch: 1, only: true, trim: [...brick, .2, .10] });
function drum(k, r, y0, y1, open) {              // eight-sided drum with a tall window in every face and a folded metal cone
  const P = []; for (let i = 0; i < 8; i++) { const a = (i*45+22.5)*Math.PI/180; P.push([Math.cos(a)*r, Math.sin(a)*r]); } const w = Math.hypot(P[0][0]-P[1][0], P[0][1]-P[1][1]);
  k.use(...brick); k.loop(P.slice().reverse().reverse(), y0, y1, { holes: open ? [{ u: w/2, w: w*.56, y: y0+.75, h: y1-y0-1.1, arch: 1, fill: 'open' }] : [slit(w/2, y0+1.1, y1-y0-2.0, .36), blind(w/2, y0+.7, w*.62, y1-y0-1.1)], t: .32, both: !!open, solid: false });
  k.lathe([[r+.02, y1-.05], [r+.16, y1+.10], [r+.16, y1+.24], [r+.32, y1+.36], [r+.32, y1+.48]], 8, { flat: true, a0: 22.5, a1: 382.5 }); k.use(...brick2).lathe([[r+.16, y0-.05], [r+.16, y0+.22], [r, y0+.3]], 8, { flat: true, a0: 22.5, a1: 382.5 });
  const R = r+.5, H = r*1.32; k.use(...metal).cone(R, y1+.46, H, 8, { a0: 22.5, a1: 382.5 }); k.use(...under).lathe([[0, y1+.46], [R, y1+.46]], 8, { flat: true, a0: 22.5, a1: 382.5 }); if (!k.lod) { k.use(...metal); for (let i = 0; i < 24; i++) { const a = (i*15+22.5)*Math.PI/180, q = Math.cos(((i*15 % 45)-22.5)*Math.PI/180), e = R*Math.cos(Math.PI/8)/q; k.beam([Math.cos(a)*e, y1+.49, Math.sin(a)*e], [Math.cos(a)*.05, y1+.44+H, Math.sin(a)*.05], .045, .07); } }
  k.at(0, y1+.42+H, 0, 0, () => { k.use('tin', '#8fa39a').ball(0, .06, 0, .13); k.cross3(1.15, .06, 'tin', '#d8d2b8'); });
}
export function build(k) {
  const y = .28;                                 // floor of the church above the ground at its middle
  k.use(...stone).box(-8.2, 8, -1.2, y-.12, -6, 6, 'b'); k.box(-8.5, 8.3, -1.2, y-.3, -6.3, 6.3, 'b'); k.floor(-8.2, 8, -6, 6, y-.12);
  // body: nave (long), crossing arm, lower corners. Heights above the floor.
  const E = 5.3, A = 2.7, X0 = -5.6, X1 = 7.6, T0 = -1.6, T1 = 3.6, e1 = 6.1, e2 = 8.1, rg = 9.7; k.push().move(0, y, 0); k.base(0); k.use(...brick);
  const half = [[0, e1], [E-A, 7.15], [E-A+.001, e2], [E, rg], [E+A-.001, e2], [E+A, 7.15], [2*E, e1]];
  k.wall([X0, E], [X0, -E], 0, 0, { top: half, holes: [slit(1.4, 3.6), slit(2*E-1.4, 3.6), slit(E, 6.7, 1.1), blind(1.4, 1.2, 1.7, 4.6), blind(2*E-1.4, 1.2, 1.7, 4.6), blind(E, 4.4, 4, 4.4)], t: .5 });       // west
  k.wall([X1, -E], [X1, E], 0, 0, { top: half, holes: [slit(1.4, 3), slit(2*E-1.4, 3), slit(E, 3.6, 2), blind(E, 1.2, 4, 6.6), blind(1.4, 1.2, 1.7, 4.4), blind(2*E-1.4, 1.2, 1.7, 4.4)], t: .5 });          // east, altar side
  for (const s of [-1, 1]) {                     // north and south: the arm's gable in the middle, corners lower on both sides
    const a = s < 0 ? [X0, -E] : [X1, E], b = s < 0 ? [X1, -E] : [X0, E], L = X1-X0, u0 = s < 0 ? T0-X0 : X1-T1, u1 = s < 0 ? T1-X0 : X1-T0, m = (u0+u1)/2; k.use(...brick);
    k.wall(a, b, 0, 0, { top: [[0, e1], [u0, e1], [u0+.001, e2], [m, rg], [u1-.001, e2], [u1, e1], [L, e1]], t: .5, holes: [slit(m, 3.6, 2.1, .4), blind(m, .9, u1-u0-1.1, 7.4), slit(u0/2, 3.2, 1.3), blind(u0/2, .9, u0-1.1, 4.7), slit((u1+L)/2, 3.2, 1.3), blind((u1+L)/2, .9, L-u1-1.1, 4.7), ...(s > 0 ? [{ u: L-u0/2+(L-u1)/2-1.2, w: 1.1, y: 0, h: 2.4, arch: 1, fill: 'dMetal', tint: '#5f7f96', deep: .25 }].slice(1) : [])] });
    k.use(...brick2); for (const [p, q, h] of [[0, u0, e1], [u1, L, e1]]) k.slab(a, b, p, q, h-.22, h, .16);
  }
  k.use(...brick2); for (const s of [-1, 1]) { k.wall(s < 0 ? [X0, -A] : [T0, A], s < 0 ? [T0, -A] : [X0, A], e1, e2, { solid: false }); k.wall(s < 0 ? [T1, -A] : [X1, A], s < 0 ? [X1, -A] : [T1, A], e1, e2, { solid: false }); }     // upper nave walls
  // the arm's side walls above the corner roofs
  for (const s of [-1, 1]) { const z0 = s < 0 ? -E : A, z1 = s < 0 ? -A : E; k.wall([T1, z0], [T1, z1], e1, e2, { solid: false }); k.wall([T0, z1], [T0, z0], e1, e2, { solid: false }); }
  k.use(...tile); k.gable(X0, X1, -A, A, e2, rg-e2, { over: .32, thick: .16, under }); k.gable(T0, T1, -E, E, e2, rg-e2, { axis: 'z', over: .32, thick: .16, under });
  for (const [a, b] of [[X0-.3, T0], [T1, X1+.3]]) { k.lean(a+.25, b-.25, -E, -A, e1, 7.15, { over: .25, thick: .14 }); k.push().turn(180); k.lean(-b+.25, -a-.25, -E, -A, e1, 7.15, { over: .25, thick: .14 }); k.pop(); }
  // drum on a square foot with small tiled skirts
  k.push().move((T0+T1)/2, 0, 0); k.use(...brick).box(-2.35, 2.35, 8, 9.35, -2.35, 2.35, 'b'); k.use(...tile).hip(-2.35, 2.35, -2.35, 2.35, 9.35, .8, { over: .2, thick: .12 }); drum(k, 2.2, 9.5, 13.6); k.pop();
  // west porch: one wide arch in front, one on each side
  k.use(...brick); const px = X0-2.3, pw = 2.5, ar = { y: 0, arch: 1, fill: 'open', trim: [...brick2, .24, .09] }; k.wall([px, pw], [px, -pw], 0, 0, { top: [[0, 3.75], [pw, 5.2], [2*pw, 3.75]], t: .5, both: true, solid: false, holes: [{ u: pw, w: 2.9, h: 3.9, ...ar }] }); k.solid(px, px+.5, -pw, -1.45); k.solid(px, px+.5, 1.45, pw); k.wall([px, -pw], [X0, -pw], 0, 3.75, { t: .5, both: true, holes: [{ u: 1.35, w: 1.1, h: 2.7, ...ar }] }); k.wall([X0, pw], [px, pw], 0, 3.75, { t: .5, both: true, holes: [{ u: .95, w: 1.1, h: 2.7, ...ar }] });
  k.use(...tile).gable(px, X0, -pw, pw, 3.75, 1.45, { over: .3, thick: .16, under }); k.use('dWood', '#8a5f42').poly([[X0-.03, 0, 1], [X0-.03, 0, -1], [X0-.03, 2.7, -1], [X0-.03, 2.7, 1]], [-1, 0, 0], [[0, 1], [2, 1], [2, 0], [0, 0]], true); k.lamp(X0-.5, 3.1, 0, .6);
  k.pop(); k.base();
  // ---- gate with the bell tower, on the street
  k.at(-14.1, 0, -13.8, 2.9, () => {
    const g = k.low(-6, 6, -2.5, 2.5)-.1; k.push().move(0, g+.1, 0).base(0); k.use(...stone).box(-5.9, 5.9, -1, .16, -2.5, 2.5, 'b'); k.use(...brick);
    const gate = [{ u: 2.75, w: 3.5, y: .1, h: 3.5, arch: 1, fill: 'open', trim: [...brick2, .26, .08] }], top = [[0, 4.7], [5.5, 4.7]]; k.wall([-2.75, -2.45], [2.75, -2.45], 0, 4.7, { top, holes: gate, t: .6, both: true, solid: false }); k.wall([2.75, 2.45], [-2.75, 2.45], 0, 4.7, { top, holes: gate, t: .6, both: true, solid: false });
    for (const s of [-1, 1]) { k.solid(s < 0 ? -5.75 : 1.75, s < 0 ? -1.75 : 5.75, -2.4, 2.4); k.wall(s < 0 ? [-2.75, 2.45] : [2.75, -2.45], s < 0 ? [-2.75, -2.45] : [2.75, 2.45], 0, 0, { top: [[0, 4.7], [2.45, 6.1], [4.9, 4.7]], solid: false }); k.wall(s < 0 ? [-1.75, -2.45] : [1.75, 2.45], s < 0 ? [-1.75, 2.45] : [1.75, -2.45], 0, 4.7, { solid: false }); }   // passage sides
    for (const s of [-1, 1]) { const a = s < 0 ? -5.75 : 2.75, b = a+3; k.use(...brick); k.wall([a, -2.2], [b, -2.2], 0, 3.45, { solid: false, holes: [{ ...slit(1.5, 1.7, 1), sill: [...brick2] }] }); k.wall([b, 2.2], [a, 2.2], 0, 3.45, { solid: false, holes: [slit(1.5, 1.7, 1)] }); k.wall(s < 0 ? [a, 2.2] : [b, -2.2], s < 0 ? [a, -2.2] : [b, 2.2], 0, 0, { top: [[0, 3.45], [2.2, 4.75], [4.4, 3.45]], solid: false }); k.use(...tile).gable(a, b, -2.2, 2.2, 3.45, 1.3, { over: .3, ends: .12, thick: .15, under }); }
    k.use(...tile).gable(-2.75, 2.75, -2.45, 2.45, 4.7, 1.45, { over: .32, ends: .15, thick: .16, under }); k.use('conc', '#8d8478').box(-1.75, 1.75, 4.5, 4.62, -2.4, 2.4, 'ewns');
    // iron leaves, the right one ajar
    k.use('tin', '#23262a', { dirt: false }); k.at(-1.72, .1, -1.7, 0, () => k.box(0, 1.2, 0, 2.9, -.03, .03)); k.at(1.72, .1, -1.7, 62, () => k.box(-1.2, 0, 0, 2.9, -.03, .03)); k.box(-1.72, 1.72, 2.95, 3.6, -1.74, -1.68);
    k.use(...brick).box(-1.5, 1.5, 5.4, 6.5, -1.5, 1.5, 'b'); k.use(...tile).hip(-1.5, 1.5, -1.5, 1.5, 6.5, .55, { over: .18, thick: .1 }); drum(k, 1.42, 6.6, 9.3, true); k.use(...brick2).cyl(1.3, 1.3, 6.6, 7.2, 8); k.use('tin', '#8a6a35').lathe([[.02, 8.75], [.16, 8.7], [.22, 8.4], [.3, 8.15], [.42, 7.98]], 12);     // bell
    if (!k.lod) for (const x of [-2.25, 2.25]) { k.use('tin', '#1d1f22').beam([x, 3.45, -2.45], [x, 3.45, -2.95], .04); k.box(x-.12, x+.12, 2.95, 3.35, -3.07, -2.83); k.cone(.2, 3.35, .18, 6); k.lamp(x, 3.1, -3.1, .8); }
    k.pop(); k.base();
  });
  // ---- yard: slabs, field-stone wall with a tiled top
  k.use('dark', '#9a948c', { scale: .7 }).drape(-13, 12, -9.5, 10, .03); k.drape(-17, -11, -11.4, -4, .035); k.use('pave', '#b7aea0').drape(-24, 8, -21, -16.3, .04);
  const W = (a, b, h) => { const L = Math.hypot(b[0]-a[0], b[1]-a[1]), n = Math.max(1, Math.round(L/4)); for (let i = 0; i < n; i++) { const p = [a[0]+(b[0]-a[0])*i/n, a[1]+(b[1]-a[1])*i/n], q = [a[0]+(b[0]-a[0])*(i+1)/n, a[1]+(b[1]-a[1])*(i+1)/n], g0 = Math.min(k.ground(...p), k.ground(...q)), g1 = Math.max(k.ground(...p), k.ground(...q)); k.use('dark', '#c9b48f', { scale: .85 }).base(g0); k.wall(p, q, g0-.5, g1+h, { t: .5, both: true }); k.use(...tile); const u = [(q[0]-p[0]), (q[1]-p[1])], l = Math.hypot(...u); k.at((p[0]+q[0])/2, 0, (p[1]+q[1])/2, -Math.atan2(u[1], u[0])*180/Math.PI, () => k.gable(-l/2, l/2, .0, .5, g1+h, .2, { over: .1, ends: 0, thick: .06 })); } k.base(); };
  W([-8.2, -15.6], [15.5, -15.6], 1.9); W([-32, -15.6], [-20, -15.6], 2.4); W([15.5, -15.6], [15.5, 16], 1.3); W([15.5, 16], [-32, 16], 1.3); W([-32, 16], [-32, -15.6], 1.5);
  for (const [x, z, t, h] of [[1, -11.5, 6, 15], [11, -11, 6, 13], [12, 6, 6, 12], [-23, -11, 6, 17], [-27, -5, 6, 14], [-26, 8, 0, 9], [-19, 12, 6, 11], [-6, 13, 0, 8], [6, 13.4, 6, 12], [-23.6, -18.3, 0, 7], [-30, -18.3, 0, 7.5], [-3, -18.2, 0, 6.5], [6, -18.2, 0, 7], [-29, 2, 6, 12]]) k.tree(x, z, t, h);
}
