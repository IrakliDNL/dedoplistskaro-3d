// Sun, sky colours and reflections for any hour of 23 August, the day the satellite picture was taken.
import * as T from 'three';
import { U, sky } from './mat.js';
import { ss } from './geo.js';
const R = Math.PI/180, LAT = 41.3169*R, DEC = 11.5*R;
export function sunAt(h) { const H = (h - .96 - 12)*15*R, up = Math.sin(LAT)*Math.sin(DEC) + Math.cos(LAT)*Math.cos(DEC)*Math.cos(H); return new T.Vector3(-Math.cos(DEC)*Math.sin(H), up, -(Math.cos(LAT)*Math.sin(DEC) - Math.sin(LAT)*Math.cos(DEC)*Math.cos(H))).normalize(); }
const mix = (a, b, k) => a.map((v, i) => v + (b[i]-v)*k);
export class Light {
  constructor(renderer, near, far) {
    this.r = renderer; this.near = near; this.far = far; this.sun = new T.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const c = this.sun.shadow; c.mapSize.set(2048, 2048); c.camera.near = 1; c.camera.far = 520; c.bias = -.0004; c.normalBias = .05; this.size(78); near.add(this.sun, this.sun.target); this.lamp = new T.SpotLight(0xffe9c8, 0, 46, .40, .75, 1.35); near.add(this.lamp, this.lamp.target); this.fsun = new T.DirectionalLight(0xffffff, 3); far.add(this.fsun, this.fsun.target);
    this.pm = new T.PMREMGenerator(renderer); this.es = new T.Scene(); this.em = sky.clone(); Object.assign(this.em.uniforms, U, { uEnv: { value: 1 } }); this.es.add(new T.Mesh(new T.SphereGeometry(10, 32, 16), this.em)); this.dome = new T.Mesh(new T.SphereGeometry(10, 48, 24), sky); this.dome.frustumCulled = false; this.dome.renderOrder = -10; far.add(this.dome); this.rt = null; this.h = null;
  }
  size(s) { this.sun.shadow.bias = s < 100 ? -.0002 : -.0004; const c = this.sun.shadow.camera; c.left = c.bottom = -s; c.right = c.top = s; c.updateProjectionMatrix(); this.s = s; }
  set(h) {
    if (this.h !== null && Math.abs(h-this.h) < 1e-4) return; this.h = h; const d = sunAt(h), e = Math.asin(d.y)/R, day = ss(-8, 8, e), low = ss(26, 1, e)*ss(-9, 0, e), m = 1/(Math.max(d.y, 0) + .15*Math.pow(Math.max(e, 0)+3.9, -1.25)), tr = [.13, .24, .47].map(t => Math.exp(-t*m*.62));
    const night = 1-ss(-7, 1, e), sunI = ss(-1.2, 7, e)*5.2; let zen = mix([.0050, .0088, .0205], [.085, .205, .52], day), hor = mix([.0150, .0215, .0380], [.50, .66, .86], day); zen = mix(zen, [.095, .135, .31], low*.6); hor = mix(hor, [.74, .52, .40], low*.62); const gl = mix([0, 0, 0], tr.map((t, i) => t*[1.25, 1.05, .8][i]), ss(-9, 3, e));
    U.uZen.value.setRGB(...zen); U.uHor.value.setRGB(...hor); U.uGlow.value.setRGB(...gl).multiplyScalar(1+low*.9); U.uNight.value = night; U.uHaze.value = 1/(62000 - 20000*low); const moon = new T.Vector3(.45, .72, .52).normalize(), nt = sunI < .05; U.uSun.value.copy(d); this.dir = nt ? moon : d;
    for (const l of [this.sun, this.fsun]) { if (nt) { l.color.setRGB(.60, .74, 1); l.intensity = .30; } else { l.color.setRGB(...tr.map(t => t*1.16)); l.intensity = sunI; } } this.fsun.position.copy(this.dir).multiplyScalar(1000); this.r.toneMappingExposure = .72 + night*1.65 + low*.10; const old = this.rt; this.rt = this.pm.fromScene(this.es, 0, .1, 100); this.near.environment = this.far.environment = this.rt.texture; this.near.environmentIntensity = this.far.environmentIntensity = 1.35 + night*.55; old?.dispose();
  }
  beam(b) {                                      // the bicycle's lamp, lit from dusk to dawn
    const on = b ? ss(.35, .8, U.uNight.value) : 0; this.lamp.intensity = on*42; if (!on) return; const fx = -Math.sin(b.yaw-b.st*.9), fz = -Math.cos(b.yaw-b.st*.9), y = b.p.y+.98; this.lamp.position.set(b.p.x+fx*.62, y, b.p.z+fz*.62); this.lamp.target.position.set(b.p.x+fx*14, y+Math.tan(b.pitch)*14-1.5, b.p.z+fz*14); this.lamp.target.updateMatrixWorld();
  }
  follow(p, above, dir) {                        // the shadow picture covers what is in front of the camera, wider from the air
    const s = above < 40 ? 95 : above < 110 ? 190 : above < 260 ? 380 : 760; if (s !== this.s) this.size(s); const k = s*.55/(Math.hypot(dir.x, dir.z) || 1)*Math.min(Math.hypot(dir.x, dir.z)*1.4, 1), t = this.s*2/2048*8, x = Math.round((p.x+dir.x*k)/t)*t, z = Math.round((p.z+dir.z*k)/t)*t, y = p.y-above; this.sun.target.position.set(x, y, z); this.sun.position.set(x, y, z).addScaledVector(this.dir, 260+s); const c = this.sun.shadow.camera; if (c.far !== 520+s*3) { c.far = 520+s*3; c.updateProjectionMatrix(); } this.sun.shadow.normalBias = .035+s*.0006; this.sun.target.updateMatrixWorld();
  }
}
