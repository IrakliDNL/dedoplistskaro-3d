// Lamps after dark: a small light map around the rider that every surface reads, and a soft glow at each lamp.
import * as T from 'three';
import { U } from './mat.js';
import { ss } from './geo.js';
const S = 256, M = 2;                            // 256 squares of 2 m
export class Night {
  constructor(scene) {
    this.a = new Uint8Array(S*S*4); this.t = new T.DataTexture(this.a, S, S); this.t.wrapS = this.t.wrapT = T.RepeatWrapping; this.t.magFilter = this.t.minFilter = T.LinearFilter; this.t.needsUpdate = true; U.uLampT.value = this.t; this.at = [1e9, 1e9]; this.n = 0; this.max = 700; this.src = [];
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.ip = new T.InstancedBufferAttribute(new Float32Array(this.max*4), 4); g.setAttribute('aP', this.ip); g.instanceCount = 0;
    this.m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uNight: U.uNight }, vertexShader: 'attribute vec4 aP; varying vec2 v; varying float k; void main(){ v=position.xy; vec4 m=viewMatrix*vec4(aP.xyz,1.); float d=-m.z; k=aP.w/(1.+d*d*.00006); m.xyz+=vec3(position.xy*(.55+.012*d)*sqrt(aP.w),.25); gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform float uNight; varying vec2 v; varying float k; void main(){ float r=length(v), g=pow(max(1.-r,0.),3.)*.55+smoothstep(.16,.06,r)*1.3; gl_FragColor=vec4(vec3(1.,.70,.36)*g*k*smoothstep(.25,.75,uNight),1.); }' })); this.m.frustumCulled = false; this.m.renderOrder = 5; scene.add(this.m);
  }
  update(p, marks, force, tiles) {                      // refreshed when the rider moved or something new was built
    const n = U.uNight.value, on = ss(.25, .75, n); this.m.visible = on > 0; U.uLampO.value.z = on*1.5; if (!on) { this.was = false; return; } if (this.was && !force && Math.hypot(p.x-this.at[0], p.z-this.at[1]) < 40 && Math.abs(p.y-this.at[2]) < 60) return; this.was = true; this.at = [p.x, p.z, p.y]; const X = Math.round(p.x/M)*M, Z = Math.round(p.z/M)*M; U.uLampO.value.x = X; U.uLampO.value.y = Z; const base = U.uLampO.value.w = p.y-190; this.a.fill(0); const L = []; this.src = [...tiles.t.values()].map(t => t.lamps); for (const s of [...marks.shown.map(m => m.near.lamps), ...this.src]) if (s) for (let i = 0; i < s.length; i += 4) { const d = Math.hypot(s[i]-X, s[i+2]-Z); if (d < 560) L.push([d, s[i], s[i+1], s[i+2], s[i+3]]); } L.sort((a, b) => a[0]-b[0]); this.n = Math.min(L.length, this.max); this.ip.array.fill(0);
    for (let i = 0; i < this.n; i++) { const [d, x, y, z, w] = L[i]; this.ip.array.set([x, y, z, w], i*4); if (d > 246) continue; const R = 17, i0 = Math.ceil((x-R)/M), i1 = Math.floor((x+R)/M), j0 = Math.ceil((z-R)/M), j1 = Math.floor((z+R)/M); for (let j = j0; j <= j1; j++) for (let q = i0; q <= i1; q++) { const e = Math.hypot(q*M-x, j*M-z)/R; if (e >= 1) continue; const v = w*(1-e)*(1-e)/(1+e*e*5)*150, o = ((q & 255) + (j & 255)*S)*4; this.a[o] = Math.min(255, this.a[o]+v); this.a[o+1] = Math.min(255, this.a[o+1]+v*.66); this.a[o+2] = Math.min(255, this.a[o+2]+v*.33); this.a[o+3] = Math.max(this.a[o+3], Math.min(255, Math.max(0, (y-base)/1.5))); } }
    this.t.needsUpdate = true; this.ip.needsUpdate = true; this.m.geometry.instanceCount = this.n;
  }
}
