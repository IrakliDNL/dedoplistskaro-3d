// Moving life: cars, people and animals, all placed by the map. Loads after the game has started and never holds it up.
import * as T from 'three';
import { ss } from './geo.js';
import { loadLife } from './life/assets.js';
import { Draw } from './life/draw.js';
import { Net, Space } from './life/roads.js';
import { Cars } from './life/cars.js';
import { Folk } from './life/people.js';
import { Beasts } from './life/beasts.js';
import { rows } from './life/ent.js';
const app = () => globalThis.__app || {}, traffic = h => .05+.95*ss(5.4, 8, h)*(1-.62*ss(20, 21.6, h))*(1-.8*ss(21.8, 23.6, h));
export class Life {
  constructor(o) { Object.assign(this, o); this.solids = []; this.t = new Map(); this.flat = { cars: [], work: [], folk: [], beasts: [], herds: [] }; this.job = null; this.n = 0; this.ms = 0; this.max = 0; this.nf = 1; this.R = this.phone ? 360 : 540; this.m4 = new T.Matrix4(); this.fr = new T.Frustum(); this.dir = new T.Vector3(); this.dirty = false; this.count = { cars: 0, run: 0, folk: 0, beasts: 0, near: 0 }; this.view = (x, z) => { const p = this.eye, dx = x-p.x, dz = z-p.z, d = Math.hypot(dx, dz)+1e-3; return (dx*this.dir.x+dz*this.dir.z)/d > this.cs; }; }
  init() { this.load = loadLife(app().r, this.base, this.phone).then(A => this.begin(A)).catch(e => { this.bad = true; app().trouble?.push('life: '+(e.stack || e)); }); }      // not awaited on purpose
  begin(A) { this.A = A; this.net = new Net(this.W); this.space = new Space(this.W, this.tiles, this.marks); this.cars = new Cars(A, this.net, this.space, this.W, this.phone); this.folk = new Folk(A, this.net, this.space, this.W, this.phone); this.folk.tiles = this.t; this.beasts = new Beasts(A, this.net, this.space, this.W, this.folk, this.phone); this.beasts.flock(); this.draw = new Draw(this.scene, A, this.phone); }
  // ---------- squares of 200 m come and go around the camera; each is thought out in small portions of time
  *build(t) { this.space.collect(t); yield; yield* this.cars.stray(t); yield; yield* this.cars.shut(t); yield; yield* this.cars.park(t); yield; yield* this.folk.fill(t); yield; yield* this.beasts.fill(t); yield; yield* this.cars.field(t); t.weight = this.cars.weight(t); for (const { R } of this.net.segs(t.tx, t.tz) || []) R.ln = null; t.done = true; t.lod = this.tiles.t.get(t.key)?.lod; }
  squares(p, budget) {
    const t0 = performance.now(), T = this.t; if (!this.job && (this.n & 3) === 0) {
      const cx = Math.floor(p.x/200), cz = Math.floor(p.z/200), r = Math.ceil(this.R/200); let best = 1e9, bi = 0, bj = 0; for (let i = cx-r; i <= cx+r; i++) for (let j = cz-r; j <= cz+r; j++) { const d = Math.hypot(i*200+100-p.x, j*200+100-p.z); if (d > this.R || d > best || T.has(i*65536+j)) continue; if (!this.tiles.t.has(i+'_'+j) || !this.net.b.has((i >> 4)+'_'+(j >> 4))) continue; best = d; bi = i; bj = j; }
      if (best < 1e9) { const t = { tx: bi, tz: bj, x0: bi*200, z0: bj*200, key: bi+'_'+bj, B: null, near: null, gates: null, props: null, b: null, cars: [], work: [], folk: [], beasts: [], herds: [], weight: 0, done: false, lod: 0 }; T.set(bi*65536+bj, t); this.job = { t, g: this.build(t) }; this.wide = best < 330; } else if ((this.n & 31) === 0) this.tidy(p);
    }
    const lim = this.wide ? budget*4 : budget; while (this.job) { const s = this.job.g.next(); if (s.done) { this.room(this.job.t); this.job = null; this.dirty = true; break; } if (performance.now()-t0 > lim) break; }
  }
  // nobody stands and nothing is parked right where the rider appears
  room(t) {
    const p = this.at; if (!p || p.x < t.x0-12 || p.x > t.x0+212 || p.z < t.z0-12 || p.z > t.z0+212) return; const far = (e, r) => { let x = e.x, z = e.z; if (e.walk && !e.y) { const o = this.net.at(e.R, e.w, e.q); x = o.x; z = o.z; r += 3; } return (x-p.x)**2+(z-p.z)**2 > r*r; };
    t.folk = t.folk.filter(e => far(e, 8)); t.beasts = t.beasts.filter(e => e.herd || far(e, 8)); const out = t.cars.filter(e => !far(e, 6)); if (out.length) { this.cars.unpark({ cars: out }); t.cars = t.cars.filter(e => !out.includes(e)); t.B = t.B.filter(b => !out.some(e => e.box === b)); }
  }
  tidy(p) {                                      // drop far squares; put things back on the ground when its picture got finer
    for (const [k, t] of this.t) { if (Math.hypot(t.x0+100-p.x, t.z0+100-p.z) > this.R+170 || !this.W.m.has((t.tx >> 4)+'_'+(t.tz >> 4))) { this.cars.unpark(t); this.t.delete(k); this.dirty = true; continue; } const h = this.tiles.t.get(t.key); if (h && h.lod !== t.lod) { t.lod = h.lod; const S = this.beasts.S; for (const e of t.cars) if (!e.R) this.cars.stand(e, e.yaw, S); for (const e of t.beasts) if (e.herd || e.pen) this.beasts.put(e, e.yaw, e.pen ? this.beasts.T : S); } }
  }
  gather() {                                     // flat lists for the drawing loop, boxes for the bicycle
    this.dirty = false; const F = this.flat; for (const k in F) F[k].length = 0; let w = 0; for (const t of this.t.values()) { if (!t.done) continue; F.cars.push(...t.cars); F.work.push(...t.work); F.folk.push(...t.folk); F.beasts.push(...t.beasts); F.herds.push(...t.herds); w += t.weight; } this.cars.want = w*.0011; this.boxes(); }
  boxes() { const S = this.solids, F = this.flat; S.length = 0; for (const L of [F.cars, F.work, this.cars.run, F.folk, F.beasts]) for (const e of L) if (e.box) S.push(e.box); this.runs = this.cars.run.length; const b = app().bike; if (b && b.nc) b.nc[0] = 1e9; }
  // ---------- every frame
  update(dt, { cam, above, mode, bike, hour, night }) {
    if (!this.draw) return; const t0 = performance.now(), D = this.draw, p = this.eye = cam.position; if (above > 400) { if (D.on) D.show(false); return; } if (!D.on) D.show(true); dt = Math.min(dt, .1); this.n++; hour ??= 16.6;
    let jump = false; if (bike) { const A = this.at ||= { x: 1e9, z: 0 }; jump = Math.abs(bike.p.x-A.x)+Math.abs(bike.p.z-A.z) > 25; A.x = bike.p.x; A.z = bike.p.z; } else this.at = null; if (jump) { for (const t of this.t.values()) if (t.done) this.room(t); this.dirty = true; } this.dir.set(0, 0, -1).applyQuaternion(cam.quaternion); this.cs = Math.cos(Math.atan(Math.tan(cam.fov*.00872665)*cam.aspect)+.06)*Math.hypot(this.dir.x, this.dir.z); if (this.net.sync()) this.cars.retwin(this.t); else this.squares(p, .5); if (this.dirty) this.gather();
    const F = this.flat, snd = app().sound, near = above < 60; this.cars.step(dt, p, this.view, near ? bike : null, traffic(hour), this.crowd ||= [], hour); if (this.cars.run.length !== this.runs) this.boxes();
    this.folk.cars = this.cars.run; this.folk.step(dt, F.folk, p, bike, hour); this.beasts.step(dt, F.beasts, F.herds, p, bike, hour, near ? snd : null); this.beasts.soar(dt, p, above, hour, F.cars.length+F.folk.length); const C = this.crowd; C.length = 0; for (let i = 0; i < this.folk.road.length; i++) C.push(this.folk.road[i]); for (let i = 0; i < this.beasts.road.length; i++) C.push(this.beasts.road[i]);
    for (let i = 0; i < F.work.length; i++) { const e = F.work[i]; e.on = hour > e.hr0 && hour < e.hr1; if (e.on && (e.d2 < 9e4 || (this.n+i)%10 === 0)) this.cars.plough(e, e.d2 < 9e4 ? dt : dt*10); }
    if (bike && this.cars.run.length) for (const e of this.cars.run) { const d = Math.abs(e.x-bike.p.x)+Math.abs(e.z-bike.p.z); if (d < 42) { if (!e.known) { e.known = true; bike.nc[0] = 1e9; } } else if (d > 90) e.known = false; }      // a car that comes close becomes solid for the bicycle
    if (snd && (this.n & 3) === 0) snd.engines?.(this.cars.sound(p));
    this.paint(p, cam, above, night); const ms = performance.now()-t0; this.ms += (ms-this.ms)*.05; if (ms > this.max) this.max = ms;
  }
  paint(p, cam, above, night) {
    const D = this.draw, F = this.flat, A = this.A, nc = A.nc, P = this.fr.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes, lens = Math.min(1, 1.3*Math.tan(.593)/Math.tan(cam.fov*.00872665)), K = (this.phone ? .62 : 1)*this.nf/Math.max(lens*.77, .25), sc = above < 40 ? 95 : 170, sb = above < 40 ? 62 : 90, lampsOn = night > .22 ? 1 : 0; D.begin(p); let tri = 0; const N = this.count; N.near = 0; const L = this.lists ||= [F.cars, F.work, this.cars.run, F.folk, F.beasts, this.beasts.birds]; L[2] = this.cars.run;
    for (let l = 0; l < 6; l++) { const Q = L[l]; for (let i = 0; i < Q.length; i++) {
      const e = Q[i]; e.g = 4; if (e.box && l > 2) e.box.x = e.on ? e.x : 1e9; if (!e.on) { e.d2 = (e.x-p.x)**2+(e.z-p.z)**2; continue; } const x = e.x-p.x, y = e.y-p.y, z = e.z-p.z, d2 = e.d2 = x*x+y*y+z*z; if (d2 > e.far*e.far || (e.walk && !e.y)) continue; const cy = e.y+(l < 3 ? .8 : e.rad*.5); let v = true; for (let k = 0; k < 4; k++) { const q = P[k], n = q.normal; if (n.x*e.x+n.y*cy+n.z*e.z+q.constant < -e.rad) { v = false; break; } } const s = l < 3 ? sc : l === 5 ? (e.fly === 2 ? 0 : 0) : sb, sh = d2 < s*s; if (!v && !sh) continue; const nr = e.near*K; D.sort(e, d2 < nr*nr, v, sh); if (e.nr >= 0) { tri += A.near[e.k].t; N.near++; } } }
    D.place(); for (let l = 0; l < 6; l++) { const Q = L[l]; for (let i = 0; i < Q.length; i++) { const e = Q[i]; if (e.g === 4) continue; if (l < 3) { if (e.live) e.a2 = lampsOn+(e.brk ? 2 : 0)+4; } else rows(e); D.put(e); } }
    D.end(night); this.tri = tri; const top = this.phone ? 60000 : 150000; if (tri > top) this.nf = Math.max(.35, this.nf*.985); else if (tri < top*.85 && this.nf < 1) this.nf = Math.min(1, this.nf*1.004); N.cars = F.cars.length; N.run = this.cars.run.length; N.folk = F.folk.length; N.beasts = F.beasts.length;
  }
}
