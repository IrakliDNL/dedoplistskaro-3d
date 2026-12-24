import { World } from './world.js';
import { buildTile, buildFar } from './build.js';
import { PLACES, TROUBLE } from './landmarks/index.js';
import { Kit } from './landmarks/kit.js';
function sphere(P) { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { const v = P[i+k]; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v; } return [(a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, Math.hypot(b[0]-a[0], b[1]-a[1], b[2]-a[2])/2]; }      // the ball round a model, worked out here so the main program does not have to
let W;
const buffers = (o, s = new Set()) => { if (ArrayBuffer.isView(o)) s.add(o.buffer); else if (o && typeof o === 'object') for (const k in o) buffers(o[k], s); return s; };
self.onmessage = async ({ data: m }) => {
  try {
    if (m.base) { W = await new World(m.base).init(); self.postMessage({ ready: 1, trouble: TROUBLE }); return; }
    if (m.mark) { const [, lod, key] = m.mark, p = PLACES.find(e => e.key === key); if (!p) { self.postMessage({ id: m.id, r: null }); return; } await W.around(p.x-p.r-60, p.z-p.r-60, p.x+p.r+60, p.z+p.r+60); const k = new Kit(W, p.x, p.z, lod); k.turn(p.turn || 0); p.build(k); const r = k.done(); for (const a of [r.arch, r.lace]) if (a) a.S = sphere(a.P); self.postMessage({ id: m.id, r }, [...buffers(r)]); W.drop(m.at[0], m.at[1], 4); return; }
    if (m.far) { const [bx, bz] = m.far; await W.around(bx*3200-10, bz*3200-10, bx*3200+3210, bz*3200+3210); const r = buildFar(W, bx, bz); self.postMessage({ id: m.id, r }, [...buffers(r)]); }
    else { const [tx, tz, lod] = m.tile; await W.around(tx*200-14, tz*200-14, tx*200+214, tz*200+214); const g = buildTile(W, tx, tz, lod); let s; while (!(s = g.next()).done); self.postMessage({ id: m.id, r: s.value }, [...buffers(s.value)]); }
    W.drop(m.at[0], m.at[1], 4);
  } catch (e) { self.postMessage({ id: m.id, err: String(e && e.stack || e) }); }
};
self.postMessage({ hi: 1 });                    // Safari throws away messages that come before this line
