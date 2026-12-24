// Keeps the right pieces of the world around the rider: detailed tiles near, simple blocks far, rings of terrain beyond.
import * as T from 'three';
import { ground, road, arch, lace, wire, farLine, farGlow, water, farBuild, farRoad, farWater, clump, clip, clipU, U, FART } from './mat.js';
import { quad } from './flora.js';
import { signMesh } from './signs.js';
import { gunz, undelta } from './world.js';
import { BLOCK } from './geo.js';
const at = (a, n, norm) => new T.BufferAttribute(a, n, norm);
export class Tiles {
  constructor(near, far, world, base) {
    this.near = near; this.far = far; this.w = world; this.t = new Map(); this.f = new Map(); this.job = new Map(); this.R = 660; this.R0 = 330; this.FR = 6200; this.id = 0; this.ver = 0; this.err = [];
    this.mask = new T.DataTexture(new Uint8Array(1024), 32, 32, T.RedFormat); this.mask.needsUpdate = true; U.uMask.value = this.mask; this.wk = []; this.no = new Map(); for (const i of [0, 1]) this.spawn(i, base, 0);       // no: pieces that failed, and when to try them again
    this.rings();
  }
  spawn(i, base, n) {                            // a helper thread; started again when it could not load everything
    const k = this.wk[i] = new Worker(new URL('./worker.js'+(n ? '?r='+n : ''), import.meta.url), { type: 'module' }), again = why => { if (k.ok || k.gone) return; k.gone = true; clearTimeout(t); k.terminate(); this.err.push('worker '+i+': '+why); if (n < 5) setTimeout(() => this.spawn(i, base, n+1), 400*(n+1)); }, t = setTimeout(() => again('no answer'), 20000+n*15000);
    k.n = 0; k.ok = false; k.onmessage = e => { if (e.data.hi) return k.postMessage({ base }); if (e.data.trouble) this.err.push(...e.data.trouble); if (e.data.ready) clearTimeout(t); if (e.data.err && !k.ok) return again(e.data.err); this.done(k, e.data); }; k.onerror = e => k.ok ? this.err.push('worker: '+(e.message || 'failed')) : again(e.message || 'failed to load');
  }
  rings() {
    const N = 64, P = [], I = []; for (let l = 0; l < 8; l++) { const o = P.length/3, w = 2*N+1; for (let j = -N; j <= N; j++) for (let i = -N; i <= N; i++) P.push(i, l, j); for (let j = -N; j < N; j++) for (let i = -N; i < N; i++) { if (l && i >= -30 && i < 30 && j >= -30 && j < 30) continue; const a = o+(j+N)*w+i+N; I.push(a, a+w, a+1, a+1, a+w, a+w+1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', at(new Float32Array(P), 3)); g.setAttribute('normal', at(new Float32Array(P.length).fill(1), 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(I), 1)); this.clip = new T.Mesh(g, clip); this.clip.frustumCulled = false; this.far.add(this.clip); this.atlas = new Float32Array(512*512); const tx = (a, w, h) => { const t = new T.DataTexture(a, w, h, T.RedFormat, T.FloatType); t.needsUpdate = true; return t; }; clipU.uHF.value = this.at = tx(this.atlas, 512, 512); const o = this.w.over; clipU.uHO.value = tx(o.h, o.nx, o.nz); this.slot = new Array(16).fill('');
  }
  async skyline(base) { const h = undelta(await gunz(base + 'far.bin'), 341, 296, 1/12, 50, false), t = new T.DataTexture(h, 341, 296, T.RedFormat, T.FloatType); t.needsUpdate = true; clipU.uHR.value = t; clipU.uFarG.value.set(-170000, -170000, 1000); }
  heights(p) {                                   // 4 x 4 blocks of fine heights around the rider, in one wrapping picture
    const cx = Math.round(p.x/BLOCK), cz = Math.round(p.z/BLOCK); let ch = false; for (let i = cx-2; i < cx+2; i++) for (let j = cz-2; j < cz+2; j++) { const s = (i&3)+(j&3)*4, b = this.w.m.get(i+'_'+j), key = i+'_'+j+(b ? '+' : ''); if (this.slot[s] === key) continue; if (!b && this.w.has.has(i+'_'+j)) this.w.load(i, j); this.slot[s] = key; ch = true; const ox = (i&3)*128, oz = (j&3)*128; for (let v = 0; v < 128; v++) for (let u = 0; u < 128; u++) this.atlas[(oz+v)*512+ox+u] = b ? b.fh[(v+1)*131+u+1] - (b.hasW && b.wm(i*BLOCK+u*25, j*BLOCK+v*25) > .35 ? 2.4 : 0) : this.w.over.at(i*BLOCK+u*25, j*BLOCK+v*25); } if (ch) this.at.needsUpdate = true; clipU.uFC.value.set(p.x, p.z);
    for (let l = 0; l < 8; l++) { const c = 25*2**l, s = c*2; clipU.uLv.value[l].set(Math.round(p.x/s)*s, Math.round(p.z/s)*s, c); }
  }
  mark(tx, tz, v) { this.mask.image.data[(tx&31)+(tz&31)*32] = v ? 255 : 0; this.mask.needsUpdate = true; }
  built(p) { const cx = Math.floor(p.x/200), cz = Math.floor(p.z/200); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (!this.t.has((cx+i)+'_'+(cz+j))) return false; return true; }   // is the ground under and around us built?
  update(p, dir, above = 0) {
    this.heights(p); const R = above > 900 ? 0 : this.R; const cx = Math.floor(p.x/200), cz = Math.floor(p.z/200), r = Math.ceil(R/200), want = []; for (let i = cx-r; i <= cx+r; i++) for (let j = cz-r; j <= cz+r; j++) { const dx = i*200+100-p.x, dz = j*200+100-p.z, d = Math.hypot(dx, dz); if (d > R) continue; const k = i+'_'+j, l = d < this.R0 && above < 160 ? 0 : 1, h = this.t.get(k); if (h && h.lod <= l) continue; if (this.job.has(k)) continue; want.push([d*(1-.35*(dx*dir.x+dz*dir.z)/(d+1))*(h ? 1.6 : 1), k, { tile: [i, j, l] }]); }
    for (const [k, h] of this.t) if (Math.hypot(h.x0+100-p.x, h.z0+100-p.z) > R+240) { this.drop(h); this.t.delete(k); this.mark(h.x0/200, h.z0/200, 0); this.ver++; }
    const bx = Math.floor(p.x/BLOCK), bz = Math.floor(p.z/BLOCK), q = Math.ceil(this.FR/BLOCK); for (let i = bx-q; i <= bx+q; i++) for (let j = bz-q; j <= bz+q; j++) { const k = 'f'+i+'_'+j; if (this.f.has(k) || this.job.has(k) || !this.w.has.has(i+'_'+j)) continue; const d = Math.hypot(Math.max(i*BLOCK-p.x, 0, p.x-(i+1)*BLOCK), Math.max(j*BLOCK-p.z, 0, p.z-(j+1)*BLOCK)); if (d < this.FR) want.push([d+260, k, { far: [i, j] }]); }
    for (const [k, h] of this.f) if (Math.max(Math.abs(h.bx-bx), Math.abs(h.bz-bz)) > q+1) { h.g.forEach(m => { this.far.remove(m); m.geometry.dispose(); }); this.f.delete(k); } this.w.drop(bx, bz, 5); this.marks?.want(p, above, want);
    for (const h of this.f.values()) { const d = Math.hypot(Math.max(h.bx*BLOCK-p.x, 0, p.x-(h.bx+1)*BLOCK), Math.max(h.bz*BLOCK-p.z, 0, p.z-(h.bz+1)*BLOCK), Math.max(above, 0)); for (const m of h.g) if (m.wood) m.visible = d < FART.value; }      // distant trees fade out before this
    const nt = U.uNight.value > .2; if (nt !== this.nt) { this.nt = nt; for (const h of this.f.values()) for (const m of h.g) if (m.glow) m.visible = nt; }
    const now = performance.now(), go = this.no.size ? want.filter(e => !(this.no.get(e[1])?.t > now)) : want; this.left = go.length; go.sort((a, b) => a[0]-b[0]); for (const [, k, m] of go) { const w = this.wk.filter(k => k.ok).reduce((a, b) => !a || b.n < a.n ? b : a, null); if (!w || w.n >= 2) break; w.n++; const id = ++this.id; this.job.set(k, id); w.postMessage({ id, at: [bx, bz], ...m }); (this.jobs ||= new Map()).set(id, [k, m]); }
  }
  get busy() { return this.left + this.job.size; }
  done(w, d) { if (d.ready) { w.ok = true; return; } w.n--; const [k, m] = this.jobs.get(d.id); this.jobs.delete(d.id); (this.q ||= []).push([k, m, d]); }
  flush(ms) {                                    // hand finished pieces to the graphics chip, a few per frame
    const t0 = performance.now(); while (this.q && this.q.length && performance.now()-t0 < ms) { const [k, m, d] = this.q.shift(); this.job.delete(k); if (d.err) { if (this.err.length < 60) this.err.push(d.err); const n = (this.no.get(k)?.n || 0)+1; this.no.set(k, { n, t: performance.now()+Math.min(700*4**(n-1), 60000) }); continue; } this.no.delete(k); m.tile ? this.put(k, m.tile, d.r) : m.mark ? this.marks.put(m.mark, d.r) : this.putFar(k, m.far, d.r); }
    return performance.now()-t0;
  }
  mesh(a, mat, P, x, z, box) { const g = new T.BufferGeometry(); g.setAttribute('position', at(a.P, 3)); if (a.N) g.setAttribute('normal', at(a.N, 4, true)); else { const n = new Int8Array(a.P.length/3*4); for (let i = 1; i < n.length; i += 4) n[i] = 127; g.setAttribute('normal', at(n, 4, true)); } g.setIndex(at(a.I, 1)); g.boundingSphere = box; const m = new T.Mesh(g, mat); m.position.set(x, 0, z); m.updateMatrix(); m.matrixAutoUpdate = false; P.add(m); return m; }
  put(k, [tx, tz, lod], r) {
    const o = this.t.get(k); if (o && o.lod <= lod) return; const ms = [], s = new T.Sphere(new T.Vector3(100, (r.lo+r.hi)/2+4, 100), Math.hypot(150, (r.hi-r.lo)/2+16)); const g = this.mesh(r.ground, ground, this.near, r.x0, r.z0, s), ib = new T.InterleavedBuffer(r.ground.W, 8); g.geometry.setAttribute('aA', new T.InterleavedBufferAttribute(ib, 4, 0, true)); g.geometry.setAttribute('aB', new T.InterleavedBufferAttribute(ib, 4, 4, true)); g.receiveShadow = true; ms.push(g);
    if (r.road) { const m = this.mesh(r.road, road, this.near, r.x0, r.z0, s); m.geometry.setAttribute('aR', at(r.road.R, 4)); m.geometry.setAttribute('aM', at(r.road.M, 4, true)); m.receiveShadow = true; m.renderOrder = 1; ms.push(m); }
    if (r.arch) { const m = this.mesh(r.arch, arch, this.near, r.x0, r.z0, s); m.geometry.setAttribute('aU', at(r.arch.U, 2)); m.geometry.setAttribute('aC', at(r.arch.C, 4, true)); m.geometry.setAttribute('aL', at(r.arch.L, 1)); m.castShadow = m.receiveShadow = true; ms.push(m); }
    if (r.lace) { const m = this.mesh(r.lace, lace, this.near, r.x0, r.z0, s); m.geometry.setAttribute('aU', at(r.lace.U, 2)); m.geometry.setAttribute('aC', at(r.lace.C, 4, true)); m.geometry.setAttribute('aL', at(r.lace.L, 1)); m.receiveShadow = true; m.castShadow = !lod; ms.push(m); }
    if (r.wires) ms.push(this.lines(r.wires, wire, this.near, r.x0, r.z0, s));
    if (r.water) { const m = this.mesh(r.water, water, this.near, r.x0, r.z0, s); m.receiveShadow = true; m.renderOrder = 2; ms.push(m); }
    if (r.signs) { const m = signMesh(r.signs, r.x0, r.z0); this.near.add(m); ms.push(m); }
    if (o) this.drop(o); this.t.set(k, { x0: r.x0, z0: r.z0, lod, ms, trees: r.trees, lamps: r.lamps }); this.mark(tx, tz, 1); this.ver++;
  }
  lines(a, mat, P, x, z, box) { const g = new T.BufferGeometry(); g.setAttribute('position', at(a, 3)); g.boundingSphere = box; const m = new T.LineSegments(g, mat); m.position.set(x, 0, z); m.updateMatrix(); m.matrixAutoUpdate = false; m.renderOrder = 4; P.add(m); return m; }
  drop(o) { for (const m of o.ms) { this.near.remove(m); m.end ? m.end() : m.geometry.dispose(); } }
  putFar(k, [bx, bz], r) {
    const g = []; if (r) { const s = new T.Sphere(new T.Vector3(1600, 500, 1600), 2700); if (r.build) { const m = this.mesh(r.build, farBuild, this.far, r.x0, r.z0, s); m.geometry.setAttribute('aC', at(r.build.C, 4, true)); m.geometry.setAttribute('aT', at(r.build.T, 2)); g.push(m); } if (r.road) { const m = this.mesh(r.road, farRoad, this.far, r.x0, r.z0, s); m.geometry.setAttribute('aC', at(r.road.C, 4, true)); m.renderOrder = 1; g.push(m); } if (r.lines) g.push(this.lines(r.lines, farLine, this.far, r.x0, r.z0, s)); if (r.water) g.push(this.mesh(r.water, farWater, this.far, r.x0, r.z0, s)); if (r.glow) { const q = new T.BufferGeometry(), ib = new T.InterleavedBuffer(r.glow, 4); q.setAttribute('position', new T.InterleavedBufferAttribute(ib, 3, 0)); q.setAttribute('aW', new T.InterleavedBufferAttribute(ib, 1, 3)); q.boundingSphere = s; const m = new T.Points(q, farGlow); m.position.set(r.x0, 0, r.z0); m.updateMatrix(); m.matrixAutoUpdate = false; m.renderOrder = 6; m.visible = U.uNight.value > .2; m.glow = true; this.far.add(m); g.push(m); }
      if (r.clump.length) { const q = quad(), ib = new T.InstancedInterleavedBuffer(r.clump, 8); q.setAttribute('aP', new T.InterleavedBufferAttribute(ib, 4, 0)); q.setAttribute('aI', new T.InterleavedBufferAttribute(ib, 4, 4)); q.instanceCount = r.clump.length/8; q.boundingSphere = new T.Sphere(new T.Vector3(r.x0+1600, 500, r.z0+1600), 2700); const m = new T.Mesh(q, clump); m.wood = true; this.far.add(m); g.push(m); } }
    this.f.set(k, { bx, bz, g });
  }
}
