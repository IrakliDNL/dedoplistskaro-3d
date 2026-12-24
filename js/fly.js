// Flying: the higher you are, the faster you go.
import * as T from 'three';
import { clamp } from './geo.js';
export class Fly {
  constructor(W) { this.W = W; this.p = new T.Vector3(); this.v = new T.Vector3(); this.above = this.lift = 0; this.yaw = this.bank = 0; }
  step(dt, i, look) {
    const cy = Math.cos(look.y), f = new T.Vector3(-Math.sin(look.x)*cy, Math.sin(look.y), -Math.cos(look.x)*cy), r = new T.Vector3(Math.cos(look.x), 0, -Math.sin(look.x)), sp = clamp(this.above*.75, 9, 700)*(i.sprint ? 3.2 : 1), w = f.multiplyScalar(i.f).addScaledVector(r, i.x); w.y += i.up; let sm = sp; if (this.lift > 0) { this.lift -= dt; w.y += 1; sm = Math.max(sp, 26); } if (w.lengthSq() > 1) w.normalize(); this.v.lerp(w.multiplyScalar(sm), 1-Math.exp(-dt*3.2)); this.p.addScaledVector(this.v, dt);
    const F = this.W.frame, m = 1500; this.p.x = clamp(this.p.x, F[0]*3200+m, F[2]*3200-m); this.p.z = clamp(this.p.z, F[1]*3200+m, F[3]*3200-m); const g = this.W.ground(this.p.x, this.p.z), d = this.W.deck(this.p.x, this.p.z), b = Math.max(g, d ?? -1e9)+1.7; if (this.p.y < b) { this.p.y = b; this.v.y = Math.max(this.v.y, 0); } if (this.p.y > 7000) this.p.y = 7000; this.above = this.p.y-g; let dy = look.x-this.yaw; this.yaw = look.x; this.bank += (clamp(dy/Math.max(dt, .004)*.10, -.22, .22)-this.bank)*Math.min(dt*3, 1);
  }
  eye(cam, look) { cam.position.copy(this.p); cam.rotation.set(look.y, look.x, this.bank, 'YXZ'); }
}
