// One moving or standing thing, and how it is turned to the ground. All numbers exist from the start, so nothing is created while the game runs.
import { rnd } from '../geo.js';
export const ent = (k, x, z, s = 1) => ({ k, x, y: 0, z, s, q0: 0, q1: 0, q2: 0, q3: 1, a0: 0, a1: 0, a2: 0, a3: rnd(x*10|0, z*10|0, 5), c0: 0, c1: 0, c2: 0, g: 3, nr: -1, yaw: 0, up: -1, on: true, rad: 1.2, near: 30, far: 300, d2: 1e12, ph: 0, clip: null, dur: 0, old: null, op: 0, mix: 0, box: null, t0: 0, still: false });
export const turn = (e, yaw, p = 0, r = 0) => { const sy = Math.sin(yaw/2), cy = Math.cos(yaw/2), sx = Math.sin(p/2), cx = Math.cos(p/2), sz = Math.sin(r/2), cz = Math.cos(r/2), ax = cy*sx, ay = sy*cx, az = -sy*sx, aw = cy*cx; e.yaw = yaw; e.q0 = ax*cz+ay*sz; e.q1 = ay*cz-ax*sz; e.q2 = aw*sz+az*cz; e.q3 = aw*cz-az*sz; };
export const angle = a => { a %= 6.283185307179586; return a > Math.PI ? a-6.283185307179586 : a < -Math.PI ? a+6.283185307179586 : a; };
// movement: starts a clip with a short cross-fade; phase runs from 0 to 1
export const play = (e, c, phase = 0) => { if (e.clip === c || !c) return; e.old = e.clip; e.op = e.ph; e.mix = e.clip ? 1 : 0; e.clip = c; e.ph = phase; };
export const move = (e, dt, v = 0) => { const c = e.clip; if (!c) return; e.ph += c.d ? v*dt/(c.d*e.s) : dt/c.s; e.ph -= Math.floor(e.ph); if (e.mix > 0) { e.mix -= dt*3.2; if (e.mix < 0) e.mix = 0; const o = e.old; if (o) { e.op += o.d ? v*dt/(o.d*e.s) : dt/o.s; e.op -= Math.floor(e.op); } } };
export const rows = e => { const c = e.clip; if (!c) return; e.a0 = c.at+e.ph*c.n; if (e.mix > 0 && e.old) { e.a1 = e.old.at+e.op*e.old.n; e.a2 = e.mix*e.mix*(3-2*e.mix); } else e.a2 = 0; };
export const rgb = h => typeof h === 'number' ? h : parseInt(h.slice(1), 16);
export const pick = (a, r) => { let s = 0; for (let i = 1; i < a.length; i += 2) s += a[i]; r *= s; for (let i = 0; i < a.length; i += 2) if ((r -= a[i+1]) <= 0) return a[i]; return a[a.length-2]; };      // [thing, weight, thing, weight, ...]
