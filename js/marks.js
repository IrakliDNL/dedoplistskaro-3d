// Shows the hand-built places: detailed model close by, light model further away, both built in the workers.
import * as T from 'three';
import { arch, archFar, lace, laceFar } from './mat.js';
import { PLACES } from './landmarks/index.js';
import { signMesh } from './signs.js';
const at = (a, n, norm) => new T.BufferAttribute(a, n, norm);
export class Marks {
  constructor(tiles) { this.t = tiles; this.m = PLACES.map(p => ({ p, near: null, far: null, x0: p.x-p.r, z0: p.z-p.r, trees: null })); this.ver = 0; this.seen = -1; tiles.marks = this; }
  want(p, above, out) {                          // what to build next, sorted together with the tiles
    const R = Math.min(420, this.t.R-40); for (const m of this.m) { if (m.bad) continue; const d = Math.max(Math.hypot(p.x-m.p.x, p.z-m.p.z)-m.p.r*.5, 0), h = above > 500 ? d+above : d, i = m.p.i; if (!m.near && !this.force && h < Math.min(m.p.near, R) && !this.t.job.has('N'+i)) out.push([d*.5, 'N'+i, { mark: [i, 0, m.p.key] }]); if (!m.far && d < m.p.far && !this.t.job.has('F'+i)) out.push([d*.6+90, 'F'+i, { mark: [i, 1, m.p.key] }]); if (m.near && (this.force || h > Math.min(m.p.near, R)+90)) { this.end(m.near); m.near = null; m.trees = null; this.ver++; } if (m.far && d > m.p.far+1500) { this.end(m.far); m.far = null; this.ver++; } }
  }
  end(o) { for (const q of o.ms) { q.parent?.remove(q); q.end ? q.end() : q.geometry.dispose(); } }
  geo(a, P) { const g = new T.BufferGeometry(); g.setAttribute('position', at(a.P, 3)); g.setAttribute('normal', at(a.N, 4, true)); g.setAttribute('aU', at(a.U, 2)); g.setAttribute('aC', at(a.C, 4, true)); g.setAttribute('aL', at(a.L, 1)); g.setIndex(at(a.I, 1)); if (a.S) g.boundingSphere = new T.Sphere(new T.Vector3(a.S[0], a.S[1], a.S[2]), a.S[3]); else g.computeBoundingSphere(); return g; }
  put([i, lod], r) {
    if (!r) { this.m[i].bad = true; return; }
    const m = this.m[i], T0 = this.t, add = (g, mat, S, sh) => { const o = new T.Mesh(g, mat); o.position.set(m.p.x, 0, m.p.z); o.updateMatrix(); o.matrixAutoUpdate = false; o.castShadow = o.receiveShadow = sh; S.add(o); return o; }, ms = [], alt = []; r.tri && (m['tri'+lod] = r.tri);
    if (!lod) { if (r.arch) ms.push(add(this.geo(r.arch), arch, T0.near, true)); if (r.lace) ms.push(add(this.geo(r.lace), lace, T0.near, true)); if (r.signs.length) { const s = signMesh(r.signs, m.p.x, m.p.z); T0.near.add(s); ms.push(s); } if (m.near) this.end(m.near); m.near = { ms, solids: r.solids, floors: r.floors, lamps: r.lamps }; m.trees = r.plants; }
    else { for (const [a, x, y] of [[r.arch, arch, archFar], [r.lace, lace, laceFar]]) if (a) { const g = this.geo(a); ms.push(add(g, x, T0.near, false)); alt.push(add(g, y, T0.far, false)); } if (m.far) this.end(m.far); m.far = { ms: [...ms, ...alt], n: ms.length }; }
    this.ver++;
  }
  update(p) {                                    // which version is on: near model, far model inside the built tiles, or far model behind them
    if (this.seen === this.ver+'/'+this.t.ver) return; this.seen = this.ver+'/'+this.t.ver; const W = this.t.w; W.fl = []; this.solids = []; for (const m of this.m) { if (m.far) { const b = this.t.t.has(Math.floor(m.p.x/200)+'_'+Math.floor(m.p.z/200)); m.far.ms.forEach((q, i) => { q.visible = !m.near && (i < m.far.n) === b; }); } if (m.near) { W.fl.push(...m.near.floors); this.solids.push(...m.near.solids); } }
  }
  get shown() { return this.m.filter(m => m.near); }
}
